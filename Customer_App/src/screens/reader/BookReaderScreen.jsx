import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  ActivityIndicator,
  Image,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Pdf from 'react-native-pdf';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { WebView } from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getBookReadUrl } from '../../services/api';
import { getReadingOptions } from '../../data/readingBooks';
import {
  getAllReadingProgress,
  getReadingProgressForBook,
  saveReadingProgress,
} from '../../utils/readingProgress';

const PRIMARY_GREEN = '#54AE44';
const DARK_READER = '#17221A';
const DEFAULT_PDF_SCALE = 1.0;
const normalizeFileType = value => {
  const type = String(value || '').trim().toLowerCase().replace(/^\./, '');
  return type === 'pdf' || type === 'epub' ? type : null;
};

const getFileExtension = value => {
  const source = String(value || '').split('?')[0].split('#')[0];
  const match = source.match(/\.([a-z0-9]+)$/i);
  return match ? match[1].toLowerCase() : null;
};

const getFileType = (book, source) => (
  normalizeFileType(book?.fileType) ||
  normalizeFileType(book?.type) ||
  normalizeFileType(book?.mimeType) ||
  normalizeFileType(getFileExtension(source))
);

const getBookSource = book => (
  book?.fileAsset ||
  book?.file ||
  book?.fileUrl ||
  book?.fileURL ||
  book?.fileUri ||
  book?.path ||
  book?.url ||
  null
);

const getAssetUri = asset => {
  if (!asset) return null;
  return typeof asset === 'number' ? Image.resolveAssetSource(asset)?.uri : asset;
};

const loadPdfToLocalFile = async (uriToLoad, bookId, token) => {
  const sanitizeId = String(bookId || 'book').replace(/[^a-z0-9_-]/gi, '-');
  const cachePath = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/pdf-${sanitizeId}.pdf`;

  try {
    const exists = await ReactNativeBlobUtil.fs.exists(cachePath);
    if (exists) {
      const stat = await ReactNativeBlobUtil.fs.stat(cachePath);
      if (stat && stat.size > 0) {
        return cachePath;
      }
    }
  } catch (e) {
    // continue
  }

  if (typeof uriToLoad === 'string' && (uriToLoad.startsWith('file://') || (uriToLoad.startsWith('/') && !uriToLoad.startsWith('//')))) {
    return uriToLoad.replace(/^file:\/\//, '');
  }

  const candidateUrls = [];
  if (typeof uriToLoad === 'string') {
    candidateUrls.push(uriToLoad);
    if (uriToLoad.includes('localhost:8081')) {
      candidateUrls.push(uriToLoad.replace('localhost:8081', '10.0.2.2:8081'));
      candidateUrls.push(uriToLoad.replace('localhost:8081', '10.0.3.2:8081'));
      candidateUrls.push(uriToLoad.replace('localhost:8081', '10.41.50.49:8081'));
      candidateUrls.push(uriToLoad.replace('localhost:8081', '192.168.137.1:8081'));
      candidateUrls.push(uriToLoad.replace('localhost:8081', '192.168.43.1:8081'));
    }
  }

  for (const url of candidateUrls) {
    try {
      const res = await ReactNativeBlobUtil.config({ path: cachePath, fileCache: true }).fetch(
        'GET',
        url,
        token ? { Authorization: `Bearer ${token}` } : {}
      );
      if (res.info().status >= 200 && res.info().status < 300 && (await ReactNativeBlobUtil.fs.exists(res.path()))) {
        return res.path();
      }
    } catch (e) {
      // try next candidate
    }
  }

  if (typeof uriToLoad === 'string') {
    for (const url of candidateUrls) {
      try {
        const response = await fetch(url, token ? { headers: { Authorization: `Bearer ${token}` } } : {});
        if (response.ok) {
          const blob = await response.blob();
          const base64Data = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const resStr = reader.result || '';
              resolve(resStr.includes(',') ? resStr.split(',')[1] : resStr);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          if (base64Data) {
            await ReactNativeBlobUtil.fs.writeFile(cachePath, base64Data, 'base64');
            return cachePath;
          }
        }
      } catch (e) {
        // try next candidate
      }
    }
  }

  throw new Error('Unable to download or cache PDF file.');
};

const getPdfSource = book => {
  const asset = book?.fileAsset;
  if (typeof asset === 'number') return asset;
  const source = getBookSource(book);
  if (typeof source === 'string' && source.includes('localhost:8081/assets/')) {
    return typeof book?.file === 'number' ? book.file : source;
  }
  return source;
};

const getBookId = book => String(book?.id || book?.bookId || book?._id || book?.title || 'book');

const epubReaderHtml = () => `
<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    @font-face {
      font-family: 'Literata';
      src: url('file:///android_asset/fonts/Literata-Regular.ttf') format('truetype');
      font-weight: 400;
    }
    @font-face {
      font-family: 'Literata';
      src: url('file:///android_asset/fonts/Literata-Italic.ttf') format('truetype');
      font-style: italic;
      font-weight: 400;
    }
    @font-face {
      font-family: 'Literata';
      src: url('file:///android_asset/fonts/Literata-Medium.ttf') format('truetype');
      font-weight: 500;
    }
    @font-face {
      font-family: 'Literata';
      src: url('file:///android_asset/fonts/Literata-Bold.ttf') format('truetype');
      font-weight: 700;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      height: 100%; width: 100%; overflow: hidden; background: #F0F2EE;
      display: flex; align-items: center; justify-content: center;
    }
    #viewer {
      width: min(760px, 88vw);
      height: 100%;
      max-height: 100%;
      position: relative;
      background: #ffffff;
      box-shadow: 0 10px 28px rgba(23, 34, 26, 0.08);
      border: 1px solid rgba(23, 34, 26, 0.08);
      overflow: hidden;
    }
    #viewer .epub-container { overflow: hidden !important; }
    #viewer iframe { background: #ffffff; }
    #status {
      position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
      color: #5e6b60; font: 16px/1.4 -apple-system, sans-serif; text-align: center;
      padding: 32px; background: #fbfcfa; z-index: 100;
    }
  </style>
