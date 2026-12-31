import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Link2, Maximize2, MessageSquareText, Plus, Search, Trash2 } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import type { AppView, IdeaNote, NoteCategory } from './types';
import {
  GlassSurface,
  PureDotGlassStage,
  liquidGlassEngine,
  type ThemeMode,
} from './components/PureDotGlassStage';
import { KineticGlassHeader } from './components/KineticGlassHeader';
import { FeedbackLensPanel } from './components/FeedbackLensPanel';
import { SearchOverlay } from './components/SearchOverlay';

const CATEGORIES: NoteCategory[] = ['기획', '방향성', '피드백', '메모'];
const STORAGE_KEY = 'note04_concept4_v3';
const THEME_STORAGE_KEY = 'note04_theme_mode_v1';

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

const SEED_NOTES: IdeaNote[] = [
  {
    id: 'note-4',
    number: 4,
    date: '12.29',
    category: '기획',
    tags: ['기획', '방향성'],
    title: '핵심 기획 초안 — 스스로 설계하기',
    sections: [
      {
        id: 'sec-4-1',
        heading: '방향의 기준점 세우기',
        body: '목표를 구체화하고 본질적인 가치에 집중하기. AI에게 실행을 맡기기 전에, 내가 세우고 싶은 기획의 뼈대와 감각의 기준점을 순백의 페이지 위에 먼저 또렷하게 정리한다.',
      },
      {
        id: 'sec-4-2',
        heading: '불필요한 기능 덜어내기',
        body: '과도한 요소를 배제하고 핵심 경험에만 집중하기. 복잡한 툴바와 시각적 소음을 걷어내고, 여백과 살아 있는 타이포그래피만으로 생각의 해상도를 높인다.',
      },
    ],
    feedbacks: [
      { id: 'fb-4-1', text: '핵심 가치와 우선순위 정의', done: true },
      { id: 'fb-4-2', text: '불필요한 인터랙션 최소화', done: false },
      { id: 'fb-4-3', text: '직관적이고 명확한 흐름 유지', done: false },
      { id: 'fb-4-4', text: '지속 가능한 설계 구조 검토', done: false },
    ],
    updatedAt: Date.now(),
  },
  {
    id: 'note-3',
    number: 3,
    date: '12.27',
    category: '방향성',
    tags: ['방향성'],
    title: 'AI 의존을 줄이는 설계 루틴',
    sections: [
      {
        id: 'sec-3-1',
        heading: '첫 15분은 백지에서 출발하기',
        body: '프롬프트를 열기 전, 내 머릿속의 1차 가설 세 줄을 먼저 이 노트에 적는다. 거친 문장이어도 스스로 세운 기준이 있어야 피드백의 해상도가 높아진다.',
      },
      {
        id: 'sec-3-2',
        heading: '한 문장 방향성으로 압축하기',
        body: '흩어진 영감을 핵심 방향 1문장과 스스로 던지는 반론 2개로 압축해 두면 실행 단계에서 흔들리지 않는다.',
      },
    ],
    feedbacks: [
      { id: 'fb-3-1', text: '초안과 피드백을 한 시야에서 비교하기', done: true },
      { id: 'fb-3-2', text: '주간 아카이브 회고 루틴 점검', done: false },
    ],
    updatedAt: Date.now() - 86400000 * 2,
  },
  {
    id: 'note-2',
    number: 2,
    date: '12.24',
    category: '피드백',
    tags: ['피드백'],
    title: '온보딩 흐름 사용자 피드백',
    sections: [
      {
        id: 'sec-2-1',
        heading: '첫인상에서 느껴지는 미감의 기준',
        body: '기존 메모 앱과 가장 크게 갈리는 지점은 기능 개수가 아니라 타이포그래피와 여백, 그리고 과하지 않게 살아 있는 유리 질감의 절제다.',
      },
    ],
    feedbacks: [{ id: 'fb-2-1', text: '진입 후 3초 안에 바로 타이핑 가능할 것', done: true }],
    updatedAt: Date.now() - 86400000 * 5,
  },
  {
    id: 'note-1',
    number: 1,
    date: '12.19',
    category: '메모',
    tags: ['메모'],
    title: '좋은 도구의 미학에 대하여',
    sections: [
      {
        id: 'sec-1-1',
        heading: '디자이너 포트폴리오 같은 기록 공간',
        body: '매일 열어보는 도구가 아름다우면 생각을 적는 행위 자체가 즐거워진다. 쌓여가는 메모가 정교하게 큐레이션된 내 생각의 아카이브로 남아야 한다.',
      },
    ],
    feedbacks: [{ id: 'fb-1-1', text: '번호 체계(01, 02, 03) 자동 증가 유지', done: true }],
    updatedAt: Date.now() - 86400000 * 10,
  },
];

