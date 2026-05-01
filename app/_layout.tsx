import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, AppState } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useFonts, Manrope_400Regular, Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { WebView } from 'react-native-webview';
import { initDatabase } from '../lib/db/schema';
import { getSetting } from '../lib/db/settings';
import { registerPdfWebView, handlePdfMessage } from '../lib/processing/pdf-bridge';
import { resumeAllPendingBooks } from '../lib/processing/queue';
import { seedGettingStartedGuide } from '../lib/processing/seed';
import { PDF_WORKER_HTML } from '../lib/processing/pdf-worker-html';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const [fontTimeout, setFontTimeout] = useState(false);
  const webViewRef = useRef<WebView>(null);
  const router = useRouter();
  const didNavigate = useRef(false);

  // Safety timeout — if fonts don't load in 8s, proceed anyway
  useEffect(() => {
    const t = setTimeout(() => setFontTimeout(true), 8000);
    return () => clearTimeout(t);
  }, []);

  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_700Bold,
    Manrope_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  // Init DB
  useEffect(() => {
    initDatabase()
      .then(async () => {
        await seedGettingStartedGuide();
        setDbReady(true);
      })
      .catch((err) => {
        console.error('DB init failed:', err);
        setDbReady(true);
      });
  }, []);

  // Hide splash once fonts + DB are ready
  useEffect(() => {
    if ((fontsLoaded || fontError || fontTimeout) && dbReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError, fontTimeout, dbReady]);

  // Route guard — runs ONCE on startup when fonts + DB are ready.
  // We do NOT watch segments because route groups like (tabs) don't appear
  // in segments, causing segments[0] === undefined and false redirects.
  useEffect(() => {
    if ((!fontsLoaded && !fontError && !fontTimeout) || !dbReady) return;
    if (didNavigate.current) return;
    didNavigate.current = true;

    getSetting('onboarding_complete').then((val) => {
      if (val === 'true') {
        router.replace('/(tabs)/');
      } else {
        router.replace('/onboarding');
      }
    });
  }, [fontsLoaded, fontError, fontTimeout, dbReady]);

  // Resume pending book processing on foreground
  useEffect(() => {
    if (!dbReady) return;
    resumeAllPendingBooks();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') resumeAllPendingBooks();
    });
    return () => sub.remove();
  }, [dbReady]);

  // Register WebView ref for PDF bridge
  // Use postMessage (not injectJavaScript) so the message goes through the
  // document 'message' event — safe for any payload size.
  useEffect(() => {
    registerPdfWebView({
      postMessage: (msg: string) => webViewRef.current?.postMessage(msg),
    });
  }, [dbReady]);

  if ((!fontsLoaded && !fontError && !fontTimeout) || !dbReady) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        {/* Hidden PDF Worker WebView */}
        <View style={styles.hiddenWebView} pointerEvents="none">
          <WebView
            ref={webViewRef}
            source={{ html: PDF_WORKER_HTML, baseUrl: 'file:///' }}
            onMessage={(e) => handlePdfMessage(e.nativeEvent.data)}
            javaScriptEnabled
            domStorageEnabled
            originWhitelist={['*']}
            mixedContentMode="always"
            allowFileAccess
            allowUniversalAccessFromFileURLs
            style={styles.webView}
          />
        </View>

        <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="book/[id]" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="content/[chunkId]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="add-book" options={{ animation: 'slide_from_bottom', presentation: 'modal' }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hiddenWebView: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    zIndex: -1,
  },
  webView: { flex: 1 },
});