</head>
<body>
  <div id="status">Loading book&hellip;</div>
  <div id="viewer"></div>
  <script>
    var EPUB_BASE64 = '';
    var EPUB_CHUNKS = [];
    var EPUB_CHUNKS_RECEIVED = 0;
    var EPUB_DEPENDENCIES_LOADING = false;
    var rendition = null;
    var epubBook = null;
    var bookReady = false;
    var readerStart = null;

    function send(payload) {
      try { window.ReactNativeWebView.postMessage(JSON.stringify(payload)); } catch(e) {}
    }
    function showStatus(msg) {
      var el = document.getElementById('status');
      if (el) { el.style.display = 'flex'; el.textContent = msg; }
    }
    function hideStatus() {
      var el = document.getElementById('status');
      if (el) el.style.display = 'none';
    }
    function showError(msg) { showStatus(msg); send({ type: 'error', message: msg }); }

    window.readerNext = function() { if (rendition) rendition.next(); };
    window.readerPrev = function() { if (rendition) rendition.prev(); };
    window.readerFontSize = function(size) { if (rendition) rendition.themes.fontSize(size + '%'); };
    window.readerTheme = function(theme) { if (rendition) rendition.themes.select(theme); };
    window.readerDisplay = function(cfi) {
      if (!rendition) return;
      if (cfi && typeof cfi === 'string' && cfi.indexOf('epubcfi(') === 0) {
        var savedSection = epubBook && epubBook.spine.get(cfi);
        if (savedSection && savedSection.index === 0 && readerStart) {
          return rendition.display(readerStart);
        }
        return rendition.display(cfi).catch(function() { return rendition.display(readerStart || undefined); });
      } else {
        return rendition.display(readerStart || undefined);
      }
    };

    function base64ToArrayBuffer(b64) {
      var raw = atob(b64), len = raw.length, buf = new Uint8Array(len);
      for (var i = 0; i < len; i++) buf[i] = raw.charCodeAt(i);
      return buf.buffer;
    }

    function loadScript(url, cb) {
      var s = document.createElement('script');
      s.src = url;
      s.onload = function() { cb(null); };
      s.onerror = function() { cb(new Error('Failed to load epub.js library')); };
      document.head.appendChild(s);
    }

    function initReader() {
      try {
        send({ type: 'render-start', base64Length: EPUB_BASE64.length, jsZipLoaded: Boolean(window.JSZip), epubLoaded: typeof ePub !== 'undefined' });
        if (!EPUB_BASE64) throw new Error('EPUB file data is empty.');
        if (typeof ePub === 'undefined') throw new Error('epub.js library failed to load.');
        var data = base64ToArrayBuffer(EPUB_BASE64);
        EPUB_BASE64 = null; // free memory
        epubBook = ePub(data, { openAs: 'binary' });
        rendition = epubBook.renderTo('viewer', {
          width: '100%',
          height: '100%',
          spread: 'none',
          flow: 'paginated',
          allowScriptedContent: false
        });
        rendition.hooks.content.register(function(contents) {
          var style = contents.document.createElement('style');
          style.textContent = [
            "@font-face{font-family:'Literata';src:url('file:///android_asset/fonts/Literata-Regular.ttf') format('truetype');font-weight:400}",
            "@font-face{font-family:'Literata';src:url('file:///android_asset/fonts/Literata-Italic.ttf') format('truetype');font-style:italic;font-weight:400}",
            "@font-face{font-family:'Literata';src:url('file:///android_asset/fonts/Literata-Medium.ttf') format('truetype');font-weight:500}",
            "@font-face{font-family:'Literata';src:url('file:///android_asset/fonts/Literata-Bold.ttf') format('truetype');font-weight:700}",
          ].join('');
          contents.document.head.appendChild(style);

          var touchStart = null;
          contents.document.addEventListener('touchstart', function(event) {
            if (event.touches && event.touches.length === 1) {
              touchStart = {
                x: event.touches[0].clientX,
                y: event.touches[0].clientY
              };
            } else {
              touchStart = null;
            }
          }, { passive: true });
          contents.document.addEventListener('touchend', function(event) {
            if (!touchStart || !event.changedTouches || event.changedTouches.length !== 1) return;
            var dx = event.changedTouches[0].clientX - touchStart.x;
            var dy = event.changedTouches[0].clientY - touchStart.y;
            touchStart = null;
            if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
            if (dx < 0) window.parent.readerNext();
            else window.parent.readerPrev();
          }, { passive: true });
          contents.document.addEventListener('touchcancel', function() {
            touchStart = null;
          }, { passive: true });
        });

        rendition.themes.register('light', {
          'body': { color: '#17221A !important', background: '#fbfcfa !important', 'font-family': '"Literata", serif !important' },
          'h1,h2,h3,h4,h5,h6': { color: '#17221A !important', 'font-family': '"Literata", serif !important', 'margin': '0 0 0.7em !important' },
          'a': { color: '#54AE44 !important' }
        });
        rendition.themes.register('dark', {
          'body': { color: '#E8F0E7 !important', background: '#17221A !important', 'font-family': '"Literata", serif !important' },
          'h1,h2,h3,h4,h5,h6': { color: '#E8F0E7 !important', 'font-family': '"Literata", serif !important', 'margin': '0 0 0.7em !important' },
          'a': { color: '#7ED364 !important' }
        });
        rendition.themes.select('light');

        rendition.on('relocated', function(location) {
          if (!location || !location.start) return;
          var pct = location.start.cfi
            ? (epubBook.locations.percentageFromCfi(location.start.cfi) || 0)
            : 0;
          var atEnd = Boolean(location.atEnd);
          var displayed = location.start.displayed || {};
          send({
            type: 'location',
            cfi: location.start.cfi || '',
            progress: atEnd ? 1 : Math.min(1, Math.max(0, pct)),
            page: displayed.page || 1,
            pageCount: displayed.total || 1,
            chapter: Number(location.start.index || 0) + 1,
            sectionCount: epubBook.spine.spineItems.length,
            atStart: location.atStart,
            atEnd: atEnd,
          });
        });

        rendition.on('rendered', function() {
          if (!bookReady) {
            bookReady = true;
            hideStatus();
            send({ type: 'rendered' });
          }
        });

        epubBook.ready.then(function() {
          var spineItems = epubBook.spine.spineItems || [];
          var firstItem = spineItems[0];
          var firstHref = firstItem && (firstItem.href || firstItem.url) || '';
          var firstHrefName = firstHref.split('/').pop();
          var firstIsCover = /^cover([._-]|$)/i.test(firstHrefName) || /cover/i.test(String(firstItem && (firstItem.idref || firstItem.id) || ''));
          readerStart = firstIsCover && spineItems[1]
            ? (spineItems[1].href || spineItems[1].url)
            : (firstHref || undefined);
          return epubBook.locations.generate(1000).then(function() {
            send({ type: 'ready' });
          });
        }).catch(function(err) {
          showError(err && err.message ? err.message : 'Unable to render EPUB');
        });
      } catch (error) {
        showError(error && error.message ? error.message : 'Unable to load EPUB file');
      }
    }

    function loadReaderDependencies() {
      if (window.JSZip && typeof ePub !== 'undefined') { initReader(); return; }
      loadScript('reader/jszip.min.js', function(zipError) {
        if (zipError || !window.JSZip) {
          showError('Could not load the bundled JSZip library.');
          return;
        }
        send({ type: 'dependency-ready', dependency: 'JSZip' });
        loadScript('reader/epub.min.js', function(epubError) {
          if (epubError || typeof ePub === 'undefined') {
            showError('Could not load the bundled epub.js library.');
            return;
          }
          send({ type: 'dependency-ready', dependency: 'epub.js' });
          initReader();
        });
      });
    }
    window.readerBeginEpubTransfer = function(totalChunks) {
      EPUB_CHUNKS = new Array(totalChunks);
      EPUB_CHUNKS_RECEIVED = 0;
      EPUB_DEPENDENCIES_LOADING = false;
      send({ type: 'transfer-start', totalChunks: totalChunks });
    };
    window.readerReceiveEpubChunk = function(index, chunk) {
      if (typeof EPUB_CHUNKS[index] !== 'string') EPUB_CHUNKS_RECEIVED += 1;
      EPUB_CHUNKS[index] = chunk;
      if (EPUB_CHUNKS.length && EPUB_CHUNKS_RECEIVED === EPUB_CHUNKS.length && !EPUB_DEPENDENCIES_LOADING) {
        EPUB_DEPENDENCIES_LOADING = true;
        var totalChunks = EPUB_CHUNKS.length;
        var receivedChunks = EPUB_CHUNKS_RECEIVED;
        EPUB_BASE64 = EPUB_CHUNKS.join('');
        EPUB_CHUNKS = [];
        send({ type: 'transfer-complete', receivedChunks: receivedChunks, totalChunks: totalChunks, base64Length: EPUB_BASE64.length });
        loadReaderDependencies();
      }
    };
  </script>
