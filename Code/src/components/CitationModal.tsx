import React, { useState, useEffect, useMemo } from 'react';
import { Citation } from '../types';
import { X, ExternalLink, ChevronLeft, ChevronRight, FileText, BookOpen, Terminal } from 'lucide-react';
import { resolveSourceUrl, cleanDocumentName } from '../utils/sourceUrls';
import { resolveCitation } from '../utils/citationResolver';
import { RichContent } from './RichContent';
import { PdfViewer } from './PdfViewer';

interface CitationModalProps {
  citation: Citation | null;
  isOpen: boolean;
  onClose: () => void;
}

export const CitationModal: React.FC<CitationModalProps> = ({ citation, isOpen, onClose }) => {
  const resolved = useMemo(() => (citation ? resolveCitation(citation) : null), [citation]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [numPages, setNumPages] = useState<number>(0);

  useEffect(() => {
    if (resolved) {
      setCurrentPage(resolved.page);
      setNumPages(0);
    }
  }, [resolved]);

  if (!isOpen || !resolved) return null;

  const pdfUrl = resolveSourceUrl(resolved.document, currentPage, resolved.type, resolved.slide);
  const fullWindowUrl = resolveSourceUrl(resolved.document, currentPage, resolved.type, resolved.slide);

  const isLecture = resolved.type === 'lecture';
  const isLab = resolved.type === 'lab';
  const docDisplayName = resolved.title || cleanDocumentName(resolved.document);

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => (numPages > 0 ? Math.min(numPages, prev + 1) : prev + 1));
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white sm:rounded-xl shadow-2xl flex flex-col w-full max-w-5xl h-full sm:h-[92vh] sm:border border-slate-200 overflow-hidden">
        {/* Modal Top Bar */}
        <div className="px-3 sm:px-4 py-2 sm:py-3 bg-slate-800 text-white flex items-center justify-between gap-2 sm:gap-3 shadow-sm shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {isLecture ? (
              <FileText className="w-5 h-5 text-blue-400 shrink-0" />
            ) : isLab ? (
              <Terminal className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm text-slate-100 truncate">
                  <RichContent content={resolved.title || docDisplayName} className="text-sm font-bold text-slate-100 [&>p]:inline" />
                </span>
                <span
                  className={`text-[0.68rem] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                    isLecture
                      ? 'bg-blue-900 text-blue-200 border border-blue-700'
                      : isLab
                        ? 'bg-emerald-900 text-emerald-200 border border-emerald-700'
                        : 'bg-amber-900 text-amber-200 border border-amber-700'
                  }`}
                >
                  {isLecture ? 'Lecture Slide' : isLab ? 'Lab Manual' : 'Literature Source'}
                </span>
              </div>
              <div className="text-xs text-slate-400 truncate flex items-center gap-2 mt-0.5">
                <span>{resolved.document}</span>
                {resolved.section && (
                  <span className="text-slate-300 font-medium inline-flex items-center gap-1">
                    • <RichContent content={resolved.section} className="text-xs text-slate-300 font-medium [&>p]:inline" />
                  </span>
                )}
                {resolved.slide && (
                  <span className="text-blue-300 font-medium">• Slide {resolved.slide}</span>
                )}
              </div>
            </div>
          </div>

          {/* Controls: Page navigation and External Link */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-slate-700 rounded-md p-0.5 text-xs">
              <button
                onClick={handlePrevPage}
                disabled={currentPage <= 1}
                className="p-1.5 hover:bg-slate-600 disabled:opacity-30 disabled:hover:bg-transparent rounded text-slate-200 cursor-pointer"
                title="Previous Page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-1.5 sm:px-2 font-mono text-slate-200 text-xs whitespace-nowrap">
                <span className="hidden sm:inline">Page </span>
                {currentPage}
                {numPages > 0 ? `/${numPages}` : ''}
              </span>
              <button
                onClick={handleNextPage}
                disabled={numPages > 0 && currentPage >= numPages}
                className="p-1.5 hover:bg-slate-600 disabled:opacity-30 disabled:hover:bg-transparent rounded text-slate-200 cursor-pointer"
                title="Next Page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <a
              href={fullWindowUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md text-xs font-semibold transition cursor-pointer"
              title="Open document in new browser tab"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Tab</span>
            </a>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-md transition cursor-pointer"
              title="Close Viewer (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Embedded PDF View (PDF.js canvas with native fallback) */}
        <div className="flex-1 min-h-0 w-full bg-slate-200 relative overflow-hidden">
          <PdfViewer
            url={pdfUrl}
            page={currentPage}
            title={resolved.title || resolved.label}
            onPrevPage={handlePrevPage}
            onNextPage={handleNextPage}
            canPrev={currentPage > 1}
            canNext={numPages === 0 || currentPage < numPages}
            onNumPages={setNumPages}
          />
        </div>

        {/* Bottom Context Banner */}
        <div className="px-3 sm:px-4 py-1.5 sm:py-2 bg-slate-100 border-t border-slate-200 text-xs text-slate-600 flex items-center justify-between gap-2 shrink-0">
          <span className="font-medium text-slate-700 truncate">
            Citation: <span className="font-semibold text-slate-900">{resolved.label}</span>
          </span>
          <span className="hidden sm:inline text-[0.72rem] text-slate-500 shrink-0">
            Swipe or use controls to navigate &amp; zoom.
          </span>
        </div>
      </div>
    </div>
  );
};
