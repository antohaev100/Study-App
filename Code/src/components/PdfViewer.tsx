import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  ExternalLink,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Monitor,
} from 'lucide-react';

// Configure PDF.js worker via jsDelivr CDN (compatible with vite-plugin-singlefile)
if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
}

// Small LRU cache of loaded PDF documents so flipping slides is instant
const MAX_CACHED_DOCS = 5;
const docCache = new Map<string, Promise<pdfjsLib.PDFDocumentProxy>>();

function getPdfDocument(baseUrl: string): Promise<pdfjsLib.PDFDocumentProxy> {
  const existing = docCache.get(baseUrl);
  if (existing) {
    // Refresh LRU order
    docCache.delete(baseUrl);
    docCache.set(baseUrl, existing);
    return existing;
  }

  const loadingTask = pdfjsLib.getDocument({
    url: baseUrl,
    cMapUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/standard_fonts/`,
  });

  const promise = loadingTask.promise.catch((err) => {
    docCache.delete(baseUrl);
    throw err;
  });

  docCache.set(baseUrl, promise);

  if (docCache.size > MAX_CACHED_DOCS) {
    const oldestKey = docCache.keys().next().value;
    if (oldestKey && oldestKey !== baseUrl) {
      const oldestPromise = docCache.get(oldestKey);
      docCache.delete(oldestKey);
      oldestPromise?.then((doc) => doc.cleanup()).catch(() => {});
    }
  }

  return promise;
}

interface PdfViewerProps {
  /** Full PDF URL (may include #page=N fragment for external link / iframe fallback) */
  url: string;
  /** 1-indexed page number to render */
  page: number;
  /** Accessible title */
  title?: string;
  /** Optional callbacks for touch swipe / prev-next buttons */
  onPrevPage?: () => void;
  onNextPage?: () => void;
  canPrev?: boolean;
  canNext?: boolean;
  /** Called once the PDF document loads and total page count is known */
  onNumPages?: (numPages: number) => void;
}

export const PdfViewer: React.FC<PdfViewerProps> = ({
  url,
  page,
  title = 'PDF Document',
  onPrevPage,
  onNextPage,
  canPrev = false,
  canNext = false,
  onNumPages,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [loadingDoc, setLoadingDoc] = useState<boolean>(true);
  const [renderingPage, setRenderingPage] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomMode, setZoomMode] = useState<'fit' | 'manual'>('fit');
  const [zoomScale, setZoomScale] = useState<number>(1);
  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
  const [useNativeIframe, setUseNativeIframe] = useState<boolean>(isFileProtocol);

  // Strip #page=... hash so PDF.js fetches the PDF cleanly
  const baseUrl = url.split('#')[0];

  // Observe container dimensions for responsive fit-to-container scaling
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      setContainerSize({
        width: el.clientWidth,
        height: el.clientHeight,
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [useNativeIframe]);

  // Load PDF document when baseUrl changes
  useEffect(() => {
    if (useNativeIframe) return;
    let cancelled = false;

    setLoadingDoc(true);
    setError(null);

    getPdfDocument(baseUrl)
      .then((doc) => {
        if (cancelled) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        onNumPages?.(doc.numPages);
        setLoadingDoc(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('[PdfViewer] Failed to load PDF:', err);
        setError(err?.message || 'Unable to load PDF in canvas viewer.');
        setLoadingDoc(false);
      });

    return () => {
      cancelled = true;
    };
  }, [baseUrl, useNativeIframe, onNumPages]);

  // Render active page onto canvas
  useEffect(() => {
    if (useNativeIframe || !pdfDoc || !canvasRef.current || containerSize.width === 0) return;

    let cancelled = false;
    const clampedPage = Math.max(1, Math.min(page, pdfDoc.numPages));

    // Cancel any in-flight render task
    if (renderTaskRef.current) {
      try {
        renderTaskRef.current.cancel();
      } catch {
        // ignore cancel errors
      }
      renderTaskRef.current = null;
    }

    setRenderingPage(true);

    pdfDoc
      .getPage(clampedPage)
      .then((pdfPage) => {
        if (cancelled || !canvasRef.current) return;

        const baseViewport = pdfPage.getViewport({ scale: 1 });
        const paddingX = containerSize.width < 640 ? 12 : 24;
        const paddingY = containerSize.width < 640 ? 12 : 24;
        const availW = Math.max(100, containerSize.width - paddingX);
        const availH = Math.max(100, containerSize.height - paddingY);

        let scale: number;
        if (zoomMode === 'fit') {
          // On landscape/slides, fit cleanly inside both width and height if possible,
          // while never shrinking portrait documents unreadably small on mobile.
          const widthScale = availW / baseViewport.width;
          const heightScale = availH / baseViewport.height;
          const isLandscapePage = baseViewport.width > baseViewport.height;
          scale = isLandscapePage ? Math.min(widthScale, heightScale) : widthScale;
          scale = Math.max(0.25, Math.min(scale, 3));
        } else {
          const widthScale = availW / baseViewport.width;
          scale = Math.max(0.25, Math.min(widthScale * zoomScale, 4));
        }

        const cssViewport = pdfPage.getViewport({ scale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const renderViewport = pdfPage.getViewport({ scale: scale * dpr });

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(renderViewport.width);
        canvas.height = Math.floor(renderViewport.height);
        canvas.style.width = `${Math.floor(cssViewport.width)}px`;
        canvas.style.height = `${Math.floor(cssViewport.height)}px`;

        const renderTask = pdfPage.render({
          canvasContext: ctx,
          viewport: renderViewport,
          canvas,
        });
        renderTaskRef.current = renderTask;

        return renderTask.promise.then(() => {
          if (!cancelled) {
            setRenderingPage(false);
          }
        });
      })
      .catch((err) => {
        if (cancelled || err?.name === 'RenderingCancelledException') return;
        console.error('[PdfViewer] Render error:', err);
        setRenderingPage(false);
      });

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
        renderTaskRef.current = null;
      }
    };
  }, [pdfDoc, page, containerSize.width, containerSize.height, zoomMode, zoomScale, useNativeIframe]);

  const handleZoomIn = useCallback(() => {
    setZoomMode('manual');
    setZoomScale((prev) => Math.min(3, Number((prev + 0.25).toFixed(2))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoomMode('manual');
    setZoomScale((prev) => Math.max(0.5, Number((prev - 0.25).toFixed(2))));
  }, []);

  const handleResetFit = useCallback(() => {
    setZoomMode('fit');
    setZoomScale(1);
  }, []);

  // Touch swipe left/right to navigate slides when in fit mode
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1 || zoomMode !== 'fit') {
      touchStartRef.current = null;
      return;
    }
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    // Require clear horizontal swipe (> 55px and more horizontal than vertical)
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && canNext && onNextPage) {
        onNextPage();
      } else if (dx > 0 && canPrev && onPrevPage) {
        onPrevPage();
      }
    }
  };

  // Optional native iframe mode (automatic on file:// protocol, or desktop toggle)
  if (useNativeIframe) {
    return (
      <div className="w-full h-full relative bg-slate-200">
        <iframe
          key={`${baseUrl}-${page}`}
          src={url}
          title={title}
          className="w-full h-full border-0 bg-white"
        />
        {!isFileProtocol && (
          <button
            type="button"
            onClick={() => setUseNativeIframe(false)}
            className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900/85 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold shadow-md backdrop-blur-xs cursor-pointer"
            title="Switch back to built-in Canvas PDF viewer"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Canvas View</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="w-full h-full relative bg-slate-200/90 overflow-auto flex flex-col"
    >
      {/* Loading state */}
      {loadingDoc && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-slate-200/80 text-slate-700">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          <span className="text-xs font-semibold">Loading PDF…</span>
        </div>
      )}

      {/* Error / fallback state */}
      {error && !loadingDoc && (
        <div className="m-auto p-6 max-w-sm text-center bg-white rounded-xl border border-slate-200 shadow-sm space-y-3">
          <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
          <div className="text-sm font-bold text-slate-800">Could not render PDF inline</div>
          <p className="text-xs text-slate-500 break-words">{error}</p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open PDF</span>
            </a>
            <button
              type="button"
              onClick={() => setUseNativeIframe(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 transition cursor-pointer"
            >
              <span>Try Native Frame</span>
            </button>
          </div>
        </div>
      )}

      {/* Canvas wrapper */}
      {!error && (
        <div className="flex-1 flex items-center justify-center p-1.5 sm:p-3 min-h-full min-w-full">
          <div className="relative shadow-md bg-white rounded-xs overflow-hidden">
            <canvas ref={canvasRef} className="block" aria-label={title} />
            {renderingPage && !loadingDoc && (
              <div className="absolute top-2 right-2 bg-slate-900/70 text-white px-2 py-1 rounded-md text-[0.68rem] font-medium flex items-center gap-1 backdrop-blur-xs">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Rendering</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subtle floating bottom controls */}
      {!error && (
        <div className="sticky bottom-2.5 left-0 right-0 pointer-events-none flex items-center justify-center px-2 z-10 pb-0.5">
          <div className="pointer-events-auto inline-flex items-center gap-1 bg-slate-900/85 text-slate-100 px-2 py-1 rounded-full shadow-lg backdrop-blur-xs text-xs border border-slate-700/80">
            {onPrevPage && (
              <button
                type="button"
                onClick={onPrevPage}
                disabled={!canPrev}
                className="p-1 hover:bg-slate-700 disabled:opacity-30 rounded-full transition cursor-pointer"
                title="Previous Page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            )}

            {numPages > 0 && (
              <span className="px-1.5 font-mono text-[0.7rem] text-slate-300 select-none">
                {Math.max(1, Math.min(page, numPages))}/{numPages}
              </span>
            )}

            {onNextPage && (
              <button
                type="button"
                onClick={onNextPage}
                disabled={!canNext}
                className="p-1 hover:bg-slate-700 disabled:opacity-30 rounded-full transition cursor-pointer"
                title="Next Page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}

            <div className="w-px h-3.5 bg-slate-700 mx-0.5" />

            <button
              type="button"
              onClick={handleZoomOut}
              className="p-1 hover:bg-slate-700 rounded-full transition cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleResetFit}
              className="px-1.5 py-0.5 hover:bg-slate-700 rounded text-[0.7rem] font-semibold transition cursor-pointer"
              title="Fit to screen"
            >
              {zoomMode === 'fit' ? 'Fit' : `${Math.round(zoomScale * 100)}%`}
            </button>

            <button
              type="button"
              onClick={handleZoomIn}
              className="p-1 hover:bg-slate-700 rounded-full transition cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            <div className="hidden sm:block w-px h-3.5 bg-slate-700 mx-0.5" />

            <button
              type="button"
              onClick={() => setUseNativeIframe(true)}
              className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 hover:bg-slate-700 rounded text-[0.68rem] text-slate-300 hover:text-white transition cursor-pointer"
              title="Switch to native browser PDF reader"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Native</span>
            </button>

            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1 hover:bg-slate-700 rounded-full transition text-slate-300 hover:text-white"
              title="Open PDF in new tab"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