</body>
</html>`;

const ReaderToolbar = ({ title, progress, onBack, children }) => (
  <View style={styles.toolbar}>
    <TouchableOpacity onPress={onBack} style={styles.backButton} activeOpacity={0.75}>
      <Text style={styles.backIcon}>‹</Text>
    </TouchableOpacity>
    <View style={styles.toolbarTitleWrap}>
      <Text variant="bookTitle" style={styles.toolbarTitle} numberOfLines={1}>{title}</Text>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.max(0, Math.min(100, progress))}%` }]} />
      </View>
    </View>
    {children}
  </View>
);

const BookReaderScreen = ({ route, navigation }) => {
  const [signedUrl, setSignedUrl] = useState(route?.params?.signedUrl || null);
  const signedFileType = route?.params?.fileType || null;
  const book = useMemo(() => route?.params?.book || {}, [route?.params?.book]);
  const readingOptions = useMemo(() => (signedUrl ? [] : getReadingOptions(book))
    .map(option => {
      const source = getBookSource(option);
      const resolvedSource = getAssetUri(source);
      return {
        ...option,
        file: option.file || option.fileAsset || source,
        fileType: getFileType(option, resolvedSource || source),
      };
    })
    .filter(option => option.file && option.fileType), [book, signedUrl]);
  const [selectedOption, setSelectedOption] = useState(readingOptions.length === 1 ? readingOptions[0] : null);
  const activeBook = selectedOption || book;
  const webViewRef = useRef(null);
  const initialFileSource = useMemo(() => signedUrl || getBookSource(activeBook), [activeBook, signedUrl]);
  const initialFileUrl = useMemo(() => getAssetUri(initialFileSource), [initialFileSource]);
  const [fileUrl, setFileUrl] = useState(initialFileUrl);
  const [fileType, setFileType] = useState(signedFileType || getFileType(activeBook, initialFileUrl));
  const epubBase64Ref = useRef('');
  const [epubTransferKey, setEpubTransferKey] = useState(0);
  const [epubWebViewLoaded, setEpubWebViewLoaded] = useState(false);
  const [pdfScale, setPdfScale] = useState(DEFAULT_PDF_SCALE);
  const [authToken, setAuthToken] = useState('');
  const [localPdfPath, setLocalPdfPath] = useState(null);
  const [progress, setProgress] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [epubPageInfo, setEpubPageInfo] = useState({ page: 1, pageCount: 0, section: 1, sectionCount: 0, atStart: true, atEnd: false });
  const [retryKey, setRetryKey] = useState(0);
  const [epubReady, setEpubReady] = useState(false);
  const [fontSize, setFontSize] = useState(100);
  const [theme, setTheme] = useState('light');
  const [status, setStatus] = useState(readingOptions.length > 1 ? 'select' : 'loading');
  const [error, setError] = useState('');

  const pdfRef = useRef(null);
  const pdfSource = useMemo(() => signedUrl ? { uri: signedUrl } : getPdfSource(activeBook), [activeBook, signedUrl]);
  const initialPdfPageRef = useRef(1);
  const currentPageRef = useRef(1);
  const progressTimerRef = useRef(null);
  const pendingProgressRef = useRef(null);
  const savedProgressRef = useRef(null);
  const progressKey = getBookId(book);

  useEffect(() => {
    let cancelled = false;
    const loadBook = async () => {
      if (readingOptions.length > 1 && !selectedOption) {
        if (!cancelled) {
          setStatus('select');
          setError('');
        }
        return;
      }

      try {
        const token = await AsyncStorage.getItem('@bookbazar/auth-token');
        const saved = await getReadingProgressForBook({ ...book, id: progressKey }, token) || {};
        savedProgressRef.current = saved;
        if (!cancelled) {
          const initialPage = Number(saved.page) || 1;
          initialPdfPageRef.current = initialPage;
          setProgress(Number(saved.progress) || 0);
          setCurrentPage(initialPage);
          currentPageRef.current = initialPage;
          setPdfScale(DEFAULT_PDF_SCALE);
        }

        let resolvedUrl = initialFileUrl || getBookSource(activeBook);
        let resolvedType = signedFileType || getFileType(activeBook, resolvedUrl);
        if (!cancelled) setAuthToken(token || '');

        const isRemoteUrl = typeof resolvedUrl === 'string' && (resolvedUrl.startsWith('http://') || resolvedUrl.startsWith('https://'));
        if (isRemoteUrl && !signedUrl) {
          try {
            const remoteCheck = await fetch(resolvedUrl, { method: 'HEAD' });
            if (!remoteCheck.ok) {
              resolvedUrl = null;
              resolvedType = null;
            }
          } catch (_) {
            resolvedUrl = null;
            resolvedType = null;
          }
        }

        if (!resolvedUrl) {
          const response = await getBookReadUrl(getBookId(book), token || '');
          resolvedUrl = response?.url;
          resolvedType = getFileType(
            { ...book, fileType: response?.fileType },
            resolvedUrl,
          );
          if (!resolvedUrl) {
            throw new Error('The server did not return a reading file for this book.');
          }
        }

        if (!resolvedUrl || !resolvedType) {
          console.error('[BookReader] Book resolution failed', {
            bookId: getBookId(activeBook),
            title: activeBook?.title || null,
            fileType: resolvedType,
            fileSource: signedUrl ? '[temporary signed URL]' : (resolvedUrl || initialFileSource || null),
          });
          throw new Error('This book does not have a PDF or EPUB file available.');
        }
        if (!['pdf', 'epub'].includes(resolvedType)) {
          throw new Error('Only PDF and EPUB books are supported.');
        }
        if (cancelled) return;

        setFileUrl(resolvedUrl);
        setFileType(resolvedType);
        if (resolvedType === 'pdf' && !signedUrl) {
          let uriToLoad = initialFileUrl;
          const source = getBookSource(activeBook);
          if (typeof source === 'number') {
            uriToLoad = Image.resolveAssetSource(source)?.uri || resolvedUrl;
          } else if (!uriToLoad) {
            uriToLoad = resolvedUrl;
          }

          try {
            const cachedPath = await loadPdfToLocalFile(uriToLoad, getBookId(activeBook), token);
            if (!cancelled) setLocalPdfPath(cachedPath);
          } catch (pdfError) {
            console.warn('[BookReader] Local PDF cache attempt failed:', pdfError);
          }
        }

        if (resolvedType === 'epub') {
          let uriToLoad = initialFileUrl;
          const source = getBookSource(activeBook);
          if (typeof source === 'number') {
            uriToLoad = Image.resolveAssetSource(source)?.uri || resolvedUrl;
          } else {
            uriToLoad = resolvedUrl;
          }

          let base64Data = null;
          let epubDownloadError = null;
          try {
            if (typeof uriToLoad === 'string' && (uriToLoad.startsWith('http://') || uriToLoad.startsWith('https://'))) {
              const res = await ReactNativeBlobUtil.fetch('GET', uriToLoad, signedUrl ? {} : (token ? { Authorization: `Bearer ${token}` } : {}));
              const statusCode = res.info().status;
              if (statusCode < 200 || statusCode >= 300) {
                throw new Error(`EPUB download failed with HTTP ${statusCode}.`);
              }
              base64Data = res.base64();
            }
          } catch (e) {
            epubDownloadError = e;
            console.warn('[BookReader] BlobUtil fetch failed for EPUB:', e);
          }

          if (!base64Data && typeof uriToLoad === 'string') {
            try {
              const res = await fetch(uriToLoad, signedUrl ? {} : (token ? { headers: { Authorization: `Bearer ${token}` } } : {}));
              if (!res.ok) {
                throw new Error(`EPUB download failed with HTTP ${res.status}.`);
              }
              const blob = await res.blob();
              base64Data = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                  const resStr = reader.result || '';
                  resolve(resStr.includes(',') ? resStr.split(',')[1] : resStr);
                };
                reader.onerror = reject;
                reader.readAsDataURL(blob);
              });
            } catch (fetchErr) {
              epubDownloadError = fetchErr;
              console.warn('[BookReader] RN fetch failed for EPUB:', fetchErr);
            }
          }

          if (!base64Data) {
            throw epubDownloadError || new Error('Unable to read EPUB file data.');
          }
          if (!base64Data.startsWith('UEsDB')) {
            throw new Error('The downloaded file is not a valid EPUB archive.');
          }
          if (!cancelled) {
            epubBase64Ref.current = base64Data;
            setEpubTransferKey(key => key + 1);
            console.info('[BookReader] EPUB downloaded for WebView transfer', {
              base64Length: base64Data.length,
              approximateBytes: Math.floor(base64Data.length * 3 / 4),
            });
          }
        }

        if (!cancelled) setStatus('ready');
      } catch (loadError) {
        console.error('[BookReader] Unable to load book', {
          bookId: getBookId(activeBook),
          title: activeBook?.title || null,
          fileType: getFileType(activeBook, initialFileUrl),
          fileSource: signedUrl ? '[temporary signed URL]' : (initialFileUrl || initialFileSource || null),
          error: loadError?.message || String(loadError),
          stack: loadError?.stack || null,
        });
        if (!cancelled) {
          setError(loadError.message || 'Unable to open this book.');
          setStatus('error');
        }
      }
    };
    loadBook();
    return () => { cancelled = true; };
  }, [activeBook, book, initialFileSource, initialFileUrl, progressKey, readingOptions, retryKey, selectedOption, signedFileType, signedUrl]);

  const epubSource = useMemo(
    () => ({ html: epubReaderHtml(), baseUrl: 'file:///android_asset/' }),
    []
  );

  useEffect(() => {
    const epubBase64 = epubBase64Ref.current;
    if (!epubWebViewLoaded || !epubTransferKey || !epubBase64) return undefined;

    const chunkSize = 256 * 1024;
    const chunkCount = Math.ceil(epubBase64.length / chunkSize);
    let chunkIndex = 0;
    let cancelled = false;

    webViewRef.current?.injectJavaScript(`window.readerBeginEpubTransfer(${chunkCount}); true;`);

    const sendNextChunk = () => {
      if (cancelled) return;
      const chunk = epubBase64.slice(chunkIndex * chunkSize, (chunkIndex + 1) * chunkSize);
      webViewRef.current?.injectJavaScript(
        `window.readerReceiveEpubChunk(${chunkIndex}, ${JSON.stringify(chunk)}); true;`
      );
      chunkIndex += 1;
      if (chunkIndex < chunkCount) setTimeout(sendNextChunk, 0);
    };

    sendNextChunk();
    return () => { cancelled = true; };
  }, [epubTransferKey, epubWebViewLoaded]);

  const flushPendingProgress = useCallback(() => {
    if (progressTimerRef.current) clearTimeout(progressTimerRef.current);
    progressTimerRef.current = null;
    const pendingProgress = pendingProgressRef.current;
    pendingProgressRef.current = null;
    if (!pendingProgress) return;
    saveReadingProgress(
      pendingProgress.book,
      pendingProgress.position,
      pendingProgress.token
    ).catch(saveError => {
      console.warn('[BookReader] Failed to flush reading progress.', saveError);
    });
  }, []);

  const scheduleProgressSave = (value, position) => {
    setProgress(value);
    if (progressTimerRef.current) clearTimeout(progressTimerRef.current);
    pendingProgressRef.current = {
      book,
      token: authToken,
      position: {
        ...position,
        progress: value,
        completed: Boolean(position.completed),
        positionUpdatedAt: new Date().toISOString(),
      },
    };
    progressTimerRef.current = setTimeout(() => {
      const pendingProgress = pendingProgressRef.current;
      pendingProgressRef.current = null;
      progressTimerRef.current = null;
      if (!pendingProgress) return;
      saveReadingProgress(
        pendingProgress.book,
        pendingProgress.position,
        pendingProgress.token
      ).catch(saveError => {
        console.warn('[BookReader] Save progress error:', saveError);
      });
    }, 400);
  };

  useFocusEffect(useCallback(() => (
    () => flushPendingProgress()
  ), [flushPendingProgress]));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        getAllReadingProgress(authToken).catch(syncError => {
          console.warn('[BookReader] Unable to synchronize saved progress.', syncError);
        });
      } else {
        flushPendingProgress();
      }
    });
    return () => subscription.remove();
  }, [authToken, flushPendingProgress]);

  useEffect(() => () => flushPendingProgress(), [flushPendingProgress, progressKey]);

  const onEpubMessage = async event => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      if (message.type !== 'location') console.info('[BookReader] EPUB WebView stage', message);
      if (message.type === 'ready') {
        const saved = savedProgressRef.current || {};
        if (saved.cfi && String(saved.cfi).startsWith('epubcfi(')) {
          webViewRef.current?.injectJavaScript(`window.readerDisplay(${JSON.stringify(saved.cfi)}); true;`);
        } else {
          webViewRef.current?.injectJavaScript('window.readerDisplay(); true;');
        }
      }
      if (message.type === 'rendered') setEpubReady(true);
      if (message.type === 'location') {
        const progressVal = message.atEnd ? 100 : (message.progress || 0) * 100;
        setEpubPageInfo({
          page: message.page || 1,
          pageCount: message.pageCount || 1,
          section: message.chapter || 1,
          sectionCount: message.sectionCount || 1,
          atStart: Boolean(message.atStart),
          atEnd: Boolean(message.atEnd),
        });
        scheduleProgressSave(progressVal, {
          cfi: message.cfi,
          chapter: message.chapter || 1,
          sectionCount: message.sectionCount || 1,
          completed: Boolean(message.atEnd),
        });
      }
      if (message.type === 'error') {
        setError(message.message || 'Unable to render EPUB.');
        setStatus('error');
      }
    } catch (messageError) {
      console.warn('[BookReader] EPUB message error:', messageError);
    }
  };

  const inject = script => webViewRef.current?.injectJavaScript(`${script}; true;`);

  if (status === 'select') {
    return (
      <ReaderState title={book.title} message="Choose a reading format" onBack={() => navigation.goBack()}>
        <View style={styles.formatOptions}>
          {readingOptions.map(option => (
            <TouchableOpacity
              key={option.fileType}
              style={styles.formatButton}
              onPress={() => {
                setSelectedOption(option);
                setStatus('loading');
              }}>
              <Text style={styles.formatButtonText}>{option.label || option.fileType.toUpperCase()}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ReaderState>
    );
  }
  if (status === 'loading') {
    return <ReaderState title={book.title} message="Preparing your book..." onBack={() => navigation.goBack()} />;
  }
  if (status === 'error') {
    return (
      <ReaderState
        title={book.title}
        message="Unable to open this book"
        onBack={() => navigation.goBack()}
        onRetry={async () => {
          setError('');
          if (signedUrl) {
            try {
              const token = await AsyncStorage.getItem('@bookbazar/auth-token');
              if (!token) {
                throw new Error('Your session has expired. Please sign in and try again.');
              }
              const refreshed = await getBookReadUrl(getBookId(book), token);
              setLocalPdfPath(null);
              setSignedUrl(refreshed.url);
              if (refreshed.fileType) setFileType(refreshed.fileType);
              setStatus('loading');
              setRetryKey(value => value + 1);
            } catch (refreshError) {
              setError(refreshError?.message || 'Unable to refresh the reading link.');
              setStatus('error');
            }
            return;
          }

          if (readingOptions.length > 1 && !selectedOption) {
            setStatus('select');
          } else {
            setStatus('loading');
          }
          setRetryKey(value => value + 1);
        }}
        error
      >
        <Text style={styles.errorDetails}>{error}</Text>
      </ReaderState>
    );
  }

  return (
    <SafeAreaView style={[styles.container, fileType === 'epub' && theme === 'dark' && styles.darkContainer]}>
      <StatusBar barStyle={fileType === 'epub' && theme === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={theme === 'dark' ? DARK_READER : '#FFFFFF'} />
      {fileType === 'pdf' ? (
        <>
          <ReaderToolbar title={book.title || 'Book'} progress={progress} onBack={() => navigation.goBack()}>
            <TouchableOpacity
              style={styles.toolbarAction}
              onPress={() => setPdfScale(s => Math.max(0.8, Number((s - 0.2).toFixed(1))))}>
              <Text style={styles.toolbarActionText}>-</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.toolbarAction}
              onPress={() => setPdfScale(s => Math.min(3.0, Number((s + 0.2).toFixed(1))))}>
              <Text style={styles.toolbarActionText}>+</Text>
            </TouchableOpacity>
          </ReaderToolbar>
          <View style={styles.pdfStage}>
            <View style={styles.pdfFrame}>
              <Pdf
                key={`pdf-${getBookId(activeBook)}-${localPdfPath ? 'local' : 'remote'}`}
                ref={pdfRef}
                source={
                  localPdfPath
                    ? { uri: `file://${localPdfPath}` }
                    : pdfSource
                      ? pdfSource
                      : { uri: fileUrl }
                }
                style={styles.pdfReader}
                fitPolicy={0}
                scale={pdfScale !== 1.0 ? pdfScale : undefined}
                minScale={0.5}
                maxScale={4.0}
                spacing={0}
                trustAllCerts={false}
                enablePaging
                enableAntialiasing
                enableAnnotationRendering={false}
                horizontal
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}
                page={initialPdfPageRef.current}
                onLoadComplete={loadedPageCount => {
                  setPageCount(loadedPageCount);
                  if (loadedPageCount > 0) {
                    const page = Math.min(initialPdfPageRef.current, loadedPageCount);
                    initialPdfPageRef.current = page;
                    currentPageRef.current = page;
                    setCurrentPage(page);
                    const saved = savedProgressRef.current || {};
                    const pageProgress = loadedPageCount > 1
                      ? ((page - 1) / (loadedPageCount - 1)) * 100
                      : 0;
                    const progressValue = saved.completed
                      ? 100
                      : Math.min(99.9, pageProgress);
                    scheduleProgressSave(progressValue, {
                      page,
                      totalPages: loadedPageCount,
                      completed: Boolean(saved.completed && page === loadedPageCount),
                    });
                  }
                }}
                onPageChanged={(page, loadedPageCount) => {
                  if (page && page !== currentPageRef.current) {
                    const previousPage = currentPageRef.current;
                    currentPageRef.current = page;
                    setCurrentPage(page);
                    const totalPages = Number(loadedPageCount || pageCount || 0);
                    setPageCount(totalPages);
                    const progressValue = totalPages > 1
                      ? ((page - 1) / (totalPages - 1)) * 100
                      : 0;
                    scheduleProgressSave(progressValue, {
                      page,
                      totalPages: totalPages || undefined,
                      completed: totalPages > 1 && page === totalPages && page > previousPage,
                    });
                  }
                }}
                renderActivity={() => <ActivityIndicator size="large" color={PRIMARY_GREEN} />}
                onError={(err) => {
                  console.error('[BookReader] Unable to render PDF', {
                    bookId: getBookId(activeBook),
                    source: signedUrl ? '[temporary signed URL]' : fileUrl,
                    error: err,
                  });
                  setError('Unable to render this PDF.');
                  setStatus('error');
                }}
              />
            </View>
          </View>
          <View style={styles.chapterControls}>
            <TouchableOpacity
              style={[styles.chapterButton, currentPage <= 1 && styles.buttonDisabled]}
              onPress={() => {
                const prevPage = Math.max(1, currentPage - 1);
                pdfRef.current?.setPage?.(prevPage);
              }}
              disabled={currentPage <= 1}>
              <Text style={styles.chapterButtonText}>Previous</Text>
            </TouchableOpacity>
            <Text style={styles.progressLabel}>
              {pageCount ? `Page ${currentPage} of ${pageCount}` : `${Math.round(progress)}% complete`}
            </Text>
            <TouchableOpacity
              style={[styles.chapterButton, currentPage >= pageCount && styles.buttonDisabled]}
              onPress={() => {
                const nextPage = Math.min(pageCount || currentPage + 1, currentPage + 1);
                pdfRef.current?.setPage?.(nextPage);
              }}
              disabled={currentPage >= pageCount && pageCount > 0}>
              <Text style={styles.chapterButtonText}>Next</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <>
          <ReaderToolbar title={book.title || 'Book'} progress={progress} onBack={() => navigation.goBack()}>
            <TouchableOpacity style={styles.toolbarAction} onPress={() => { const nextSize = fontSize === 100 ? 115 : 100; setFontSize(nextSize); inject(`window.readerFontSize(${nextSize})`); }} disabled={!epubReady}>
              <Text style={styles.toolbarActionText}>A</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolbarAction} onPress={() => { const nextTheme = theme === 'light' ? 'dark' : 'light'; setTheme(nextTheme); inject(`window.readerTheme(${JSON.stringify(nextTheme)})`); }} disabled={!epubReady}>
              <Text style={styles.toolbarActionText}>{theme === 'light' ? '☾' : '☀'}</Text>
            </TouchableOpacity>
          </ReaderToolbar>
          <WebView
            ref={webViewRef}
            source={epubSource}
            onLoadStart={() => setEpubWebViewLoaded(false)}
            onLoadEnd={() => {
              console.info('[BookReader] EPUB WebView HTML loaded');
              setEpubWebViewLoaded(true);
            }}
            originWhitelist={['*']}
            allowFileAccess
            allowUniversalAccessFromFileURLs
            mixedContentMode="always"
            javaScriptEnabled
            domStorageEnabled
            onMessage={onEpubMessage}
            onError={() => {
              console.error('[BookReader] Unable to load EPUB', {
                bookId: getBookId(activeBook),
                source: signedUrl ? '[temporary signed URL]' : fileUrl,
              });
              setError('Unable to load this EPUB.');
              setStatus('error');
            }}
            style={styles.reader}
          />
          <View style={styles.chapterControls}>
            <TouchableOpacity style={[styles.chapterButton, (epubPageInfo.atStart || !epubReady) && styles.buttonDisabled]} onPress={() => inject('window.readerPrev()')} disabled={epubPageInfo.atStart || !epubReady}>
              <Text style={styles.chapterButtonText}>Previous</Text>
            </TouchableOpacity>
            <View style={styles.epubPageIndicator}>
              <Text style={styles.progressLabel}>Page {epubPageInfo.page} of {epubPageInfo.pageCount || '...'}</Text>
              <Text style={styles.epubSectionLabel}>Section {epubPageInfo.section} of {epubPageInfo.sectionCount || '...'}</Text>
            </View>
            <TouchableOpacity style={[styles.chapterButton, (epubPageInfo.atEnd || !epubReady) && styles.buttonDisabled]} onPress={() => inject('window.readerNext()')} disabled={epubPageInfo.atEnd || !epubReady}>
              <Text style={styles.chapterButtonText}>Next</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  );
};

const ReaderState = ({ title, message, onBack, onRetry, error, children }) => (
  <SafeAreaView style={styles.container}>
    <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
    <ReaderToolbar title={title || 'Book'} progress={0} onBack={onBack} />
    <View style={styles.stateContainer}>
      {!error && !children && <ActivityIndicator size="large" color={PRIMARY_GREEN} />}
      <Text style={styles.stateMessage}>{message}</Text>
      {children}
      {error && <Text style={styles.stateHint}>Check the book file and try again.</Text>}
      {error && (
        <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      )}
    </View>
  </SafeAreaView>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  darkContainer: { backgroundColor: DARK_READER },
  toolbar: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, backgroundColor: '#FFFFFF', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#D8DFD6', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 2 },
  backButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  backIcon: { color: '#17221A', fontSize: 36, lineHeight: 36, fontWeight: '300' },
  toolbarTitleWrap: { flex: 1, marginHorizontal: 8 },
  toolbarTitle: { color: '#17221A', fontSize: 14, fontWeight: '700', marginBottom: 6 },
  progressTrack: { height: 3, borderRadius: 1.5, backgroundColor: '#E3EAE0', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: PRIMARY_GREEN, borderRadius: 1.5 },
  toolbarAction: { width: 36, height: 38, alignItems: 'center', justifyContent: 'center' },
  toolbarActionText: { color: PRIMARY_GREEN, fontSize: 20, fontWeight: '700' },
  reader: { flex: 1, width: '100%', height: '100%', backgroundColor: '#FBFCFA' },
  pdfStage: { flex: 1, backgroundColor: '#F0F2EE', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pdfFrame: { flex: 1, width: '88%', maxWidth: 760 },
  pdfReader: { flex: 1, width: '100%', height: '100%', backgroundColor: '#F0F2EE' },
  progressLabel: { textAlign: 'center', color: '#617064', fontSize: 12, fontWeight: '500' },
  chapterControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#FFFFFF', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#D8DFD6', elevation: 2 },
  chapterButton: { minWidth: 80, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: PRIMARY_GREEN },
  epubPageIndicator: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  epubSectionLabel: { marginTop: 2, textAlign: 'center', color: '#879187', fontSize: 10, fontWeight: '500' },
  buttonDisabled: { opacity: 0.35 },
  chapterButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },
  stateContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  stateMessage: { marginTop: 16, color: '#17221A', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  stateHint: { marginTop: 8, color: '#617064', fontSize: 13, textAlign: 'center' },
  errorDetails: { marginTop: 10, color: '#8A3D3D', fontSize: 12, textAlign: 'center' },
  retryButton: { marginTop: 22, paddingHorizontal: 28, paddingVertical: 12, borderRadius: 20, backgroundColor: PRIMARY_GREEN },
  retryButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  formatOptions: { width: '100%', marginTop: 24, gap: 12 },
  formatButton: { alignItems: 'center', paddingVertical: 14, borderRadius: 12, backgroundColor: PRIMARY_GREEN },
  formatButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});

export default BookReaderScreen;
