import React from 'react';
import { ArrowRight, ChevronLeft, Minimize2, Moon, Plus, Search, Sun } from 'lucide-react';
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
  className = 'w-[17px] h-[17px] stroke-[1.9]',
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
 * Sticky Apple iOS 26 / macOS 26 Floating Liquid Glass Navigation Bar.
 * Content scrolls smoothly beneath the crystal-clear glass pills & circular orbs.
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
      className={`sticky top-0 z-30 w-full overflow-visible select-none ios-top-scrim transition-[padding] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        isFocus ? 'pt-3 pb-3' : isArchive ? 'pt-4 pb-4 sm:pt-7 sm:pb-5' : 'pt-3 pb-3 sm:pt-7 sm:pb-5'
      }`}
    >
      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-14 flex items-center">
        <AnimatePresence mode="wait" initial={false}>
          {isFocus ? (
            /* FOCUS MODE: Slim Centered iOS 26 Crystal Pill */
            <motion.div
              key="header-focus"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="w-full flex items-center justify-center"
            >
              <div className="relative overflow-visible h-[42px] px-4 rounded-full flex items-center gap-2.5 text-[13px] text-[var(--ink-primary)]">
                <GlassSurface kind="header-pill" />
                <span className="relative z-10 font-mono text-[var(--ink-muted)]">{activeNum}</span>
                <span className="relative z-10 text-[var(--ink-subtle)]">·</span>
                <span className="relative z-10 font-medium truncate max-w-[140px] sm:max-w-[300px]">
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
                  <span>종료</span>
                </button>
              </div>
            </motion.div>
          ) : isArchive ? (
            /* ARCHIVE HOME: iOS 26 Large Title + Floating Quick-Capture Glass Pill */
            <motion.div
              key="header-archive"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-10"
            >
              <div className="w-full sm:w-auto flex items-center justify-between">
                <button
                  type="button"
                  onClick={onToggleArchive}
                  className="tactile-subtle text-left group cursor-pointer shrink-0"
                  title="에디터로 돌아가기"
                >
                  <div className="text-[10.5px] font-mono tracking-[0.14em] text-[var(--ink-muted)] uppercase">
                    {String(notes.length).padStart(2, '0')} NOTES
                  </div>
                  <div className="text-[30px] sm:text-[40px] font-bold tracking-[-0.03em] text-[var(--ink-primary)] leading-none mt-1 group-hover:opacity-75 transition">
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

              <div className="w-full max-w-[640px] flex items-center gap-2.5">
                <div className="relative overflow-visible flex-1 h-[48px] sm:h-[54px] rounded-full flex items-center pl-5 pr-2">
                  <GlassSurface kind="header-pill" />
                  <form onSubmit={onQuickSubmit} className="relative z-10 w-full flex items-center gap-2">
                    <input
                      value={quickTitle}
                      onChange={(e) => onQuickTitleChange(e.target.value)}
                      type="text"
                      placeholder="지금 떠오른 아이디어를 바로 기록하세요..."
                      className="flex-1 min-w-0 bg-transparent text-[14.5px] sm:text-[15px] text-[var(--ink-primary)] focus:outline-none"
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
                      className="tactile w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--btn-solid-bg)] text-[var(--btn-solid-ink)] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4 stroke-[2.2]" />
                    </button>
                  </form>
                </div>
              </div>
            </motion.div>
          ) : (
            /* EDITOR VIEW: Authentic iOS 26 Single-Row Floating Liquid Glass Bar */
            <motion.div
              key="header-editor"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="w-full relative flex items-center justify-between gap-2 sm:gap-4"
            >
              {/* Mobile Left: Detached iOS 26 Circular Glass Archive/Index Button */}
              <button
                type="button"
                onClick={onToggleArchive}
                title="아카이브 목록 열기"
                aria-label="아카이브 목록 열기"
                className="sm:hidden relative overflow-visible tactile h-10 px-3 rounded-full inline-flex items-center gap-0.5 text-[var(--ink-primary)] cursor-pointer shrink-0"
              >
                <GlassSurface kind="theme-orb" />
                <ChevronLeft className="relative z-10 w-4 h-4 stroke-[2.2] -ml-0.5" />
                <span className="relative z-10 font-mono text-[13px] font-semibold tracking-tight">
                  {activeNum}
                </span>
              </button>

              {/* Desktop Left: Clean Architectural Index Number */}
              <button
                type="button"
                onClick={onToggleArchive}
                className="hidden sm:block tactile-subtle text-left group cursor-pointer shrink-0"
                title="아카이브 목록 열기"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeNum}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    className="text-[42px] font-bold tracking-[-0.04em] text-[var(--ink-primary)] leading-none group-hover:opacity-75 transition"
                  >
                    {activeNum}
                  </motion.div>
                </AnimatePresence>
                <div className="mt-1 text-[10.5px] font-mono tracking-[0.16em] text-[var(--ink-muted)] uppercase">
                  SYSTEM / NOTE
                </div>
              </button>

              {/* Center: Floating Ultra-Clear iOS 26 Liquid Glass Segmented Capsule */}
              <div className="sm:absolute sm:left-1/2 sm:-translate-x-1/2 flex-1 sm:flex-none min-w-0 flex justify-center">
                <div className="relative overflow-visible h-[40px] sm:h-[50px] px-1.5 sm:px-3.5 rounded-full inline-flex items-center max-w-full">
                  <GlassSurface kind="header-pill" />
                  <div className="relative z-10 inline-flex items-center gap-0.5 sm:gap-1 max-w-full overflow-x-auto no-scrollbar">
                    {recentThree.map((n) => {
                      const isCurrent = n.id === activeNote?.id;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => onSelectNote(n.id)}
                          className={`relative tactile px-2.5 sm:px-3.5 py-1.5 sm:py-1.5 rounded-full text-[12px] sm:text-[13.5px] whitespace-nowrap cursor-pointer ${
                            isCurrent
                              ? 'text-[var(--ink-primary)] font-semibold'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] font-medium'
                          }`}
                        >
                          {isCurrent && (
                            <motion.span
                              layoutId="headerActivePill"
                              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                              style={{
                                background: 'var(--glass-capsule-active)',
                                boxShadow: 'var(--glass-capsule-shadow)',
                              }}
                              className="absolute inset-0 rounded-full"
                            />
                          )}
                          <span className="relative z-10">
                            <span className="hidden sm:inline">{n.date} </span>
                            {n.category}
                          </span>
                        </button>
                      );
                    })}

                    {/* Desktop-only Search + New Note inside top capsule (mobile uses signature bottom dock!) */}
                    <div className="hidden sm:flex items-center gap-0.5 pl-1.5 ml-1 border-l border-[var(--hairline)]">
                      <button
                        type="button"
                        onClick={onOpenSearch}
                        title="검색 (⌘K)"
                        aria-label="검색"
                        className="tactile w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--hover-wash)] cursor-pointer"
                      >
                        <Search className="w-[16px] h-[16px] stroke-[1.9]" />
                      </button>
                      <button
                        type="button"
                        onClick={onCreateNote}
                        title="새 노트"
                        aria-label="새 노트"
                        className="tactile w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--hover-wash)] cursor-pointer"
                      >
                        <Plus className="w-[16.5px] h-[16.5px] stroke-[2]" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Detached Circular Liquid Glass Light / Dark Theme Orb */}
              <div className="sm:w-[92px] flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  title={themeLabel}
                  aria-label={themeLabel}
                  className="relative overflow-visible tactile w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[var(--ink-primary)] cursor-pointer"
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
