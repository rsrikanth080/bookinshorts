// PDF Bridge: communicates with the hidden WebView running pdf-worker.html
// The WebView is mounted at root level and persists for the app lifetime.

export type PdfExtractionResult = {
  text: string;
  totalPages: number;
  coverBase64: string | null;
  isOCR?: boolean;
};

export type PdfProgress = {
  stage: string;
  percent: number;
  page?: number;
  totalPages?: number;
};

export type PdfMessage =
  | { type: 'ready' }
  | { type: 'meta'; totalPages: number }
  | { type: 'progress'; stage: string; percent: number; page?: number; totalPages?: number }
  | { type: 'result'; text: string; totalPages: number; coverBase64: string | null; isOCR?: boolean }
  | { type: 'error'; message: string };

export type PdfBridgeCallback = {
  onProgress?: (progress: PdfProgress) => void;
  onResult?: (result: PdfExtractionResult) => void;
  onError?: (error: string) => void;
};

// Global registry of active callbacks (one at a time)
let activeCallback: PdfBridgeCallback | null = null;
let webViewRef: { postMessage: (msg: string) => void } | null = null;

export function registerPdfWebView(ref: { postMessage: (msg: string) => void }): void {
  webViewRef = ref;
}

export function handlePdfMessage(rawData: string): void {
  try {
    const msg: PdfMessage = JSON.parse(rawData);
    if (!activeCallback) return;

    switch (msg.type) {
      case 'progress':
        activeCallback.onProgress?.({ stage: msg.stage, percent: msg.percent, page: msg.page });
        break;
      case 'result':
        activeCallback.onResult?.({
          text: msg.text,
          totalPages: msg.totalPages,
          coverBase64: msg.coverBase64,
          isOCR: msg.isOCR,
        });
        activeCallback = null;
        break;
      case 'error':
        activeCallback.onError?.(msg.message);
        activeCallback = null;
        break;
    }
  } catch (err) {
    console.warn('PdfBridge parse error:', err);
  }
}

export function extractPdf(fileUri: string, callbacks: PdfBridgeCallback): void {
  if (!webViewRef) {
    callbacks.onError?.('PDF worker not ready');
    return;
  }
  activeCallback = callbacks;
  webViewRef.postMessage(JSON.stringify({ type: 'extract', fileUri }));
}

export function extractPdfOCR(fileUri: string, callbacks: PdfBridgeCallback): void {
  if (!webViewRef) {
    callbacks.onError?.('PDF worker not ready');
    return;
  }
  activeCallback = callbacks;
  webViewRef.postMessage(JSON.stringify({ type: 'ocr', fileUri }));
}
