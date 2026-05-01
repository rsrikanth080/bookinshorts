// Auto-generated — do not edit directly, edit assets/pdf-worker.html
export const PDF_WORKER_HTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>PDF Worker</title>
</head>
<body>
<canvas id="canvas" style="display:none;"></canvas>
<script>
(function() {
  var PDFJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  var pdfjsLib = null;

  function postMsg(data) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify(data));
    }
  }

  function loadScript(url) {
    return new Promise(function(resolve, reject) {
      var script = document.createElement('script');
      script.src = url;
      script.onload = resolve;
      script.onerror = function() { reject(new Error('Failed to load CDN script: ' + url)); };
      document.head.appendChild(script);
    });
  }

  async function initPDFJS() {
    if (pdfjsLib) return pdfjsLib;
    try { delete window.Worker; } catch(e) { try { window.Worker = undefined; } catch(e2) {} }
    await loadScript(PDFJS_URL);
    pdfjsLib = window.pdfjsLib;
    pdfjsLib.GlobalWorkerOptions.workerSrc = '';
    return pdfjsLib;
  }

  // Load bytes from a file:// URI using XHR.
  // fetch() does NOT support file:// URLs in Android WebView (Chrome blocks the scheme).
  // XHR with allowFileAccess=true works correctly.
  function loadFileAsBytes(uri) {
    return new Promise(function(resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', uri, true);
      xhr.responseType = 'arraybuffer';
      xhr.timeout = 30000;
      xhr.onload = function() {
        if (xhr.status === 0 || xhr.status === 200) {
          resolve(new Uint8Array(xhr.response));
        } else {
          reject(new Error('XHR status ' + xhr.status + ' for: ' + uri));
        }
      };
      xhr.onerror = function() { reject(new Error('XHR network error reading: ' + uri)); };
      xhr.ontimeout = function() { reject(new Error('Timeout reading PDF file')); };
      xhr.send();
    });
  }

  async function extractText(fileUri) {
    try {
      postMsg({ type: 'progress', stage: 'loading', percent: 0 });

      const lib = await initPDFJS();

      postMsg({ type: 'progress', stage: 'reading', percent: 2 });
      const bytes = await loadFileAsBytes(fileUri);

      postMsg({ type: 'progress', stage: 'parsing', percent: 5 });
      const pdf = await lib.getDocument({ data: bytes }).promise;
      const totalPages = pdf.numPages;

      postMsg({ type: 'meta', totalPages: totalPages });

      var fullText = '';
      var BATCH_SIZE = 10;

      for (var pageNum = 1; pageNum <= totalPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .map(function(item) { return item.str; })
          .join(' ')
          .replace(/\\s+/g, ' ');
        fullText += pageText + '\\n\\n';

        if (pageNum % BATCH_SIZE === 0 || pageNum === totalPages) {
          const percent = 5 + Math.round((pageNum / totalPages) * 75);
          postMsg({ type: 'progress', stage: 'extracting', percent: percent, page: pageNum });
        }
      }

      postMsg({ type: 'progress', stage: 'cover', percent: 82 });
      var coverBase64 = null;
      try {
        const page1 = await pdf.getPage(1);
        const viewport = page1.getViewport({ scale: 0.5 });
        const canvas = document.getElementById('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page1.render({ canvasContext: ctx, viewport: viewport }).promise;
        coverBase64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
      } catch(e) {}

      postMsg({ type: 'progress', stage: 'done', percent: 100 });
      postMsg({ type: 'result', text: fullText, totalPages: totalPages, coverBase64: coverBase64 });

    } catch (err) {
      postMsg({ type: 'error', message: String(err && err.message ? err.message : err) });
    }
  }

  async function runOCR(fileUri) {
    try {
      postMsg({ type: 'progress', stage: 'ocr_loading', percent: 0 });
      const lib = await initPDFJS();

      postMsg({ type: 'progress', stage: 'reading', percent: 2 });
      const bytes = await loadFileAsBytes(fileUri);

      const pdf = await lib.getDocument({ data: bytes }).promise;
      const totalPages = pdf.numPages;

      await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
      const worker = await Tesseract.createWorker('eng');

      var fullText = '';
      var coverBase64 = null;

      for (var pageNum = 1; pageNum <= totalPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const scale = pageNum === 1 ? 1.5 : 1.2;
        const viewport = page.getViewport({ scale: scale });
        const canvas = document.getElementById('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport: viewport }).promise;

        if (pageNum === 1) {
          coverBase64 = canvas.toDataURL('image/jpeg', 0.7).split(',')[1];
        }

        const imageData = canvas.toDataURL('image/png');
        const { data: { text } } = await worker.recognize(imageData);
        fullText += text + '\\n\\n';

        const percent = Math.round((pageNum / totalPages) * 90);
        postMsg({ type: 'progress', stage: 'ocr', percent: percent, page: pageNum, totalPages: totalPages });
      }

      await worker.terminate();
      postMsg({ type: 'progress', stage: 'done', percent: 100 });
      postMsg({ type: 'result', text: fullText, totalPages: totalPages, coverBase64: coverBase64, isOCR: true });

    } catch (err) {
      postMsg({ type: 'error', message: String(err && err.message ? err.message : err) });
    }
  }

  document.addEventListener('message', function(event) { handleMessage(event.data); });
  window.addEventListener('message', function(event) { handleMessage(event.data); });

  function handleMessage(rawData) {
    try {
      var msg = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
      if (msg.type === 'extract') {
        extractText(msg.fileUri);
      } else if (msg.type === 'ocr') {
        runOCR(msg.fileUri);
      }
    } catch(e) {
      postMsg({ type: 'error', message: 'handleMessage error: ' + e.message });
    }
  }

  postMsg({ type: 'ready' });
})();
<\/script>
</body>
</html>
`;
