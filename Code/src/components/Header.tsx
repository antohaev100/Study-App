import React from 'react';
import { Menu, GraduationCap, ChevronLeft, ChevronRight, ChevronUp, Shuffle, RotateCcw, Clock, Coffee, FileEdit, HelpCircle, BookOpen, FileText, Network } from 'lucide-react';
import { formatTime, getStage } from '../utils/renderContent';

interface HeaderProps {
  currentView: 'guide' | 'lecture' | 'markmap' | 'exam';
  onChangeView: (view: 'guide' | 'lecture' | 'markmap' | 'exam') => void;
  onToggleDrawer: () => void;
  isStudyMode: boolean;
  onToggleStudyMode: () => void;
  // Browse Mode
  onBrowsePrev: () => void;
  onBrowseNext: () => void;
  browseIndex: number;
  totalQuestions: number;
  // Study Mode
  onStudyPrev: () => void;
  onStudyNext: () => void;
  onReroll: () => void;
  currentIndex: number;
  orderLength: number;
  qElapsed: number;
  bElapsed: number;
  onResetBreak: () => void;
  // Notes & Extras
  isNotesOpen: boolean;
  onToggleNotes: () => void;
  onOpenShortcuts: () => void;
  onOpenSourcesLibrary: () => void;
  onCollapseHeader?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onChangeView,
  onToggleDrawer,
  isStudyMode,
  onToggleStudyMode,
  onBrowsePrev,
  onBrowseNext,
  browseIndex,
  totalQuestions,
  onStudyPrev,
  onStudyNext,
  onReroll,
  currentIndex,
  orderLength,
  qElapsed,
  bElapsed,
  onResetBreak,
  isNotesOpen,
  onToggleNotes,
  onOpenShortcuts,
  onOpenSourcesLibrary,
  onCollapseHeader,
}) => {
  const stage = getStage(qElapsed);

  return (
    <header className="shrink-0 bg-white border-b border-[#e0e0e0] px-2 sm:px-4 py-1.5 sm:py-2.5 flex flex-wrap items-center justify-between gap-1.5 sm:gap-3 shadow-xs select-none">
      {/* View Mode Segmented Switcher */}
      <div className="flex items-center justify-between sm:justify-start flex-wrap gap-1.5 sm:gap-2 text-sm min-w-0 flex-1 sm:flex-initial">
        {/* Main Mode Toggle: Topic Guide vs Lecture View vs Mind Maps vs Exam Mode */}
        <div className="flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-300 shadow-2xs">
          <button
            type="button"
            onClick={() => onChangeView('guide')}
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-md text-[0.7rem] sm:text-xs font-bold transition cursor-pointer ${
              currentView === 'guide'
                ? 'bg-purple-700 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
            title="Course Study Guide (Blueprint View): Chapters, topics, mental models, core rules & model answers"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Guide</span>
            <span className="hidden sm:inline">Course Topic Guide</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeView('lecture')}
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-md text-[0.7rem] sm:text-xs font-bold transition cursor-pointer ${
              currentView === 'lecture'
                ? 'bg-amber-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
            title="Lecture View: Interactive slide browser with recommended readings and related exam questions"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Slides</span>
            <span className="hidden sm:inline">Lecture View</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeView('markmap')}
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-md text-[0.7rem] sm:text-xs font-bold transition cursor-pointer ${
              currentView === 'markmap'
                ? 'bg-teal-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
            title="Mind Maps: Interactive expandable concept maps generated from Markdown"
          >
            <Network className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Maps</span>
            <span className="hidden sm:inline">Mind Maps</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeView('exam')}
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-md text-[0.7rem] sm:text-xs font-bold transition cursor-pointer ${
              currentView === 'exam'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
            title="Interactive Exam Practice Mode: Question browser, timers, study sessions & notes"
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Exam</span>
            <span className="hidden sm:inline">Exam Practice Mode</span>
          </button>
        </div>

        {/* Exam Controls only shown when in Exam Practice Mode and questions exist */}
        {currentView === 'exam' && totalQuestions > 0 && (
          <>
            <button
              onClick={onToggleDrawer}
              className="flex items-center gap-1 sm:gap-1.5 bg-slate-600 hover:bg-slate-700 text-white px-2 sm:px-3 py-1 sm:py-1.5 rounded-sm font-semibold text-xs transition cursor-pointer active:scale-98"
              title="Toggle Questions Overview Drawer"
            >
              <Menu className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Questions</span>
            </button>

            <button
              onClick={onToggleStudyMode}
              className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-sm font-semibold text-xs transition cursor-pointer active:scale-98 ${
                isStudyMode
                  ? 'bg-purple-700 hover:bg-purple-800 text-white shadow-xs'
                  : 'bg-purple-600 hover:bg-purple-700 text-white'
              }`}
              title={isStudyMode ? 'Exit Study Mode to Browse Mode' : 'Enter Study Mode with randomized questions & timers'}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span className="sm:hidden">{isStudyMode ? 'Exit Study' : 'Study'}</span>
              <span className="hidden sm:inline">{isStudyMode ? 'Exit Study Mode' : 'Enter Study Mode'}</span>
            </button>
          </>
        )}

        {/* Browse Controls */}
        {currentView === 'exam' && !isStudyMode && totalQuestions > 0 && (
          <div className="flex items-center gap-1 sm:gap-1.5 sm:pl-2 sm:border-l border-slate-200">
            <button
              onClick={onBrowsePrev}
              disabled={totalQuestions <= 1}
              className="flex items-center gap-1 bg-slate-500 hover:bg-slate-600 disabled:opacity-50 text-white px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-sm font-semibold text-xs transition cursor-pointer"
              title="Previous Question (Arrow Left)"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Previous</span>
            </button>
            <button
              onClick={onBrowseNext}
              disabled={totalQuestions <= 1}
              className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-sm font-semibold text-xs transition cursor-pointer"
              title="Next Question (Arrow Right)"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <span className="bg-slate-100 text-slate-700 font-bold text-xs px-2 sm:px-2.5 py-1 sm:py-1.5 rounded border border-slate-200">
              {browseIndex + 1}/{totalQuestions}
            </span>
          </div>
        )}

        {/* Study Mode Controls */}
        {currentView === 'exam' && isStudyMode && totalQuestions > 0 && (
          <div className="flex items-center flex-wrap gap-1 sm:gap-1.5 sm:pl-2 sm:border-l border-slate-200">
            <button
              onClick={onStudyPrev}
              disabled={orderLength <= 1}
              className="flex items-center gap-1 bg-slate-500 hover:bg-slate-600 disabled:opacity-50 text-white px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-sm font-semibold text-xs transition cursor-pointer"
              title="Previous Study Question"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Previous</span>
            </button>
            <button
              onClick={onStudyNext}
              disabled={orderLength <= 1}
              className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-sm font-semibold text-xs transition cursor-pointer"
              title="Next Study Question"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onReroll}
              disabled={orderLength <= 1}
              className="flex items-center gap-1 bg-[#d84315] hover:bg-[#bf360c] disabled:opacity-50 text-white px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-sm font-semibold text-xs transition cursor-pointer"
              title="Reroll & Reshuffle Questions Order"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reroll</span>
            </button>
            <span className="bg-slate-100 text-slate-700 font-bold text-xs px-2 sm:px-2.5 py-1 sm:py-1.5 rounded border border-slate-200">
              {currentIndex + 1}/{orderLength}
            </span>
            <span
              className={`hidden md:inline-block text-xs font-bold px-2 py-1 rounded border shadow-2xs transition-colors duration-300 ${stage.color}`}
              title={stage.desc}
            >
              Stage: {stage.label}
            </span>
          </div>
        )}
      </div>

      {/* Right side: Timers, Sources Library & Extras */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs">
        {currentView === 'exam' && isStudyMode && (
          <div className="flex items-center gap-2 sm:gap-3 bg-slate-50 px-2 sm:px-3 py-1 sm:py-1.5 rounded border border-slate-200">
            <div className="flex items-center gap-1 sm:gap-1.5 text-slate-700 font-medium">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden md:inline">Question:</span>
              <strong className="text-slate-900 font-mono text-xs sm:text-sm">{formatTime(qElapsed)}</strong>
            </div>

            <div className="h-4 w-px bg-slate-300" />

            <div className="flex items-center gap-1 sm:gap-1.5 text-slate-700 font-medium">
              <Coffee className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden md:inline">Session:</span>
              <strong className="text-slate-900 font-mono text-xs sm:text-sm">{formatTime(bElapsed)}</strong>
            </div>

            <button
              onClick={onResetBreak}
              className="flex items-center gap-1 text-[0.72rem] bg-slate-200 hover:bg-slate-300 text-slate-700 px-1.5 sm:px-2 py-1 rounded font-semibold transition cursor-pointer"
              title="Reset Break / Session Timer"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden md:inline">Reset Break</span>
            </button>
          </div>
        )}

        {/* Course Sources Library button */}
        <button
          onClick={onOpenSourcesLibrary}
          className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded font-semibold text-xs transition cursor-pointer border bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300 shadow-2xs"
          title="Browse Course Lecture Slides and Recommended Readings"
        >
          <BookOpen className="w-3.5 h-3.5 text-amber-700" />
          <span className="hidden sm:inline">Course Sources</span>
        </button>

        {/* Notes Pane Toggle only in Exam view */}
        {currentView === 'exam' && (
          <button
            onClick={onToggleNotes}
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded font-semibold text-xs transition cursor-pointer border ${
              isNotesOpen
                ? 'bg-purple-50 text-purple-700 border-purple-300'
                : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-200'
            }`}
            title="Toggle Question Notes Sidebar"
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Notes</span>
          </button>
        )}

        {/* Keyboard shortcut help (desktop) */}
        <button
          onClick={onOpenShortcuts}
          className="hidden sm:inline-flex text-slate-400 hover:text-slate-600 p-1.5 rounded hover:bg-slate-100 transition cursor-pointer"
          title="Keyboard Shortcuts"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Hide/Collapse Top Bar Button */}
        {onCollapseHeader && (
          <button
            type="button"
            onClick={onCollapseHeader}
            className="flex items-center gap-1 px-1.5 sm:px-2 py-1.5 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
            title="Hide top navigation bar"
            aria-label="Hide top navigation bar"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
};
