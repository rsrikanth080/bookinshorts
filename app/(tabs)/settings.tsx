import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, TextInput, ScrollView,
  ActivityIndicator, Alert, StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { BottomNav } from '../../components/ui';
import { getAllSettings, setSetting, clearAllSettings } from '../../lib/db/settings';
import { getAllBooks, deleteBook } from '../../lib/db/books';
import { testLLMConnection } from '../../lib/llm';
import { getOllamaModels } from '../../lib/llm/ollama';
import { LLM_PROVIDERS, PROVIDER_LABELS, PROVIDER_MODELS, PROVIDER_BADGE, PROVIDER_HINT, DEFAULT_OLLAMA_URL } from '../../constants';
import type { LLMProvider } from '../../constants';

export default function SettingsScreen() {
  const router = useRouter();
  const [provider, setProvider] = useState<LLMProvider>('ollama');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gpt-oss:20b');
  const [ollamaUrl, setOllamaUrl] = useState(DEFAULT_OLLAMA_URL);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'ok' | 'fail'>('idle');
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>('system');
  const [saving, setSaving] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<string[]>([]);

  useEffect(() => {
    getAllSettings().then((s) => {
      setProvider((s.llm_provider as LLMProvider) ?? 'ollama');
      setApiKey(s.llm_api_key ?? '');
      setModel(s.llm_model ?? 'gpt-oss:20b');
      setOllamaUrl(s.ollama_base_url ?? DEFAULT_OLLAMA_URL);
      setTheme((s.theme as 'system' | 'light' | 'dark') ?? 'system');
    });
  }, []);

  const saveSettings = async () => {
    setSaving(true);
    await setSetting('llm_provider', provider);
    await setSetting('llm_api_key', apiKey);
    await setSetting('llm_model', model);
    await setSetting('ollama_base_url', ollamaUrl);
    await setSetting('theme', theme);
    setSaving(false);
    Alert.alert('Saved', 'Settings updated successfully');
  };

  const handleTest = async () => {
    setTesting(true);
    setTestStatus('idle');
    const ok = await testLLMConnection({ provider, apiKey, model, ollamaBaseUrl: ollamaUrl });
    setTestStatus(ok ? 'ok' : 'fail');
    setTesting(false);
  };

  const handleFetchModels = async () => {
    setFetchingModels(true);
    try {
      const models = await getOllamaModels(ollamaUrl, apiKey);
      if (models.length === 0) {
        Alert.alert('No models found', 'Could not reach Ollama or no models are installed.\n\nMake sure Ollama is running and the URL is correct.');
      } else {
        setFetchedModels(models);
        // Auto-select first if current model isn't in list
        if (!models.includes(model)) setModel(models[0]);
      }
    } finally {
      setFetchingModels(false);
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Reset App',
      'This will delete all books, summaries, and settings. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Everything',
          style: 'destructive',
          onPress: async () => {
            const books = await getAllBooks();
            for (const b of books) await deleteBook(b.id);
            await clearAllSettings();
            router.replace('/onboarding');
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: Colors.surface }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface} />
      <SafeAreaView edges={['top']} style={{ backgroundColor: Colors.surface }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
            <MaterialIcons name="arrow-back" size={24} color={Colors.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: Colors.onSurface }]}>Settings</Text>
          <Text style={[styles.appName, { color: Colors.primary }]}>BookInShorts</Text>
        </View>
      </SafeAreaView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Profile */}
        <View style={[styles.profileCard, { backgroundColor: Colors.surfaceContainerLowest }]}>
          <View style={[styles.avatar, { backgroundColor: Colors.secondaryContainer }]}>
            <MaterialIcons name="person" size={36} color={Colors.primary} />
          </View>
          <View style={styles.profileText}>
            <Text style={[styles.profileTitle, { color: Colors.onSurface }]}>Editorial Account</Text>
            <Text style={[styles.profileSubtitle, { color: Colors.onSurfaceVariant }]}>
              Personalize your reading experience and AI synthesis engine.
            </Text>
          </View>
        </View>

        {/* LLM Settings */}
        <Text style={[styles.sectionLabel, { color: Colors.onSurfaceVariant }]}>LLM ENGINE SETTINGS</Text>
        <View style={[styles.card, { backgroundColor: Colors.surfaceContainerLowest }]}>
          <Text style={[styles.fieldLabel, { color: Colors.onSurfaceVariant }]}>LLM Provider</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.providerRow}>
            {LLM_PROVIDERS.map((p) => (
              <TouchableOpacity
                key={p}
                onPress={() => { setProvider(p); setModel(PROVIDER_MODELS[p][0]); }}
                style={[
                  styles.providerChip,
                  { backgroundColor: provider === p ? Colors.primary : Colors.surfaceContainerHigh },
                ]}
              >
                <Text style={[styles.providerChipText, { color: provider === p ? Colors.onPrimary : Colors.onSurfaceVariant }]}>
                  {PROVIDER_LABELS[p]}
                </Text>
                {PROVIDER_BADGE[p] && (
                  <View style={[styles.freeBadge, { backgroundColor: '#22c55e' }]}>
                    <Text style={styles.freeBadgeText}>{PROVIDER_BADGE[p]}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Provider hint */}
          <View style={[styles.providerHint, { backgroundColor: Colors.surfaceContainerHigh }]}>
            <MaterialIcons
              name={provider === 'gemini' ? 'stars' : provider === 'ollama' ? 'computer' : 'info-outline'}
              size={13}
              color={provider === 'gemini' ? '#22c55e' : Colors.onSurfaceVariant}
            />
            <Text style={[styles.providerHintText, { color: Colors.onSurfaceVariant }]}>
              {PROVIDER_HINT[provider]}
            </Text>
          </View>

          {provider === 'ollama' ? (
            <>
              <Text style={[styles.fieldLabel, { color: Colors.onSurfaceVariant, marginTop: Spacing.lg }]}>
                Ollama Base URL
              </Text>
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
                />
                <TouchableOpacity
                  onPress={() => setShowKey(!showKey)}
                  style={[styles.eyeBtn, { backgroundColor: Colors.surfaceContainerHigh }]}
                >
                  <MaterialIcons name={showKey ? 'visibility-off' : 'visibility'} size={18} color={Colors.onSurfaceVariant} />
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Text style={[styles.fieldLabel, { color: Colors.onSurfaceVariant, marginTop: Spacing.lg }]}>API Key</Text>
              <View style={styles.keyRow}>
                <TextInput
                  style={[styles.input, styles.keyInput, { backgroundColor: Colors.surfaceContainerHigh, color: Colors.onSurface }]}
                  value={apiKey}
                  onChangeText={setApiKey}
                  placeholder="••••••••••••••••"
                  placeholderTextColor={Colors.outline}
                  secureTextEntry={!showKey}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  onPress={() => setShowKey(!showKey)}
                  style={[styles.eyeBtn, { backgroundColor: Colors.surfaceContainerHigh }]}
                >
                  <MaterialIcons name={showKey ? 'visibility-off' : 'visibility'} size={18} color={Colors.onSurfaceVariant} />
                </TouchableOpacity>
              </View>
            </>
          )}

          {/* Model picker */}
          <View style={styles.modelLabelRow}>
            <Text style={[styles.fieldLabel, { color: Colors.onSurfaceVariant }]}>Model</Text>
            {provider === 'ollama' && (
              <TouchableOpacity
                onPress={handleFetchModels}
                disabled={fetchingModels}
                style={[styles.fetchBtn, { backgroundColor: Colors.surfaceContainerHigh }]}
              >
                {fetchingModels
                  ? <ActivityIndicator size="small" color={Colors.primary} style={{ marginRight: 4 }} />
                  : <MaterialIcons name="sync" size={14} color={Colors.primary} />}
                <Text style={[styles.fetchBtnText, { color: Colors.primary }]}>
                  {fetchingModels ? 'Fetching…' : 'Fetch from Ollama'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          {/* Show fetched models when available, else fallback to preset list */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {(fetchedModels.length > 0 ? fetchedModels : PROVIDER_MODELS[provider]).map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setModel(m)}
                style={[
                  styles.modelChip,
                  { backgroundColor: model === m ? Colors.primary : Colors.surfaceContainerHigh },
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

          {/* Test row */}
          <View style={styles.testRow}>
            <View style={[styles.statusDot, {
              backgroundColor: testStatus === 'ok' ? '#22c55e' : testStatus === 'fail' ? Colors.error : Colors.surfaceContainerHigh,
            }]} />
            <Text style={[styles.statusText, { color: Colors.onSurfaceVariant }]}>
              {testStatus === 'ok' ? 'Connected!' : testStatus === 'fail' ? 'Connection failed' : 'Ready to connect'}
            </Text>
            <TouchableOpacity
              onPress={handleTest}
              style={[styles.testBtn, { backgroundColor: Colors.secondaryContainer }]}
              disabled={testing}
            >
              {testing
                ? <ActivityIndicator size="small" color={Colors.primary} />
                : <Text style={[styles.testBtnText, { color: Colors.primary }]}>Test</Text>
              }
            </TouchableOpacity>
          </View>
        </View>

        {/* Theme */}
        <Text style={[styles.sectionLabel, { color: Colors.onSurfaceVariant }]}>APPEARANCE</Text>
        <View style={[styles.card, { backgroundColor: Colors.surfaceContainerLowest }]}>
          <View style={styles.settingRow}>
            <View style={[styles.settingIcon, { backgroundColor: Colors.secondaryContainer }]}>
              <MaterialIcons name="dark-mode" size={20} color={Colors.primary} />
            </View>
            <Text style={[styles.settingLabel, { color: Colors.onSurface }]}>Theme</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.themeRow}>
              {(['system', 'light', 'dark'] as const).map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setTheme(t)}
                  style={[styles.themeChip, { backgroundColor: theme === t ? Colors.primary : Colors.surfaceContainerHigh }]}
                >
                  <Text style={[styles.themeChipText, { color: theme === t ? Colors.onPrimary : Colors.onSurfaceVariant }]}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>

        {/* Save */}
        <TouchableOpacity
          onPress={saveSettings}
          style={[styles.saveBtn, { backgroundColor: Colors.primary }]}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving
            ? <ActivityIndicator size="small" color={Colors.onPrimary} />
            : <Text style={[styles.saveBtnText, { color: Colors.onPrimary }]}>Save Settings</Text>
          }
        </TouchableOpacity>

        {/* Danger zone */}
        <TouchableOpacity onPress={handleReset} style={styles.resetBtn} activeOpacity={0.7}>
          <MaterialIcons name="logout" size={16} color={Colors.error} />
          <Text style={[styles.resetBtnText, { color: Colors.error }]}>Reset App</Text>
        </TouchableOpacity>
      </ScrollView>

      <BottomNav colors={Colors} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
  },
  headerTitle: { fontFamily: 'Manrope_700Bold', fontSize: 18, flex: 1, textAlign: 'center' },
  appName: { fontFamily: 'Manrope_800ExtraBold', fontSize: 16 },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: 140,
    gap: Spacing.md,
  },
  profileCard: {
    flexDirection: 'row',
    gap: Spacing.lg,
    padding: Spacing.xl,
    borderRadius: Radius.xl,
    alignItems: 'center',
    marginBottom: Spacing.sm,
    ...Shadow.card,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileText: { flex: 1, flexShrink: 1 },
  profileTitle: { fontFamily: 'Manrope_700Bold', fontSize: 17 },
  profileSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 },
  sectionLabel: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    letterSpacing: 1.5,
    marginTop: Spacing.sm,
    marginBottom: 4,
  },
  card: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: Spacing.sm,
    ...Shadow.card,
  },
  fieldLabel: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  providerRow: { marginBottom: 4 },
  providerChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    marginRight: Spacing.sm,
  },
  providerChipText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  input: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    borderRadius: Radius.lg,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
  },
  keyRow: { flexDirection: 'row', gap: Spacing.sm },
  keyInput: { flex: 1 },
  eyeBtn: { padding: 12, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center' },
  modelChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    marginRight: Spacing.sm,
  },
  modelChipText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  testRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontFamily: 'Inter_400Regular', fontSize: 12, flex: 1 },
  testBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radius.full,
    minWidth: 80,
    alignItems: 'center',
  },
  testBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  modelLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
    marginBottom: 4,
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
  freeBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 5,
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
    gap: 6,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    marginTop: 2,
  },
  providerHintText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 16,
    flex: 1,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingLabel: { fontFamily: 'Inter_500Medium', fontSize: 14, flex: 0 },
  themeRow: { flex: 1 },
  themeChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    marginLeft: Spacing.sm,
  },
  themeChipText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  saveBtn: {
    paddingVertical: 15,
    borderRadius: Radius.full,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  saveBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
  },
  resetBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
});
