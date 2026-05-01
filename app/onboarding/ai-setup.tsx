import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, TextInput, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, Typography } from '../../constants/theme';
import { setSetting } from '../../lib/db/settings';
import { testLLMConnection } from '../../lib/llm';
import { getOllamaModels } from '../../lib/llm/ollama';
import { LLM_PROVIDERS, PROVIDER_LABELS, PROVIDER_MODELS, PROVIDER_BADGE, PROVIDER_HINT, DEFAULT_OLLAMA_URL } from '../../constants';
import type { LLMProvider } from '../../constants';

const PROVIDER_ICONS: Record<LLMProvider, keyof typeof MaterialIcons.glyphMap> = {
  openai: 'auto-awesome',
  anthropic: 'psychology',
  gemini: 'stars',
  ollama: 'computer',
};

export default function AISetupScreen() {
  const router = useRouter();
  const [selectedProvider, setSelectedProvider] = useState<LLMProvider>('ollama');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState(PROVIDER_MODELS.ollama[0]); // qwen3.6
  const [ollamaUrl, setOllamaUrl] = useState(DEFAULT_OLLAMA_URL);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<string[]>([]);

  const handleProviderSelect = (p: LLMProvider) => {
    setSelectedProvider(p);
    setModel(PROVIDER_MODELS[p][0]);
    setApiKey('');
  };

  const handleFinish = async (skip = false) => {
    if (!skip) {
      await setSetting('llm_provider', selectedProvider);
      await setSetting('llm_api_key', apiKey);
      await setSetting('llm_model', model);
      await setSetting('ollama_base_url', ollamaUrl);
    }
    await setSetting('onboarding_complete', 'true');
    router.replace('/(tabs)/');
  };

  const handleFetchModels = async () => {
    setFetchingModels(true);
    try {
      const models = await getOllamaModels(ollamaUrl, apiKey);
      if (models.length === 0) {
        Alert.alert('No models found', 'Could not reach Ollama or no models are installed.\n\nMake sure Ollama is running and the URL is correct.');
      } else {
        setFetchedModels(models);
        if (!models.includes(model)) setModel(models[0]);
      }
    } finally {
      setFetchingModels(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const ok = await testLLMConnection({
        provider: selectedProvider,
        apiKey,
        model,
        ollamaBaseUrl: ollamaUrl,
      });
      Alert.alert(
        ok ? '✅ Connected!' : '❌ Connection Failed',
        ok ? 'Your AI provider is ready.' : 'Check your settings and try again.'
      );
    } finally {
      setTesting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: Colors.surface }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
            <MaterialIcons name="arrow-back" size={24} color={Colors.primary} />
          </TouchableOpacity>
          <Text style={[styles.appName, { color: Colors.primary }]}>BookInShorts</Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Provider grid */}
        <View style={styles.providerGrid}>
          {LLM_PROVIDERS.map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => handleProviderSelect(p)}
              style={[
                styles.providerCard,
                { backgroundColor: Colors.surfaceContainerLowest },
                selectedProvider === p && { borderColor: Colors.primary, borderWidth: 2 },
              ]}
              activeOpacity={0.85}
            >
              <View style={[styles.providerIcon, { backgroundColor: Colors.secondaryContainer }]}>
                <MaterialIcons name={PROVIDER_ICONS[p]} size={28} color={Colors.primary} />
              </View>
              <Text style={[styles.providerLabel, { color: Colors.onSurface }]}>
                {PROVIDER_LABELS[p]}
              </Text>
              {PROVIDER_BADGE[p] && (
                <View style={[styles.freeBadge, { backgroundColor: '#22c55e' }]}>
                  <Text style={styles.freeBadgeText}>{PROVIDER_BADGE[p]}</Text>
                </View>
              )}
              {selectedProvider === p && (
                <View style={[styles.checkBadge, { backgroundColor: Colors.primary }]}>
                  <MaterialIcons name="check" size={12} color={Colors.onPrimary} />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Provider hint */}
        <View style={[styles.providerHint, { backgroundColor: Colors.surfaceContainerLow }]}>
          <MaterialIcons
            name={selectedProvider === 'gemini' ? 'stars' : selectedProvider === 'ollama' ? 'computer' : 'info-outline'}
            size={14}
            color={selectedProvider === 'gemini' ? '#22c55e' : Colors.onSurfaceVariant}
          />
          <Text style={[styles.providerHintText, { color: Colors.onSurfaceVariant }]}>
            {PROVIDER_HINT[selectedProvider]}
          </Text>
        </View>

        {/* Headline */}
        <View style={styles.textBlock}>
          <Text style={[styles.title, { color: Colors.onSurface }]}>Power Your Insights</Text>
          <Text style={[styles.subtitle, { color: Colors.onSurfaceVariant }]}>
            BookInShorts uses your own AI keys to generate summaries. Connect your preferred provider to begin.
          </Text>
        </View>

        {/* Config fields */}
        <View style={[styles.configCard, { backgroundColor: Colors.surfaceContainerLowest }]}>
          {selectedProvider === 'ollama' ? (
            <>
              <Text style={[styles.fieldLabel, { color: Colors.onSurfaceVariant }]}>Ollama Base URL</Text>
              <TextInput
                style={[styles.input, { backgroundColor: Colors.surfaceContainerHigh, color: Colors.onSurface }]}
                value={ollamaUrl}
                onChangeText={setOllamaUrl}
                placeholder="http://localhost:11434 or https://ollama.com"
                placeholderTextColor={Colors.outline}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text style={[styles.fieldLabel, { color: Colors.onSurfaceVariant, marginTop: Spacing.lg }]}>
                API Key <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 11 }}>(optional — cloud Ollama only)</Text>
              </Text>
              <View style={styles.keyRow}>
                <TextInput
                  style={[styles.input, styles.keyInput, { backgroundColor: Colors.surfaceContainerHigh, color: Colors.onSurface }]}
                  value={apiKey}
                  onChangeText={setApiKey}
                  placeholder="Leave blank for local Ollama"
                  placeholderTextColor={Colors.outline}
                  secureTextEntry={!showKey}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  onPress={() => setShowKey(!showKey)}
                  style={[styles.eyeBtn, { backgroundColor: Colors.surfaceContainerHigh }]}
                >
                  <MaterialIcons name={showKey ? 'visibility-off' : 'visibility'} size={20} color={Colors.onSurfaceVariant} />
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Text style={[styles.fieldLabel, { color: Colors.onSurfaceVariant }]}>API Key</Text>
              <View style={styles.keyRow}>
                <TextInput
                  style={[styles.input, styles.keyInput, { backgroundColor: Colors.surfaceContainerHigh, color: Colors.onSurface }]}
                  value={apiKey}
                  onChangeText={setApiKey}
                  placeholder={`Enter your ${PROVIDER_LABELS[selectedProvider]} API key`}
                  placeholderTextColor={Colors.outline}
                  secureTextEntry={!showKey}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  onPress={() => setShowKey(!showKey)}
                  style={[styles.eyeBtn, { backgroundColor: Colors.surfaceContainerHigh }]}
                >
                  <MaterialIcons name={showKey ? 'visibility-off' : 'visibility'} size={20} color={Colors.onSurfaceVariant} />
                </TouchableOpacity>
              </View>
            </>
          )}

          {/* Model picker */}
          <View style={styles.modelLabelRow}>
            <Text style={[styles.fieldLabel, { color: Colors.onSurfaceVariant, marginTop: Spacing.lg }]}>Model</Text>
            {selectedProvider === 'ollama' && (
              <TouchableOpacity
                onPress={handleFetchModels}
                disabled={fetchingModels}
                style={[styles.fetchBtn, { backgroundColor: Colors.surfaceContainerHigh, marginTop: Spacing.lg }]}
              >
                {fetchingModels
                  ? <ActivityIndicator size="small" color={Colors.primary} style={{ marginRight: 4 }} />
                  : <MaterialIcons name="sync" size={13} color={Colors.primary} />}
                <Text style={[styles.fetchBtnText, { color: Colors.primary }]}>
                  {fetchingModels ? 'Fetching…' : 'Fetch from Ollama'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.modelRow}>
            {(fetchedModels.length > 0 ? fetchedModels : PROVIDER_MODELS[selectedProvider]).map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setModel(m)}
                style={[
                  styles.modelChip,
                  {
                    backgroundColor: model === m ? Colors.primary : Colors.surfaceContainerHigh,
                  },
                ]}
              >
                <Text style={[styles.modelChipText, { color: model === m ? Colors.onPrimary : Colors.onSurfaceVariant }]}>
                  {m}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {fetchedModels.length > 0 && (
            <Text style={[styles.fetchedNote, { color: Colors.onSurfaceVariant }]}>
              {fetchedModels.length} model{fetchedModels.length !== 1 ? 's' : ''} installed on your Ollama server
            </Text>
          )}

          {/* Test connection */}
          <View style={styles.testRow}>
            <View style={[styles.statusDot, { backgroundColor: Colors.surfaceContainerHigh }]} />
            <Text style={[styles.statusText, { color: Colors.onSurfaceVariant }]}>Ready to connect</Text>
            <TouchableOpacity
              onPress={handleTest}
              style={[styles.testBtn, { backgroundColor: Colors.secondaryContainer }]}
              disabled={testing}
            >
              {testing ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Text style={[styles.testBtnText, { color: Colors.primary }]}>Test Connection</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Bottom actions */}
      <View style={[styles.bottomActions, { backgroundColor: Colors.surface }]}>
        <TouchableOpacity
          onPress={() => handleFinish(false)}
          style={[styles.connectBtn, { backgroundColor: Colors.primary }]}
          activeOpacity={0.85}
        >
          <Text style={[styles.connectBtnText, { color: Colors.onPrimary }]}>Connect AI</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleFinish(true)}>
          <Text style={[styles.skipLink, { color: Colors.onSurfaceVariant }]}>Skip for Now</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xl },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  appName: { fontFamily: 'Manrope_800ExtraBold', fontSize: 18 },
  providerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginVertical: Spacing.xl,
  },
  providerCard: {
    width: '47%',
    padding: Spacing.lg,
    borderRadius: Radius.xl,
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1.5,
    borderColor: 'transparent',
    ...{ shadowColor: '#191c1d', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  },
  providerIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  providerLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  freeBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  freeBadgeText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9,
    color: '#fff',
    letterSpacing: 0.5,
  },
  providerHint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    marginBottom: Spacing.lg,
    marginTop: -Spacing.md,
  },
  providerHintText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
  },
  textBlock: { marginBottom: Spacing.xl, gap: Spacing.sm },
  title: { fontFamily: 'Manrope_800ExtraBold', fontSize: 28, lineHeight: 36 },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 },
  configCard: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    gap: 4,
  },
  fieldLabel: { fontFamily: 'Inter_500Medium', fontSize: 12, marginBottom: 4 },
  input: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    borderRadius: Radius.lg,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
  },
  keyRow: { flexDirection: 'row', gap: Spacing.sm },
  keyInput: { flex: 1 },
  eyeBtn: {
    padding: 12,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modelRow: { marginTop: 4 },
  modelLabelRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  fetchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  fetchBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  fetchedNote: { fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 2 },
  modelChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    marginRight: Spacing.sm,
  },
  modelChipText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  testRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontFamily: 'Inter_400Regular', fontSize: 12, flex: 1 },
  testBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    borderRadius: Radius.full,
    minWidth: 130,
    alignItems: 'center',
  },
  testBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  bottomActions: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    gap: Spacing.md,
    borderTopWidth: 0,
  },
  connectBtn: {
    paddingVertical: 16,
    borderRadius: Radius.full,
    alignItems: 'center',
  },
  connectBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  skipLink: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
  },
});
