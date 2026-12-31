import React from 'react';
import { ArrowRight, Minimize2, Moon, Plus, Search, Sun } from 'lucide-react';
import type { AppView, IdeaNote } from '../types';
import type { ThemeMode } from './PureDotGlassStage';

interface KineticGlassHeaderProps {
  view: AppView;
  theme: ThemeMode;
  notes: IdeaNote[];
  activeNote: IdeaNote | null;
  quickTitle: string;
  onQuickTitleChange: (v: string) => void;
  onQuickSubmit: (e: React.FormEvent) => void;
  onSelectNote: (id: string) => void;
  onToggleArchive: () => void;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onCreateNote: () => void;
  onExitFocus: () => void;
}

/**
 * Pure Transparent Header Layout over the unified Light / Dark iOS 26 Liquid Glass stage.
 * Includes a subtle 1-tap Light / Dark mode toggle inside the header glass capsule.
 */
export const KineticGlassHeader: React.FC<KineticGlassHeaderProps> = ({
  view,
  theme,
  notes,
  activeNote,
  quickTitle,
  onQuickTitleChange,
  onQuickSubmit,
  onSelectNote,
  onToggleArchive,
  onToggleTheme,
  onOpenSearch,
  onCreateNote,
  onExitFocus,
}) => {
  const isFocus = view === 'focus';
  const isArchive = view === 'archive';
  const isDark = theme === 'dark';
  const activeNum = activeNote ? String(activeNote.number).padStart(2, '0') : '00';
  const recentThree = notes.slice(0, 3);

  const ThemeIcon = isDark ? Sun : Moon;
  const themeLabel = isDark ? '라이트 모드로 전환' : '다크 모드로 전환';

  return (
    <header
      className={`relative z-20 w-full bg-transparent overflow-hidden select-none transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isFocus ? 'h-[68px]' : 'h-[176px] sm:h-[212px]'
      }`}
    >
      <div className="relative z-10 h-full max-w-[1200px] mx-auto px-6 sm:px-14 flex items-center">
        {isFocus ? (
          /* FOCUS MODE: Slim Centered Crystal Pill */
          <div className="w-full flex items-center justify-center">
            <div
              data-glass-lens="header-pill"
              className="h-[42px] px-5 rounded-full flex items-center gap-3 text-[13px] text-[var(--ink-primary)]"
            >
              <span className="font-mono text-[var(--ink-muted)]">{activeNum}</span>
              <span className="text-[var(--ink-subtle)]">·</span>
              <span className="font-medium truncate max-w-[150px] sm:max-w-[300px]">
                {activeNote?.title}
              </span>
              <button
                type="button"
                onClick={onToggleTheme}
                title={themeLabel}
                aria-label={themeLabel}
                className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--hover-wash)] transition cursor-pointer"
              >
                <ThemeIcon className="w-3.5 h-3.5 stroke-[2]" />
              </button>
              <button
                type="button"
                onClick={onExitFocus}
                className="pl-2.5 border-l border-[var(--hairline)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] flex items-center gap-1 text-xs transition cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>집중 종료</span>
              </button>
            </div>
          </div>
        ) : isArchive ? (
          /* ARCHIVE HOME: Left ARCHIVE Index + Wide Refractive Quick-Capture Glass Bar */
          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-10">
            <button
              type="button"
              onClick={onToggleArchive}
              className="text-left group cursor-pointer shrink-0"
              title="에디터로 돌아가기"
            >
              <div className="text-[11px] font-mono tracking-[0.16em] text-[var(--ink-muted)] uppercase">
                {String(notes.length).padStart(2, '0')} NOTES / SYSTEM
              </div>
              <div className="text-[36px] sm:text-[46px] font-bold tracking-[-0.03em] text-[var(--ink-primary)] leading-none mt-1.5 group-hover:opacity-75 transition">
                ARCHIVE
              </div>
            </button>

            <div className="w-full max-w-[660px] flex items-center gap-2.5">
              <div
                data-glass-lens="header-pill"
                className="flex-1 h-[54px] sm:h-[58px] rounded-full flex items-center pl-6 pr-2.5"
              >
                <form onSubmit={onQuickSubmit} className="w-full flex items-center gap-2.5">
                  <input
                    value={quickTitle}
                    onChange={(e) => onQuickTitleChange(e.target.value)}
                    type="text"
                    placeholder="지금 떠오른 아이디어를 바로 기록하세요..."
                    className="flex-1 min-w-0 bg-transparent text-[14.5px] sm:text-[15.5px] text-[var(--ink-primary)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    title={themeLabel}
                    aria-label={themeLabel}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--hover-wash)] transition shrink-0 cursor-pointer"
                  >
                    <ThemeIcon className="w-4 h-4 stroke-[1.9]" />
                  </button>
                  <button
                    type="submit"
                    aria-label="새 아이디어 기록"
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[var(--btn-solid-bg)] text-[var(--btn-solid-ink)] flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4 stroke-[2.2]" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        ) : (
          /* EDITOR VIEW: Exact Concept 4 Proportions (Left 04 + Centered Crystal Pill + Right Theme Glass Orb) */
          <div className="w-full relative flex flex-col sm:flex-row sm:items-start justify-between gap-4 -mt-1 sm:-mt-4">
            <div className="w-full sm:w-auto flex items-center justify-between">
              <button
                type="button"
                onClick={onToggleArchive}
                className="text-left group cursor-pointer shrink-0"
                title="아카이브 목록 열기"
              >
                <div className="text-[40px] sm:text-[50px] font-bold tracking-[-0.04em] text-[var(--ink-primary)] leading-none group-hover:opacity-75 transition">
                  {activeNum}
                </div>
                <div className="mt-1.5 text-[10px] sm:text-[11px] font-mono tracking-[0.16em] text-[var(--ink-muted)] uppercase">
                  SYSTEM / NOTE
                </div>
              </button>

              {/* Mobile top-right circular Light/Dark Liquid Glass orb (always visible on 390px iPhone!) */}
              <button
                type="button"
                data-glass-lens="mobile-pill"
                onClick={onToggleTheme}
                title={themeLabel}
                aria-label={themeLabel}
                className="sm:hidden gpu-glass-shell w-10 h-10 rounded-full flex items-center justify-center text-[var(--ink-primary)] cursor-pointer shrink-0"
              >
                <ThemeIcon className="relative z-10 w-[18px] h-[18px] stroke-[1.9]" />
              </button>
            </div>

            <div className="sm:absolute sm:left-1/2 sm:-translate-x-1/2 sm:top-0 max-w-full">
              <div
                data-glass-lens="header-pill"
                className="h-[48px] sm:h-[56px] px-4 sm:px-7 rounded-full inline-flex items-center gap-2 sm:gap-3.5 max-w-full overflow-x-auto no-scrollbar"
              >
                {recentThree.map((n, idx) => {
                  const isCurrent = n.id === activeNote?.id;
                  return (
                    <React.Fragment key={n.id}>
                      {idx > 0 && <span className="text-[var(--ink-subtle)] text-xs select-none">·</span>}
                      <button
                        type="button"
                        onClick={() => onSelectNote(n.id)}
                        className={`text-[13px] sm:text-[14.5px] whitespace-nowrap transition cursor-pointer ${
                          isCurrent
                            ? 'text-[var(--ink-primary)] font-semibold'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] font-normal'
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
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--hover-wash)] transition cursor-pointer"
                  >
                    <Search className="w-[16.5px] h-[16.5px] stroke-[1.9]" />
                  </button>
                  <button
                    type="button"
                    onClick={onCreateNote}
                    title="새 노트"
                    aria-label="새 노트"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--hover-wash)] transition cursor-pointer"
                  >
                    <Plus className="w-[17px] h-[17px] stroke-[2]" />
                  </button>
                </div>
              </div>
            </div>

            {/* Desktop top-right circular Light/Dark Liquid Glass orb (clean symmetry with Left 04) */}
            <div className="hidden sm:flex w-[92px] justify-end pt-1 shrink-0">
              <button
                type="button"
                data-glass-lens="mobile-pill"
                onClick={onToggleTheme}
                title={themeLabel}
                aria-label={themeLabel}
                className="gpu-glass-shell w-11 h-11 rounded-full flex items-center justify-center text-[var(--ink-primary)] hover:scale-105 active:scale-95 transition cursor-pointer"
              >
                <ThemeIcon className="relative z-10 w-[18px] h-[18px] stroke-[1.9]" />
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
