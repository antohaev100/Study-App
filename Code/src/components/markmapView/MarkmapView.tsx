import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Transformer } from 'markmap-lib';
import { Markmap, deriveOptions, IMarkmapOptions } from 'markmap-view';
import type { INode } from 'markmap-common';
import { rawMarkmaps } from '../../utils/loadMarkmaps';
import {
  Network,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ChevronsUpDown,
  RotateCcw,
} from 'lucide-react';

const transformer = new Transformer();

function setFoldRecursive(node: INode, depth: number, targetLevel: number) {
  if (node.children && node.children.length > 0) {
    node.payload = {
      ...node.payload,
      fold: targetLevel >= 0 && depth >= targetLevel ? 1 : 0,
    };
    for (const child of node.children) {
      setFoldRecursive(child, depth + 1, targetLevel);
    }
  }
}

export const MarkmapView: React.FC = () => {
  const [selectedMapId, setSelectedMapId] = useState<string>(() => rawMarkmaps[0]?.id || '');
  const [isToolbarCollapsed, setIsToolbarCollapsed] = useState<boolean>(false);

  // Keep selectedMapId valid if maps list changes
  useEffect(() => {
    if (rawMarkmaps.length > 0 && !rawMarkmaps.some((m) => m.id === selectedMapId)) {
      setSelectedMapId(rawMarkmaps[0].id);
    }
  }, [selectedMapId]);

  const currentIndex = useMemo(() => {
    const idx = rawMarkmaps.findIndex((m) => m.id === selectedMapId);
    return idx >= 0 ? idx : 0;
  }, [selectedMapId]);

  const currentMap = rawMarkmaps[currentIndex] || null;

  const svgRef = useRef<SVGSVGElement | null>(null);
  const mmRef = useRef<Markmap | null>(null);
  const rootRef = useRef<INode | null>(null);
  const initialFoldLevelRef = useRef<number>(1);

  // Transform markdown and derive Markmap options
  const transformed = useMemo(() => {
    if (!currentMap) return null;
    try {
      const result = transformer.transform(currentMap.markdown);
      const fmMarkmap = ((result.frontmatter as Record<string, any>)?.markmap || {}) as Record<string, any>;

      // Map common aliases (wrapWidth -> maxWidth, foldLevel -> initialExpandLevel)
      const jsonOpts: Record<string, any> = {
        ...fmMarkmap,
        maxWidth: fmMarkmap.maxWidth ?? fmMarkmap.wrapWidth ?? 320,
        initialExpandLevel: fmMarkmap.initialExpandLevel ?? fmMarkmap.foldLevel ?? -1,
        spacingVertical: fmMarkmap.spacingVertical ?? 10,
        spacingHorizontal: fmMarkmap.spacingHorizontal ?? 80,
        paddingX: fmMarkmap.paddingX ?? 10,
        autoFit: true,
        pan: true,
        zoom: true,
      };

      const options: Partial<IMarkmapOptions> = {
        ...deriveOptions(jsonOpts),
        toggleRecursively: false,
      };

      const isCardsTheme = fmMarkmap.theme !== 'classic';
      const initialFold = typeof jsonOpts.initialExpandLevel === 'number' ? jsonOpts.initialExpandLevel : -1;

      return { root: result.root, options, isCardsTheme, initialFold };
    } catch (err) {
      console.error('Failed to transform markmap:', err);
      return null;
    }
  }, [currentMap]);

  // Mount & update Markmap instance
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || !transformed) return;

    // Clear previous SVG contents & instance
    if (mmRef.current) {
      mmRef.current.destroy();
      mmRef.current = null;
    }
    svgEl.innerHTML = '';

    initialFoldLevelRef.current = transformed.initialFold;

    const mm = Markmap.create(svgEl, transformed.options, transformed.root);
    mmRef.current = mm;
    rootRef.current = mm.state.data || null;

    // Fit cleanly after initial layout
    const raf = requestAnimationFrame(() => {
      mm.fit();
    });

    const resizeObserver = new ResizeObserver(() => {
      mm.fit();
    });
    if (svgEl.parentElement) {
      resizeObserver.observe(svgEl.parentElement);
    }

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      mm.destroy();
      if (mmRef.current === mm) {
        mmRef.current = null;
      }
    };
  }, [transformed]);

  const handleFit = useCallback(() => {
    mmRef.current?.fit();
  }, []);

  const handleZoomIn = useCallback(() => {
    mmRef.current?.rescale(1.25);
  }, []);

  const handleZoomOut = useCallback(() => {
    mmRef.current?.rescale(0.8);
  }, []);

  const handleExpandAll = useCallback(async () => {
    const mm = mmRef.current;
    const data = mm?.state.data;
    if (!mm || !data) return;
    setFoldRecursive(data, 0, -1);
    await mm.renderData();
    await mm.fit();
  }, []);

  const handleResetFold = useCallback(async () => {
    const mm = mmRef.current;
    const data = mm?.state.data;
    if (!mm || !data) return;
    const level = initialFoldLevelRef.current >= 0 ? initialFoldLevelRef.current : 1;
    setFoldRecursive(data, 0, level);
    await mm.renderData();
    await mm.fit();
  }, []);

  const handlePrevMap = () => {
    if (rawMarkmaps.length <= 1) return;
    const prevIdx = (currentIndex - 1 + rawMarkmaps.length) % rawMarkmaps.length;
    setSelectedMapId(rawMarkmaps[prevIdx].id);
  };

  const handleNextMap = () => {
    if (rawMarkmaps.length <= 1) return;
    const nextIdx = (currentIndex + 1) % rawMarkmaps.length;
    setSelectedMapId(rawMarkmaps[nextIdx].id);
  };

  // Empty state when no markdown files exist in src/data/markmap/
  if (rawMarkmaps.length === 0 || !currentMap) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50">
        <div className="bg-white p-8 rounded-2xl shadow-xs border border-slate-200 max-w-md flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center">
            <Network className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-800">No Mind Maps Available</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            No Markmap Markdown files were found in <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs font-mono">Code/src/data/markmap/</code>. Add <code className="px-1.5 py-0.5 bg-slate-100 rounded text-xs font-mono">.md</code> files there to generate interactive mind maps.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 h-full flex flex-col overflow-hidden bg-slate-50 relative">
      {/* Top Action & Navigation Bar (collapsible) */}
      {!isToolbarCollapsed ? (
        <div className="shrink-0 bg-white border-b border-slate-200 px-2.5 sm:px-4 py-1.5 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-3 shadow-2xs">
          {/* Left: Map Selector & Prev/Next */}
          <div className="flex items-center flex-wrap gap-1.5 sm:gap-2 text-sm min-w-0">
            <div className="hidden sm:flex items-center gap-1.5 text-teal-700 font-bold text-xs mr-1">
              <Network className="w-4 h-4" />
              <span>Mind Map:</span>
            </div>

            <div className="relative min-w-0 max-w-[175px] sm:max-w-none">
              <select
                value={currentMap.id}
                onChange={(e) => setSelectedMapId(e.target.value)}
                className="w-full bg-slate-100 hover:bg-slate-200/70 border border-slate-300 text-slate-800 text-xs font-bold rounded-lg px-2 sm:px-2.5 py-1.5 pr-7 sm:pr-8 appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500 truncate"
              >
                {rawMarkmaps.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title.length > 50 ? `${m.title.slice(0, 47)}...` : m.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {rawMarkmaps.length > 1 && (
              <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-300 shadow-2xs">
                <button
                  type="button"
                  onClick={handlePrevMap}
                  className="p-1 hover:bg-slate-200/80 rounded-md text-slate-700 transition cursor-pointer"
                  title="Previous Map"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-1.5 sm:px-2 font-bold text-xs text-slate-700">
                  <span className="text-teal-700">{currentIndex + 1}</span>/{rawMarkmaps.length}
                </span>
                <button
                  type="button"
                  onClick={handleNextMap}
                  className="p-1 hover:bg-slate-200/80 rounded-md text-slate-700 transition cursor-pointer"
                  title="Next Map"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <span className="hidden md:inline-block text-[0.7rem] text-slate-400 font-mono truncate max-w-xs">
              {currentMap.filename}
            </span>
          </div>

          {/* Right: Interactive Canvas Controls */}
          <div className="flex items-center flex-wrap gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={handleExpandAll}
              className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 rounded-lg text-xs font-semibold transition cursor-pointer"
              title="Expand all nodes in this map"
            >
              <ChevronsUpDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Expand All</span>
            </button>

            <button
              type="button"
              onClick={handleResetFold}
              className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold transition cursor-pointer"
              title="Reset nodes to initial folded view"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Fold</span>
            </button>

            <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-300">
              <button
                type="button"
                onClick={handleZoomOut}
                className="p-1.5 hover:bg-slate-200 rounded-md text-slate-700 transition cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleFit}
                className="p-1.5 hover:bg-slate-200 rounded-md text-slate-700 transition cursor-pointer"
                title="Fit Map to Screen"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                className="p-1.5 hover:bg-slate-200 rounded-md text-slate-700 transition cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsToolbarCollapsed(true)}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg border border-slate-200 transition cursor-pointer"
              title="Hide map toolbar"
              aria-label="Hide map toolbar"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsToolbarCollapsed(false)}
          className="absolute top-2 left-2 z-20 flex items-center gap-1 px-2.5 py-1 bg-white/95 hover:bg-white text-slate-700 rounded-full text-xs font-semibold shadow-md border border-slate-300 backdrop-blur-xs transition cursor-pointer"
          title="Show map controls"
        >
          <Network className="w-3.5 h-3.5 text-teal-600" />
          <span>Maps</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Interactive Markmap Canvas */}
      <div className="flex-1 min-h-0 relative bg-slate-50/40 overflow-hidden">
        {transformed?.isCardsTheme && (
          <style>{`
            .markmap-cards .markmap-foreign {
              overflow: visible;
            }
            .markmap-cards .markmap-foreign > div > div {
              display: inline-block;
              box-sizing: border-box;
              background: #ffffff;
              padding: 7px 12px;
              border-radius: 8px;
              box-shadow: 0 0 0 1px rgba(148, 163, 184, 0.45), 0 2px 5px rgba(15, 23, 42, 0.06);
              line-height: 1.45;
              overflow-wrap: break-word;
              word-break: normal;
            }
            .markmap-cards g.markmap-node[data-depth="1"] .markmap-foreign > div > div {
              background: #f0fdfa;
              font-weight: 700;
              font-size: 1.05em;
              padding: 9px 15px;
              box-shadow: 0 0 0 1.5px #0d9488, 0 3px 8px rgba(13, 148, 136, 0.12);
            }
            .markmap-cards g.markmap-node[data-depth="2"] .markmap-foreign > div > div {
              background: #f8fafc;
              font-weight: 600;
            }
          `}</style>
        )}
        <svg
          ref={svgRef}
          className={`w-full h-full block ${transformed?.isCardsTheme ? 'markmap-cards' : ''}`}
        />

        {/* Subtle interaction hint */}
        <div className="pointer-events-none absolute bottom-3 right-3 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-slate-900/75 text-white text-[0.65rem] sm:text-[0.7rem] font-medium backdrop-blur-xs shadow-sm">
          <span className="sm:hidden">Tap nodes • Drag • Pinch</span>
          <span className="hidden sm:inline">Click node circles to expand/collapse • Drag to pan • Scroll to zoom</span>
        </div>
      </div>
    </div>
  );
};
