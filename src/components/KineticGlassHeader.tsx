import React from 'react';
import { ArrowRight, Minimize2, Plus, Search } from 'lucide-react';
import type { AppView, IdeaNote } from '../types';

interface KineticGlassHeaderProps {
  view: AppView;
  notes: IdeaNote[];
  activeNote: IdeaNote | null;
  quickTitle: string;
  onQuickTitleChange: (v: string) => void;
  onQuickSubmit: (e: React.FormEvent) => void;
  onSelectNote: (id: string) => void;
  onToggleArchive: () => void;
  onOpenSearch: () => void;
  onCreateNote: () => void;
  onExitFocus: () => void;
}

/**
 * Pure Transparent Header Layout over the unified full-viewport white 3D ink-dot stage.
 * Preserves exact Concept 4 proportions (`04 / SYSTEM / NOTE` left + centered clear glass pill).
 */
export const KineticGlassHeader: React.FC<KineticGlassHeaderProps> = ({
  view,
  notes,
  activeNote,
  quickTitle,
  onQuickTitleChange,
  onQuickSubmit,
  onSelectNote,
  onToggleArchive,
  onOpenSearch,
  onCreateNote,
  onExitFocus,
}) => {
  const isFocus = view === 'focus';
  const isArchive = view === 'archive';
  const activeNum = activeNote ? String(activeNote.number).padStart(2, '0') : '00';
  const recentThree = notes.slice(0, 3);

  return (
    <header
      className={`relative z-20 w-full bg-transparent overflow-hidden select-none transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isFocus ? 'h-[68px]' : 'h-[196px] sm:h-[236px]'
      }`}
    >
      <div className="relative z-10 h-full max-w-[1200px] mx-auto px-6 sm:px-14 flex items-center">
        {isFocus ? (
          /* FOCUS MODE: Slim Centered Crystal Pill */
          <div className="w-full flex items-center justify-center">
            <div
              data-glass-lens="header-pill"
              className="h-[42px] px-5 rounded-full flex items-center gap-3 text-[13px] text-[#0d0e11] glass-ink"
            >
              <span className="font-mono text-[#5c626f]">{activeNum}</span>
              <span className="text-black/25">·</span>
              <span className="font-medium truncate max-w-[180px] sm:max-w-[320px]">
                {activeNote?.title}
              </span>
              <button
                type="button"
                onClick={onExitFocus}
                className="ml-1 pl-2.5 border-l border-black/15 text-[#464c58] hover:text-[#0d0e11] flex items-center gap-1 text-xs transition cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>집중 종료</span>
              </button>
            </div>
          </div>
        ) : isArchive ? (
          /* ARCHIVE HOME: Left ARCHIVE Index + Wide Refractive Quick-Capture Glass Bar */
          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-10 -mt-2 sm:-mt-4">
            <button
              type="button"
              onClick={onToggleArchive}
              className="text-left group cursor-pointer shrink-0 glass-ink"
              title="에디터로 돌아가기"
            >
              <div className="text-[11px] font-mono tracking-[0.16em] text-[#5e6472] uppercase">
                {String(notes.length).padStart(2, '0')} NOTES / SYSTEM
              </div>
              <div className="text-[38px] sm:text-[48px] font-bold tracking-[-0.03em] text-[#0d0e11] leading-none mt-1.5 group-hover:opacity-75 transition">
                ARCHIVE
              </div>
            </button>

            <div
              data-glass-lens="header-pill"
              className="w-full max-w-[660px] h-[54px] sm:h-[58px] rounded-full flex items-center pl-6 pr-2.5"
            >
              <form onSubmit={onQuickSubmit} className="w-full flex items-center gap-3">
                <input
                  value={quickTitle}
                  onChange={(e) => onQuickTitleChange(e.target.value)}
                  type="text"
                  placeholder="지금 떠오른 아이디어를 바로 기록하세요..."
                  className="flex-1 bg-transparent text-[14.5px] sm:text-[15.5px] text-[#0d0e11] placeholder-[#686f7d] focus:outline-none glass-ink"
                />
                <button
                  type="submit"
                  aria-label="새 아이디어 기록"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0d0e11] text-white flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4 stroke-[2.2]" />
                </button>
              </form>
            </div>
          </div>
        ) : (
          /* EDITOR VIEW: Exact Concept 4 Proportions (Left 04 + Centered Crystal Pill) */
          <div className="w-full relative flex flex-col sm:flex-row sm:items-start justify-between gap-4 -mt-2 sm:-mt-6">
            <button
              type="button"
              onClick={onToggleArchive}
              className="text-left group cursor-pointer shrink-0 glass-ink"
              title="아카이브 목록 열기"
            >
              <div className="text-[40px] sm:text-[50px] font-bold tracking-[-0.04em] text-[#0d0e11] leading-none group-hover:opacity-75 transition">
                {activeNum}
              </div>
              <div className="mt-1.5 text-[10px] sm:text-[11px] font-mono tracking-[0.16em] text-[#5e6472] uppercase">
                SYSTEM / NOTE
              </div>
            </button>

            <div className="sm:absolute sm:left-1/2 sm:-translate-x-1/2 sm:top-0 max-w-full">
              <div
                data-glass-lens="header-pill"
                className="h-[48px] sm:h-[56px] px-4 sm:px-7 rounded-full inline-flex items-center gap-2 sm:gap-3.5 max-w-full overflow-x-auto no-scrollbar glass-ink"
              >
                {recentThree.map((n, idx) => {
                  const isCurrent = n.id === activeNote?.id;
                  return (
                    <React.Fragment key={n.id}>
                      {idx > 0 && <span className="text-black/25 text-xs select-none">·</span>}
                      <button
                        type="button"
                        onClick={() => onSelectNote(n.id)}
                        className={`text-[13px] sm:text-[14.5px] whitespace-nowrap transition cursor-pointer ${
                          isCurrent
                            ? 'text-[#0d0e11] font-semibold'
                            : 'text-[#4c525f] hover:text-[#0d0e11] font-normal'
                        }`}
                      >
                        {n.date} {n.category}
                      </button>
                    </React.Fragment>
                  );
                })}

                <div className="flex items-center gap-1.5 pl-2 sm:pl-3 ml-0.5">
                  <button
                    type="button"
                    onClick={onOpenSearch}
                    title="검색 (⌘K)"
                    aria-label="검색"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#363b47] hover:text-[#0d0e11] hover:bg-black/[0.06] transition cursor-pointer"
                  >
                    <Search className="w-[17px] h-[17px] stroke-[1.9]" />
                  </button>
                  <button
                    type="button"
                    onClick={onCreateNote}
                    title="새 노트"
                    aria-label="새 노트"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#363b47] hover:text-[#0d0e11] hover:bg-black/[0.06] transition cursor-pointer"
                  >
                    <Plus className="w-[17px] h-[17px] stroke-[2]" />
                  </button>
                </div>
              </div>
            </div>

            <div className="hidden sm:block w-[92px] shrink-0" />
          </div>
        )}
      </div>
    </header>
  );
};