function readLocalNotes(): IdeaNote[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return SEED_NOTES;
}

function writeLocalNotes(list: IdeaNote[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

function formatToday(): string {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function autoResize(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}

function buildMarkdown(note: IdeaNote): string {
  const num = String(note.number).padStart(2, '0');
  const body = note.sections
    .map((s, i) => `## ${String(i + 1).padStart(2, '0')} / ${s.heading}\n\n${s.body}`)
    .join('\n\n');
  const fb =
    note.feedbacks.length > 0
      ? `\n\n---\n\n### 피드백 렌즈\n\n` +
        note.feedbacks
          .map((f) => `- [${f.done ? 'x' : ' '}] ${f.quote ? `“${f.quote}” — ` : ''}${f.text}`)
          .join('\n')
      : '';
  return `# ${num}. ${note.title}\n\n> ${note.date} · ${note.category}\n\n${body}${fb}\n`;
}

export default function App() {
  const [notes, setNotes] = useState<IdeaNote[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const useApiRef = useRef(false);

  const [view, setView] = useState<AppView>('editor');
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [filter, setFilter] = useState<'전체' | NoteCategory>('전체');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [quickTitle, setQuickTitle] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileFeedbackOpen, setMobileFeedbackOpen] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState('');
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  const impulseRef = useRef(0);
  const saveTimerRef = useRef<number | null>(null);

  const pulse = useCallback((amount = 0.65) => {
    impulseRef.current = Math.min(2.2, impulseRef.current + amount);
    liquidGlassEngine.pulse(amount);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) {
      meta.content = theme === 'dark' ? '#000000' : '#FFFFFF';
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    pulse(0.9);
  }, [pulse]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const isLocalServer =
          window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        if (isLocalServer && window.location.protocol.startsWith('http')) {
          const res = await fetch('/api/notes');
          if (res.ok) {
            const data = await res.json();
            if (mounted && Array.isArray(data.notes) && data.notes.length > 0) {
              useApiRef.current = true;
              setNotes(data.notes);
              setActiveNoteId(data.notes[0].id);
              setLoading(false);
              return;
            }
          }
        }
      } catch {
        // fallback to localStorage
      }
      if (mounted) {
        useApiRef.current = false;
        const local = readLocalNotes();
        setNotes(local);
        if (local[0]) setActiveNoteId(local[0].id);
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileFeedbackOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onSelection = () => {
      const txt = (window.getSelection()?.toString() || '').trim();
      setSelectedQuote(txt.length >= 2 && txt.length <= 120 ? txt : '');
    };
    document.addEventListener('selectionchange', onSelection);
    return () => document.removeEventListener('selectionchange', onSelection);
  }, []);

  useEffect(() => {
    const onResize = () => {
      document.querySelectorAll<HTMLTextAreaElement>('textarea.paper-textarea').forEach(autoResize);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) || notes[0] || null,
    [notes, activeNoteId]
  );

  const persistNote = useCallback((updated: IdeaNote, allNotes: IdeaNote[]) => {
    setSaveState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      if (!useApiRef.current) {
        writeLocalNotes(allNotes);
        setSaveState('saved');
        return;
      }
      try {
        await fetch(`/api/notes/${encodeURIComponent(updated.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updated),
        });
      } catch {
        writeLocalNotes(allNotes);
      } finally {
        setSaveState('saved');
      }
    }, 320);
  }, []);

  const updateActiveNote = useCallback(
    (updater: (note: IdeaNote) => IdeaNote) => {
      if (!activeNote) return;
      pulse(0.32);
      const nextNote = { ...updater(activeNote), updatedAt: Date.now() };
      setNotes((prev) => {
        const nextList = prev.map((n) => (n.id === nextNote.id ? nextNote : n));
        persistNote(nextNote, nextList);
        return nextList;
      });
    },
    [activeNote, persistNote, pulse]
  );

  const createNote = async (titleInput?: string, category: NoteCategory = '기획') => {
    pulse(1.0);
    const title = titleInput?.trim() || '새로운 아이디어 초안';
    if (useApiRef.current) {
      try {
        const res = await fetch('/api/notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, category }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.note) {
            setNotes((prev) => [data.note, ...prev]);
            setActiveNoteId(data.note.id);
            setView('editor');
            return;
          }
        }
      } catch {
        // fall through
      }
    }
    const maxNum = notes.reduce((acc, n) => Math.max(acc, n.number || 0), 0);
    const newNote: IdeaNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      number: maxNum + 1,
      date: formatToday(),
      category,
      tags: [category],
      title,
      sections: [
        { id: `sec-${Date.now()}-1`, heading: '핵심 가설', body: '' },
        { id: `sec-${Date.now()}-2`, heading: '방향성 메모', body: '' },
      ],
      feedbacks: [],
      updatedAt: Date.now(),
    };
    setNotes((prev) => {
      const nextList = [newNote, ...prev];
      writeLocalNotes(nextList);
      return nextList;
    });
    setActiveNoteId(newNote.id);
    setView('editor');
  };

  const deleteNote = async (id: string) => {
    if (notes.length <= 1) return;
    pulse(0.7);
    if (useApiRef.current) {
      try {
        await fetch(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' });
      } catch {
        // continue
      }
    }
    setNotes((prev) => {
      const filtered = prev.filter((n) => n.id !== id);
      writeLocalNotes(filtered);
      if (activeNoteId === id && filtered[0]) setActiveNoteId(filtered[0].id);
      return filtered;
    });
  };

  const handleCopyMarkdown = async () => {
    if (!activeNote) return;
    const md = buildMarkdown(activeNote);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 1600);
    } catch {
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `NOTE_${String(activeNote.number).padStart(2, '0')}.md`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = quickTitle.trim();
    if (!t) return;
    setQuickTitle('');
    await createNote(t, filter === '전체' ? '기획' : filter);
  };

  const handleSendQuoteToFeedback = () => {
    if (!selectedQuote) return;
    const q = selectedQuote;
    updateActiveNote((n) => ({
      ...n,
      feedbacks: [
        {
          id: `fb-${Date.now()}`,
          text: '이 방향이 핵심 목적에 맞는지 재검토',
          quote: q,
          done: false,
        },
        ...n.feedbacks,
      ],
    }));
    setSelectedQuote('');
    window.getSelection()?.removeAllRanges();
    if (window.innerWidth < 1024) setMobileFeedbackOpen(true);
  };

  const filteredNotes = useMemo(() => {
    const base = filter === '전체' ? [...notes] : notes.filter((n) => n.category === filter);
    base.sort((a, b) => (sortOrder === 'newest' ? b.number - a.number : a.number - b.number));
    return base;
  }, [notes, filter, sortOrder]);

  const charCount = useMemo(() => {
    if (!activeNote) return 0;
    return (
      activeNote.title + activeNote.sections.map((s) => s.heading + s.body).join('')
    ).replace(/\s+/g, '').length;
  }, [activeNote]);

  const isFocus = view === 'focus';
  const isArchive = view === 'archive';

  const easeOut: [number, number, number, number] = [0.23, 1, 0.32, 1];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full relative text-[var(--ink-primary)] flex flex-col">
        {/* CLEAN DOT-FREE ARCHITECTURAL AMBIENT LIGHT (lets transparent glass truly glow & refract!) */}
        {/* Shared DOM-Locked WebGL2 3D Refractive Liquid Glass Controller (0px Scroll Drift!) */}
        <PureDotGlassStage
          theme={theme}
          motionKey={`${view}-${activeNote?.id ?? 'none'}`}
        />

        {/* TOP PURE TRANSPARENT HEADER WITH 1-TAP LIGHT / DARK THEME SWITCH */}
        <KineticGlassHeader
          view={view}
          theme={theme}
          notes={notes}
          activeNote={activeNote}
          quickTitle={quickTitle}
          onQuickTitleChange={(v) => {
            setQuickTitle(v);
            pulse(0.18);
          }}
          onQuickSubmit={handleQuickSubmit}
          onSelectNote={(id) => {
            setActiveNoteId(id);
            setView('editor');
            pulse(0.75);
          }}
          onToggleArchive={() => {
            setView(isArchive ? 'editor' : 'archive');
            pulse(0.8);
          }}
          onToggleTheme={toggleTheme}
          onOpenSearch={() => setSearchOpen(true)}
          onCreateNote={() => createNote()}
          onExitFocus={() => {
            setView('editor');
            pulse(0.75);
          }}
        />

        {/* PURE TRANSPARENT EDITORIAL STAGE — DOM-LOCKED LIGHT / DARK LIQUID GLASS */}
        <main className="relative z-10 flex-1 w-full bg-transparent">
          {loading ? (
            <div className="max-w-[1200px] mx-auto px-6 sm:px-14 py-20 text-sm text-[var(--ink-muted)]">
              불러오는 중...
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              {isArchive ? (
                /* ================= ARCHIVE HOME ================= */
                <motion.section
                  key="archive-view"
                  initial={{ opacity: 0, y: 10, scale: 0.99, filter: 'blur(3px)' }}
                  animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -6, scale: 0.992, filter: 'blur(2px)' }}
                  transition={{ duration: 0.25, ease: easeOut }}
                  className="max-w-[1200px] mx-auto px-6 sm:px-14 pt-2 sm:pt-4 pb-20"
                >
                  {/* Editorial Filter Tabs + Sort */}
                  <div className="flex items-center justify-between gap-4 border-b border-[var(--hairline)]">
                    <div className="flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar">
                      {(['전체', ...CATEGORIES] as const).map((cat) => {
                        const active = filter === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setFilter(cat);
                              pulse(0.4);
                            }}
                            className={`tactile pb-3.5 text-[15px] whitespace-nowrap relative cursor-pointer ${
                              active
                                ? 'text-[var(--ink-primary)] font-bold'
                                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] font-normal'
                            }`}
                          >
                            {cat}
                            {active && (
                              <motion.span
                                layoutId="archiveTabUnderline"
                                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                                className="absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--ink-primary)]"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'));
                        pulse(0.35);
                      }}
                      className="tactile pb-3.5 text-[13.5px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] whitespace-nowrap cursor-pointer"
                    >
                      {sortOrder === 'newest' ? '최신순 ⌄' : '오래된순 ⌃'}
                    </button>
                  </div>

                  {/* Swiss Typographic Portfolio Index — Floating Liquid Glass Rows */}
                  <div className="mt-6 space-y-3">
                    {filteredNotes.length === 0 ? (
                      <div className="py-16 text-center text-[14.5px] text-[var(--ink-muted)]">
                        이 분류에 기록된 아이디어가 없습니다. 상단 입력창에서 바로 시작해 보세요.
                      </div>
                    ) : (
                      filteredNotes.map((n, idx) => (
                        <motion.div
                          key={n.id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.24,
                            delay: Math.min(idx * 0.032, 0.16),
                            ease: easeOut,
                          }}
                          onClick={() => {
                            setActiveNoteId(n.id);
                            setView('editor');
                            pulse(0.75);
                          }}
                          className="archive-row relative overflow-visible rounded-[18px] group px-5 sm:px-6 py-5 flex items-center justify-between gap-4 cursor-pointer"
                        >
                          <GlassSurface kind="archive-row" />
                          <div className="relative z-10 flex items-center gap-5 sm:gap-7 min-w-0">
                            <span className="font-mono text-[14px] text-[var(--ink-muted)] shrink-0">
                              {String(n.number).padStart(2, '0')}
                            </span>
                            <div className="text-[17px] sm:text-[18.5px] font-semibold text-[var(--ink-primary)] truncate korean-display">
                              {n.title}
                            </div>
                          </div>

                          <div className="relative z-10 flex items-center gap-4 shrink-0 text-right">
                            <div className="flex flex-col items-end">
                              <div className="flex items-center gap-3 text-[13.5px] text-[var(--ink-secondary)]">
                                <span>[{n.category}]</span>
                                <span className="font-mono text-[var(--ink-muted)]">{n.date}</span>
                              </div>
                              {n.feedbacks.length > 0 && (
                                <span className="text-[11.5px] text-[var(--ink-muted)] mt-0.5">
                                  피드백 {n.feedbacks.length}
                                </span>
                              )}
                            </div>
                            {notes.length > 1 && (
                              <button
                                type="button"
                                aria-label="노트 삭제"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteNote(n.id);
                                }}
                                className="tactile opacity-0 group-hover:opacity-55 hover:!opacity-100 p-1.5 text-[var(--ink-muted)] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </motion.div>
                      ))
                    )}
                  </div>
                </motion.section>
              ) : (
                /* ================= EDITOR & FOCUS VIEW ================= */
                activeNote && (
                  <motion.section
                    key={`${view}-${activeNote.id}`}
                    initial={{ opacity: 0, y: 10, scale: 0.988, filter: 'blur(3px)' }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -6, scale: 0.992, filter: 'blur(2px)' }}
                    transition={{ duration: 0.25, ease: easeOut }}
                    className={`max-w-[1200px] mx-auto px-5 sm:px-14 pt-3 sm:pt-3 pb-32 sm:pb-14 ${
                      isFocus ? 'max-w-[780px]' : ''
                    }`}
                  >
                    <div
                      className={
                        isFocus
                          ? 'block'
                          : 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_336px] gap-8 lg:gap-12 items-start'
                      }
                    >
                      {/* APPLE iOS 26 NOTES CANVAS (Open edge-to-edge on iPhone, crystal glass slab on Desktop!) */}
                      <article className="relative overflow-visible rounded-[26px] px-1 py-2 lg:p-8 min-w-0">
                        <GlassSurface kind="editor-slab" desktopOnly />
                        <div className="relative z-10">
                          {/* Title + Sliding Minimal Inline Category Tags */}
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                            <input
                              value={activeNote.title}
                              onChange={(e) =>
                                updateActiveNote((n) => ({ ...n, title: e.target.value }))
                              }
                              placeholder="아이디어 제목을 입력하세요"
                              className="korean-display flex-1 min-w-0 text-[26px] sm:text-[32px] font-bold text-[var(--ink-primary)] bg-transparent focus:outline-none"
                            />
                            <div className="flex items-center gap-1 shrink-0">
                              {CATEGORIES.map((cat) => {
                                const selected = activeNote.category === cat;
                                return (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() =>
                                      updateActiveNote((n) => ({
                                        ...n,
                                        category: cat,
                                        tags: [cat],
                                      }))
                                    }
                                    className={`tactile relative text-[12px] px-2.5 py-1 rounded-[7px] cursor-pointer ${
                                      selected
                                        ? 'text-[var(--ink-primary)] font-semibold'
                                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                                    }`}
                                  >
                                    {selected && (
                                      <motion.span
                                        layoutId="editorCategoryChip"
                                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                                        className="absolute inset-0 rounded-[7px] bg-[var(--chip-active-bg)]"
                                      />
                                    )}
                                    <span className="relative z-10">{cat}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Razor-Thin Editorial Hairline */}
                          <div className="mt-5 mb-8 h-[1px] w-full bg-[var(--hairline)]" />

                          {/* Numbered Thought Blocks (01 / Heading + Open Borderless Prose) */}
                          <div className="space-y-8">
                            <AnimatePresence initial={false}>
                              {activeNote.sections.map((sec, idx) => {
                                const showFloatingBar =
                                  selectedQuote.length > 0 && activeSectionId === sec.id;
                                return (
                                  <motion.div
                                    key={sec.id}
                                    layout
                                    initial={{ opacity: 0, y: 10, scale: 0.985 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -6, scale: 0.985 }}
                                    transition={{ duration: 0.22, ease: easeOut }}
                                    className="group relative"
                                  >
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-2 mb-2.5">
                                      <span className="font-mono text-[19px] sm:text-[21px] font-bold text-[var(--ink-primary)] tracking-tight">
                                        {String(idx + 1).padStart(2, '0')}
                                      </span>
                                      <span className="text-[19px] sm:text-[21px] font-light text-[var(--ink-subtle)] select-none">
                                        /
                                      </span>
                                      <input
                                        value={sec.heading}
                                        onFocus={() => setActiveSectionId(sec.id)}
                                        onChange={(e) =>
                                          updateActiveNote((n) => ({
                                            ...n,
                                            sections: n.sections.map((s) =>
                                              s.id === sec.id ? { ...s, heading: e.target.value } : s
                                            ),
                                          }))
                                        }
                                        placeholder="생각의 핵심 소제목"
                                        className="flex-1 min-w-[180px] text-[19px] sm:text-[21px] font-bold tracking-[-0.025em] text-[var(--ink-primary)] bg-transparent focus:outline-none"
                                      />

                                      {/* Selection Floating Crystal Micro-Toolbar */}
                                      <AnimatePresence>
                                        {showFloatingBar && (
                                          <motion.div
                                            initial={{ opacity: 0, y: 4, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 4, scale: 0.95 }}
                                            transition={{ duration: 0.16, ease: easeOut }}
                                            className="crystal-pill rounded-full px-2.5 py-1 flex items-center gap-1 text-[12.5px] text-[var(--ink-primary)]"
                                          >
                                            <button
                                              type="button"
                                              onMouseDown={(e) => {
                                                e.preventDefault();
                                                handleSendQuoteToFeedback();
                                              }}
                                              className="px-2 py-0.5 rounded-full hover:bg-[var(--hover-wash)] font-medium flex items-center gap-1.5 cursor-pointer"
                                            >
                                              <Link2 className="w-3.5 h-3.5" />
                                              <span>피드백 연결</span>
                                            </button>
                                          </motion.div>
                                        )}
                                      </AnimatePresence>

                                      {activeNote.sections.length > 1 && (
                                        <button
                                          type="button"
                                          aria-label="섹션 삭제"
                                          onClick={() =>
                                            updateActiveNote((n) => ({
                                              ...n,
                                              sections: n.sections.filter((s) => s.id !== sec.id),
                                            }))
                                          }
                                          className="tactile opacity-0 group-hover:opacity-45 hover:!opacity-100 p-1 text-[var(--ink-muted)] cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>

                                    <textarea
                                      ref={autoResize}
                                      rows={2}
                                      value={sec.body}
                                      onFocus={() => setActiveSectionId(sec.id)}
                                      onChange={(e) => {
                                        autoResize(e.target);
                                        updateActiveNote((n) => ({
                                          ...n,
                                          sections: n.sections.map((s) =>
                                            s.id === sec.id ? { ...s, body: e.target.value } : s
                                          ),
                                        }));
                                      }}
                                      placeholder="여기에 생각의 흐름을 적어보세요..."
                                      className="paper-textarea korean-body text-[15.5px] text-[var(--ink-secondary)] pl-[42px] sm:pl-[48px]"
                                    />
                                  </motion.div>
                                );
                              })}
                            </AnimatePresence>

                            {/* Subtle Add Section Trigger */}
                            <div className="pl-[42px] sm:pl-[48px] pt-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateActiveNote((n) => ({
                                    ...n,
                                    sections: [
                                      ...n.sections,
                                      {
                                        id: `sec-${Date.now()}`,
                                        heading: '새로운 생각 단계',
                                        body: '',
                                      },
                                    ],
                                  }))
                                }
                                className="tactile text-[13px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>섹션 추가</span>
                              </button>
                            </div>
                          </div>

                          {/* Whisper-Quiet Editorial Footer */}
                          <div className="mt-8 sm:mt-12 pt-3 flex flex-wrap items-center justify-between gap-4 text-[13px] text-[var(--ink-muted)]">
                            <div className="flex flex-wrap items-center gap-2">
                              <span>{saveState === 'saving' ? '저장 중...' : '저장됨'}</span>
                              <span>·</span>
                              <span className="font-mono">{charCount}자</span>
                              <span>·</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setView(isFocus ? 'editor' : 'focus');
                                  pulse(0.85);
                                }}
                                className="tactile hover:text-[var(--ink-primary)] cursor-pointer"
                              >
                                {isFocus ? '기본 보기' : '집중 모드'}
                              </button>
                              <span>·</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setView('archive');
                                  pulse(0.75);
                                }}
                                className="tactile hover:text-[var(--ink-primary)] cursor-pointer"
                              >
                                아카이브
                              </button>
                              <span>·</span>
                              <button
                                type="button"
                                onClick={handleCopyMarkdown}
                                className="tactile hover:text-[var(--ink-primary)] inline-flex items-center gap-1 cursor-pointer"
                              >
                                {copiedToast && <Check className="w-3.5 h-3.5" />}
                                <span>{copiedToast ? '마크다운 복사됨' : '마크다운 복사'}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>

                      {/* RIGHT FLOATING BEVELED LIQUID GLASS FEEDBACK LENS */}
                      {!isFocus && (
                        <FeedbackLensPanel
                          feedbacks={activeNote.feedbacks}
                          onAdd={(text) =>
                            updateActiveNote((n) => ({
                              ...n,
                              feedbacks: [...n.feedbacks, { id: `fb-${Date.now()}`, text, done: false }],
                            }))
                          }
                          onToggle={(id) =>
                            updateActiveNote((n) => ({
                              ...n,
                              feedbacks: n.feedbacks.map((f) =>
                                f.id === id ? { ...f, done: !f.done } : f
                              ),
                            }))
                          }
                          onDelete={(id) =>
                            updateActiveNote((n) => ({
                              ...n,
                              feedbacks: n.feedbacks.filter((f) => f.id !== id),
                            }))
                          }
                          mobileOpen={mobileFeedbackOpen}
                          onMobileClose={() => setMobileFeedbackOpen(false)}
                        />
                      )}
                    </div>
                  </motion.section>
                )
              )}
            </AnimatePresence>
          )}
        </main>

        {/* Signature Apple iOS 26 Mobile Floating Liquid Glass Bottom Dock + Detached Circular Compose Button */}
        {!loading && !isArchive && !isFocus && activeNote && (
          <div className="lg:hidden fixed bottom-5 inset-x-4 z-30 flex items-center justify-between gap-3 max-w-[440px] mx-auto pointer-events-none">
            {/* Floating Clear Liquid Glass Action Capsule */}
            <div className="pointer-events-auto relative overflow-visible h-[50px] px-2 rounded-full flex items-center gap-1">
              <GlassSurface kind="mobile-dock" />
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="검색"
                className="relative z-10 tactile h-9 px-3 rounded-full flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--hover-wash)] cursor-pointer"
              >
                <Search className="w-[15.5px] h-[15.5px] stroke-[2]" />
                <span>검색</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setView('focus');
                  pulse(0.8);
                }}
                aria-label="집중 모드"
                className="relative z-10 tactile h-9 px-3 rounded-full flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--hover-wash)] cursor-pointer"
              >
                <Maximize2 className="w-[14.5px] h-[14.5px] stroke-[2]" />
                <span>집중</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileFeedbackOpen(true)}
                className="relative z-10 tactile h-9 px-3.5 rounded-full flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-primary)] cursor-pointer"
                style={{
                  background: 'var(--glass-capsule-active)',
                  boxShadow: 'var(--glass-capsule-shadow)',
                }}
              >
                <MessageSquareText className="w-[14.5px] h-[14.5px] stroke-[2]" />
                <span>피드백</span>
                <span className="font-mono text-[11.5px] text-[var(--ink-muted)]">
                  {activeNote.feedbacks.length}
                </span>
              </button>
            </div>

            {/* Detached Circular Liquid Glass New Note Orb */}
            <button
              type="button"
              onClick={() => createNote()}
              aria-label="새 노트"
              className="pointer-events-auto relative overflow-visible tactile w-[50px] h-[50px] rounded-full flex items-center justify-center text-[var(--ink-primary)] cursor-pointer shrink-0"
            >
              <GlassSurface kind="mobile-fab" />
              <Plus className="relative z-10 w-[21px] h-[21px] stroke-[2.1]" />
            </button>
          </div>
        )}

        {/* ⌘K BEVELED CRYSTAL SEARCH OVERLAY */}
        <SearchOverlay
          open={searchOpen}
          notes={notes}
          onClose={() => setSearchOpen(false)}
          onSelect={(id) => {
            setActiveNoteId(id);
            setView('editor');
            pulse(0.75);
          }}
        />
      </div>
    </MotionConfig>
  );
}
