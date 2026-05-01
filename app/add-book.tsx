import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  TextInput, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Colors, Spacing, Radius, Typography } from '../constants/theme';
import { createBook, updateBook } from '../lib/db/books';
import { createChunks } from '../lib/db/chunks';
import { chunkText, detectScannedPdf, extractPdf, extractPdfOCR } from '../lib/processing';
import { processBookChunksWindow } from '../lib/processing/queue';

type Stage = 'idle' | 'extracting' | 'scanning' | 'ocr' | 'chunking' | 'saving';

export default function AddBookScreen() {
  const router = useRouter();
  const [urlInput, setUrlInput] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [stage, setStage] = useState<Stage>('idle');
  const [progressText, setProgressText] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);

  const isProcessing = stage !== 'idle';

  const processFileAtPath = useCallback(async (filePath: string, fileName: string) => {
    setStage('extracting');
    setProgressText('Extracting text...');
    setProgressPercent(2);

    try {
      // Pass the file URI directly to the WebView — no base64 encoding needed.
      // The WebView fetches the file itself via XHR, avoiding the bridge size limit.
      await new Promise<void>((resolve, reject) => {
        extractPdf(filePath, {
          onProgress: (p) => {
            setProgressText(`${p.stage === 'extracting' ? `Extracting page ${p.page}...` : p.stage}...`);
            setProgressPercent(p.percent);
          },
          onResult: async (result) => {
            try {
              const isScanned = detectScannedPdf(result.text, result.totalPages);

              if (isScanned) {
                setStage('ocr');
                setProgressText('Scanned PDF detected — running OCR...');
                setProgressPercent(0);

                await new Promise<void>((res2, rej2) => {
                  extractPdfOCR(filePath, {
                    onProgress: (p) => {
                      setProgressText(`OCR: page ${p.page} of ${p.totalPages}...`);
                      setProgressPercent(p.percent ?? 0);
                    },
                    onResult: async (ocrResult) => {
                      await finalize(ocrResult.text, ocrResult.coverBase64, fileName, filePath, true);
                      res2();
                    },
                    onError: rej2,
                  });
                });
              } else {
                await finalize(result.text, result.coverBase64, fileName, filePath, false);
              }
              resolve();
            } catch (err) {
              reject(err);
            }
          },
          onError: reject,
        });
      });
    } catch (err: any) {
      const msg = typeof err === 'string' ? err : (err?.message ?? 'Failed to process PDF');
      Alert.alert('PDF Error', msg);
      setStage('idle');
    }
  }, []);

  const finalize = async (
    text: string,
    coverBase64: string | null,
    fileName: string,
    filePath: string,
    isScanned: boolean
  ) => {
    setStage('chunking');
    setProgressText('Splitting into chapters...');
    setProgressPercent(85);

    // Extract title from filename
    const title = fileName.replace(/\.pdf$/i, '').replace(/[_-]/g, ' ').trim();

    // Save cover image
    let coverPath: string | null = null;
    if (coverBase64) {
      const coverDir = `${FileSystem.documentDirectory}covers/`;
      await FileSystem.makeDirectoryAsync(coverDir, { intermediates: true });
      coverPath = `${coverDir}${Date.now()}.jpg`;
      await FileSystem.writeAsStringAsync(coverPath, coverBase64, {
        encoding: FileSystem.EncodingType.Base64,
      });
    }

    // Chunk text
    const chunks = chunkText(text);
    setProgressText(`Creating ${chunks.length} summary cards...`);
    setProgressPercent(90);

    // Create book record
    const book = await createBook({ title, file_path: filePath });
    await updateBook(book.id, {
      cover_image_path: coverPath,
      total_chunks: chunks.length,
      processing_status: 'summarizing',
      is_scanned: isScanned ? 1 : 0,
    });

    // Save chunks
    setStage('saving');
    setProgressText('Saving...');
    setProgressPercent(95);
    await createChunks(book.id, chunks);

    setProgressPercent(100);
    setProgressText('Done! Starting AI summarization...');

    // Start background summarization — first window only (fire and forget)
    processBookChunksWindow(book.id).catch(console.warn);

    // Navigate to reader
    setTimeout(() => {
      router.replace(`/book/${book.id}`);
    }, 800);
  };

  const pickFromDevice = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];

      // Copy to app documents dir
      const destDir = `${FileSystem.documentDirectory}books/`;
      await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
      const destPath = `${destDir}${Date.now()}_${asset.name}`;
      await FileSystem.copyAsync({ from: asset.uri, to: destPath });

      await processFileAtPath(destPath, asset.name);
    } catch (err: any) {
      Alert.alert('Error', err?.message ?? 'Could not open file');
    }
  };

  const importFromUrl = async () => {
    if (!urlInput.trim()) return;
    const url = urlInput.trim();
    if (!url.toLowerCase().endsWith('.pdf') && !url.includes('pdf')) {
      Alert.alert('Warning', 'URL may not be a PDF file. Attempting download anyway...');
    }

    setStage('extracting');
    setProgressText('Downloading PDF...');
    setProgressPercent(10);

    try {
      const destDir = `${FileSystem.documentDirectory}books/`;
      await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
      const fileName = url.split('/').pop() ?? `import_${Date.now()}.pdf`;
      const destPath = `${destDir}${Date.now()}_${fileName}`;

      const download = FileSystem.createDownloadResumable(url, destPath, {}, (progress) => {
        const pct = progress.totalBytesExpectedToWrite > 0
          ? Math.round((progress.totalBytesWritten / progress.totalBytesExpectedToWrite) * 40) + 10
          : 20;
        setProgressPercent(pct);
        setProgressText(`Downloading... ${pct}%`);
      });

      const downloaded = await download.downloadAsync();
      if (!downloaded?.uri) throw new Error('Download failed');

      await processFileAtPath(downloaded.uri, fileName);
    } catch (err: any) {
      Alert.alert('Download Error', err?.message ?? 'Failed to download PDF');
      setStage('idle');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: Colors.surface }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} disabled={isProcessing} hitSlop={8}>
          <MaterialIcons name="close" size={24} color={isProcessing ? Colors.outline : Colors.onSurface} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: Colors.onSurface }]}>Add New Book</Text>
        <View style={{ width: 24 }} />
      </View>

      {isProcessing ? (
        /* Processing state */
        <View style={styles.processingContainer}>
          <View style={[styles.progressCard, { backgroundColor: Colors.surfaceContainerLowest }]}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={[styles.progressTitle, { color: Colors.onSurface }]}>
              {stage === 'extracting' && 'Extracting Text'}
              {stage === 'ocr' && 'Running OCR'}
              {stage === 'chunking' && 'Creating Chapters'}
              {stage === 'saving' && 'Saving'}
              {stage === 'scanning' && 'Scanning'}
            </Text>
            <Text style={[styles.progressText, { color: Colors.onSurfaceVariant }]}>
              {progressText}
            </Text>
            <View style={[styles.progressBarBg, { backgroundColor: Colors.surfaceContainerHigh }]}>
              <View
                style={[styles.progressBarFill, { backgroundColor: Colors.primary, width: `${progressPercent}%` }]}
              />
            </View>
            <Text style={[styles.progressPct, { color: Colors.primary }]}>
              {progressPercent}%
            </Text>
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Drop zone */}
          <TouchableOpacity
            onPress={pickFromDevice}
            style={[styles.dropZone, { borderColor: Colors.outlineVariant, backgroundColor: Colors.surfaceContainerLow }]}
            activeOpacity={0.8}
          >
            <MaterialIcons name="upload-file" size={40} color={Colors.primary} />
            <Text style={[styles.dropTitle, { color: Colors.onSurface }]}>Drop your PDF here</Text>
            <Text style={[styles.dropSub, { color: Colors.onSurfaceVariant }]}>
              Select a digital manuscript or drag and drop to start your curation.
            </Text>
          </TouchableOpacity>

          {/* Sources */}
          <Text style={[styles.sourcesLabel, { color: Colors.onSurfaceVariant }]}>SOURCES</Text>

          <TouchableOpacity
            onPress={pickFromDevice}
            style={[styles.sourceRow, { backgroundColor: Colors.surfaceContainerLowest }]}
            activeOpacity={0.85}
          >
            <View style={[styles.sourceIcon, { backgroundColor: Colors.secondaryContainer }]}>
              <MaterialIcons name="phone-android" size={22} color={Colors.primary} />
            </View>
            <Text style={[styles.sourceLabel, { color: Colors.onSurface }]}>Device Storage</Text>
            <MaterialIcons name="chevron-right" size={20} color={Colors.outline} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowUrlInput(!showUrlInput)}
            style={[styles.sourceRow, { backgroundColor: Colors.surfaceContainerLowest }]}
            activeOpacity={0.85}
          >
            <View style={[styles.sourceIcon, { backgroundColor: Colors.secondaryContainer }]}>
              <MaterialIcons name="link" size={22} color={Colors.primary} />
            </View>
            <Text style={[styles.sourceLabel, { color: Colors.onSurface }]}>Import URL</Text>
            <MaterialIcons name={showUrlInput ? 'expand-less' : 'expand-more'} size={20} color={Colors.outline} />
          </TouchableOpacity>

          {showUrlInput && (
            <View style={[styles.urlInputCard, { backgroundColor: Colors.surfaceContainerLowest }]}>
              <TextInput
                style={[styles.urlInput, { backgroundColor: Colors.surfaceContainerHigh, color: Colors.onSurface }]}
                value={urlInput}
                onChangeText={setUrlInput}
                placeholder="https://example.com/book.pdf"
                placeholderTextColor={Colors.outline}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
              <TouchableOpacity
                onPress={importFromUrl}
                style={[styles.urlImportBtn, { backgroundColor: Colors.primary }]}
                disabled={!urlInput.trim()}
              >
                <Text style={[styles.urlImportBtnText, { color: Colors.onPrimary }]}>Import</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={[styles.infoCard, { backgroundColor: Colors.surfaceContainerLow }]}>
            <MaterialIcons name="auto-awesome" size={16} color={Colors.primary} />
            <Text style={[styles.infoText, { color: Colors.onSurfaceVariant }]}>
              AI auto-generates chapter summaries and reading time estimates during import.
            </Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
  },
  headerTitle: { fontFamily: 'Manrope_700Bold', fontSize: 18 },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.md,
  },
  dropZone: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: Radius.xl,
    padding: Spacing.xxxl,
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  dropTitle: { fontFamily: 'Manrope_700Bold', fontSize: 18 },
  dropSub: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center', lineHeight: 20 },
  sourcesLabel: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    letterSpacing: 1.5,
    marginBottom: 4,
    marginTop: Spacing.sm,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: Radius.xl,
    gap: Spacing.md,
  },
  sourceIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceLabel: { fontFamily: 'Inter_500Medium', fontSize: 15, flex: 1 },
  urlInputCard: {
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  urlInput: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    borderRadius: Radius.lg,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
  },
  urlImportBtn: {
    paddingVertical: 12,
    borderRadius: Radius.full,
    alignItems: 'center',
  },
  urlImportBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  infoCard: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    alignItems: 'flex-start',
    marginTop: Spacing.sm,
  },
  infoText: { fontFamily: 'Inter_400Regular', fontSize: 13, flex: 1, lineHeight: 20 },
  processingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  progressCard: {
    width: '100%',
    borderRadius: Radius.xl,
    padding: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.lg,
  },
  progressTitle: { fontFamily: 'Manrope_700Bold', fontSize: 20 },
  progressText: { fontFamily: 'Inter_400Regular', fontSize: 14, textAlign: 'center' },
  progressBarBg: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressPct: { fontFamily: 'Manrope_700Bold', fontSize: 24 },
});
