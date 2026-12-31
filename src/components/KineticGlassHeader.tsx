import React from 'react';
import { ArrowRight, Minimize2, Moon, Plus, Search, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { AppView, IdeaNote } from '../types';
import { GlassSurface, type ThemeMode } from './PureDotGlassStage';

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

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const AnimatedThemeIcon: React.FC<{ isDark: boolean; className?: string }> = ({
  isDark,
  className = 'w-[18px] h-[18px] stroke-[1.9]',
}) => (
  <AnimatePresence mode="wait" initial={false}>
    <motion.span
      key={isDark ? 'sun' : 'moon'}
      initial={{ opacity: 0, rotate: -32, scale: 0.72 }}
      animate={{ opacity: 1, rotate: 0, scale: 1 }}
      exit={{ opacity: 0, rotate: 32, scale: 0.72 }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
      className="relative z-10 flex items-center justify-center"
    >
      {isDark ? <Sun className={className} /> : <Moon className={className} />}
    </motion.span>
  </AnimatePresence>
);

/**
 * Pure Transparent Header Layout with DOM-locked WebGL2 3D Refractive Liquid Glass pills.
 * Features fluid Framer Motion view transitions, sliding `layoutId` active note pill,
 * rotating Sun/Moon icon morph, and snappy iOS tactile press states.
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
  const themeLabel = isDark ? '라이트 모드로 전환' : '다크 모드로 전환';

  return (
    <header
      className={`relative z-20 w-full bg-transparent overflow-visible select-none transition-[height] duration-350 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        isFocus ? 'h-[68px]' : 'h-[176px] sm:h-[212px]'
      }`}
    >
      <div className="relative z-10 h-full max-w-[1200px] mx-auto px-6 sm:px-14 flex items-center">
        <AnimatePresence mode="wait" initial={false}>
          {isFocus ? (
            /* FOCUS MODE: Slim Centered Crystal Pill */
            <motion.div
              key="header-focus"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="w-full flex items-center justify-center"
            >
              <div className="relative overflow-visible h-[42px] px-5 rounded-full flex items-center gap-3 text-[13px] text-[var(--ink-primary)]">
                <GlassSurface kind="header-pill" />
                <span className="relative z-10 font-mono text-[var(--ink-muted)]">{activeNum}</span>
                <span className="relative z-10 text-[var(--ink-subtle)]">·</span>
                <span className="relative z-10 font-medium truncate max-w-[150px] sm:max-w-[300px]">
                  {activeNote?.title}
                </span>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  title={themeLabel}
                  aria-label={themeLabel}
                  className="relative z-10 tactile w-7 h-7 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--hover-wash)] cursor-pointer"
                >
                  <AnimatedThemeIcon isDark={isDark} className="w-3.5 h-3.5 stroke-[2]" />
                </button>
                <button
                  type="button"
                  onClick={onExitFocus}
                  className="relative z-10 tactile pl-2.5 border-l border-[var(--hairline)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] flex items-center gap-1 text-xs cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>집중 종료</span>
                </button>
              </div>
            </motion.div>
          ) : isArchive ? (
            /* ARCHIVE HOME: Left ARCHIVE Index + Wide Refractive Quick-Capture Glass Bar */
            <motion.div
              key="header-archive"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-10"
            >
              <div className="w-full sm:w-auto flex items-center justify-between">
                <button
                  type="button"
                  onClick={onToggleArchive}
                  className="tactile-subtle text-left group cursor-pointer shrink-0"
                  title="에디터로 돌아가기"
                >
                  <div className="text-[11px] font-mono tracking-[0.16em] text-[var(--ink-muted)] uppercase">
                    {String(notes.length).padStart(2, '0')} NOTES / SYSTEM
                  </div>
                  <div className="text-[36px] sm:text-[46px] font-bold tracking-[-0.03em] text-[var(--ink-primary)] leading-none mt-1.5 group-hover:opacity-75 transition">
                    ARCHIVE
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  title={themeLabel}
                  aria-label={themeLabel}
                  className="sm:hidden relative overflow-visible tactile w-10 h-10 rounded-full flex items-center justify-center text-[var(--ink-primary)] cursor-pointer shrink-0"
                >
                  <GlassSurface kind="theme-orb" />
                  <AnimatedThemeIcon isDark={isDark} />
                </button>
              </div>

              <div className="w-full max-w-[660px] flex items-center gap-2.5">
                <div className="relative overflow-visible flex-1 h-[54px] sm:h-[58px] rounded-full flex items-center pl-6 pr-2.5">
                  <GlassSurface kind="header-pill" />
                  <form onSubmit={onQuickSubmit} className="relative z-10 w-full flex items-center gap-2.5">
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
                      className="hidden sm:flex tactile w-8 h-8 rounded-full items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--hover-wash)] shrink-0 cursor-pointer"
                    >
                      <AnimatedThemeIcon isDark={isDark} className="w-4 h-4 stroke-[1.9]" />
                    </button>
                    <button
                      type="submit"
                      aria-label="새 아이디어 기록"
                      className="tactile w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[var(--btn-solid-bg)] text-[var(--btn-solid-ink)] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4 stroke-[2.2]" />
                    </button>
                  </form>
                </div>
              </div>
            </motion.div>
          ) : (
            /* EDITOR VIEW: Left 04 + Centered Crystal Pill (Sliding Active Highlight) + Right Theme Glass Orb */
            <motion.div
              key="header-editor"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="w-full relative flex flex-col sm:flex-row sm:items-start justify-between gap-4 -mt-1 sm:-mt-4"
            >
              <div className="w-full sm:w-auto flex items-center justify-between">
                <button
                  type="button"
                  onClick={onToggleArchive}
                  className="tactile-subtle text-left group cursor-pointer shrink-0"
                  title="아카이브 목록 열기"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeNum}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.18, ease: EASE_OUT }}
                      className="text-[40px] sm:text-[50px] font-bold tracking-[-0.04em] text-[var(--ink-primary)] leading-none group-hover:opacity-75 transition"
                    >
                      {activeNum}
                    </motion.div>
                  </AnimatePresence>
                  <div className="mt-1.5 text-[10px] sm:text-[11px] font-mono tracking-[0.16em] text-[var(--ink-muted)] uppercase">
                    SYSTEM / NOTE
                  </div>
                </button>

                {/* Mobile top-right circular Light/Dark Liquid Glass orb */}
                <button
                  type="button"
                  onClick={onToggleTheme}
                  title={themeLabel}
                  aria-label={themeLabel}
                  className="sm:hidden relative overflow-visible tactile w-10 h-10 rounded-full flex items-center justify-center text-[var(--ink-primary)] cursor-pointer shrink-0"
                >
                  <GlassSurface kind="theme-orb" />
                  <AnimatedThemeIcon isDark={isDark} />
                </button>
              </div>

              <div className="sm:absolute sm:left-1/2 sm:-translate-x-1/2 sm:top-0 max-w-full">
                <div className="relative overflow-visible h-[46px] sm:h-[56px] px-2.5 sm:px-5 rounded-full inline-flex items-center max-w-full">
                  <GlassSurface kind="header-pill" />
                  <div className="relative z-10 inline-flex items-center gap-0.5 sm:gap-1.5 max-w-full overflow-x-auto no-scrollbar">
                    {recentThree.map((n, idx) => {
                      const isCurrent = n.id === activeNote?.id;
                      return (
                        <React.Fragment key={n.id}>
                          {idx > 0 && (
                            <span className="text-[var(--ink-subtle)] text-[11px] select-none opacity-60">
                              ·
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectNote(n.id)}
                            className={`relative tactile px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-[12.5px] sm:text-[14px] whitespace-nowrap cursor-pointer ${
                              isCurrent
                                ? 'text-[var(--ink-primary)] font-semibold'
                                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] font-normal'
                            }`}
                          >
                            {isCurrent && (
                              <motion.span
                                layoutId="headerActivePill"
                                transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                                className="absolute inset-0 rounded-full bg-[var(--chip-active-bg)]"
                              />
                            )}
                            <span className="relative z-10">
                              {n.date} {n.category}
                            </span>
                          </button>
                        </React.Fragment>
                      );
                    })}

                    <div className="flex items-center gap-0.5 sm:gap-1 pl-1 sm:pl-2.5">
                      <button
                        type="button"
                        onClick={onOpenSearch}
                        title="검색 (⌘K)"
                        aria-label="검색"
                        className="tactile w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--hover-wash)] cursor-pointer"
                      >
                        <Search className="w-[15.5px] h-[15.5px] sm:w-[16.5px] sm:h-[16.5px] stroke-[1.9]" />
                      </button>
                      <button
                        type="button"
                        onClick={onCreateNote}
                        title="새 노트"
                        aria-label="새 노트"
                        className="tactile w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--hover-wash)] cursor-pointer"
                      >
                        <Plus className="w-[16px] h-[16px] sm:w-[17px] sm:h-[17px] stroke-[2]" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Desktop top-right circular Light/Dark Liquid Glass orb */}
              <div className="hidden sm:flex w-[92px] justify-end pt-1 shrink-0">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  title={themeLabel}
                  aria-label={themeLabel}
                  className="relative overflow-visible tactile w-11 h-11 rounded-full flex items-center justify-center text-[var(--ink-primary)] cursor-pointer"
                >
                  <GlassSurface kind="theme-orb" />
                  <AnimatedThemeIcon isDark={isDark} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};
