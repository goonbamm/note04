import React, { useEffect, useRef, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import type { FeedbackItem } from '../types';

interface FeedbackLensPanelProps {
  feedbacks: FeedbackItem[];
  onAdd: (text: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const EASE_DRAWER: [number, number, number, number] = [0.32, 0.72, 0, 1];

const LensBody: React.FC<{
  feedbacks: FeedbackItem[];
  onAdd: (text: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onClose?: () => void;
}> = ({ feedbacks, onAdd, onToggle, onDelete, onClose }) => {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setInput('');
  };

  return (
    <div className="relative z-10 flex flex-col h-full min-h-[360px] sm:min-h-[412px]">
      {onClose && (
        <div className="flex justify-center -mt-2 mb-3">
          <span className="w-9 h-1 rounded-full bg-[var(--ink-subtle)] opacity-50" />
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <h2 className="text-[18px] font-bold tracking-[-0.025em] text-[var(--ink-primary)]">
          피드백 렌즈
        </h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="crystal-pill w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {feedbacks.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-center text-[13.5px] leading-relaxed text-[var(--ink-muted)] px-3 break-keep">
          본문 문장을 드래그해 연결하거나
          <br />
          아래에 자기 피드백을 적어보세요.
        </div>
      ) : (
        <ul className="flex-1 space-y-3.5 overflow-y-auto no-scrollbar pr-0.5">
          <AnimatePresence initial={false}>
            {feedbacks.map((fb) => (
              <motion.li
                key={fb.id}
                layout
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.96 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                className="group flex items-start gap-3"
              >
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.86 }}
                  onClick={() => onToggle(fb.id)}
                  aria-label={fb.done ? '미완료로 변경' : '완료 표시'}
                  className={`mt-[2px] w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0 transition-colors duration-200 cursor-pointer ${
                    fb.done
                      ? 'bg-[var(--btn-solid-bg)] text-[var(--btn-solid-ink)] border border-transparent'
                      : 'border border-[var(--check-border)] bg-[var(--check-bg)] hover:border-[var(--ink-primary)]'
                  }`}
                >
                  <AnimatePresence initial={false}>
                    {fb.done && (
                      <motion.span
                        key="check"
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.5, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                        className="flex items-center justify-center"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>

                <div
                  className="tactile-subtle flex-1 min-w-0 cursor-pointer"
                  onClick={() => onToggle(fb.id)}
                >
                  {fb.quote && (
                    <div className="text-[11.5px] text-[var(--ink-muted)] truncate mb-0.5 pl-2 border-l-2 border-[var(--hairline)]">
                      “{fb.quote}”
                    </div>
                  )}
                  <span
                    className={`block text-[14.5px] leading-[1.48] tracking-[-0.015em] break-keep transition-[color,opacity] duration-200 ${
                      fb.done
                        ? 'text-[var(--ink-muted)] line-through opacity-75'
                        : 'text-[var(--ink-primary)]'
                    }`}
                  >
                    {fb.text}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onDelete(fb.id)}
                  aria-label="피드백 삭제"
                  className="tactile opacity-0 group-hover:opacity-50 hover:!opacity-100 p-0.5 text-[var(--ink-muted)] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      {/* Bottom inline input + circular crystal glass + orb */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 pt-3 flex items-center justify-between gap-2.5 w-full min-w-0"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          type="text"
          placeholder="새 피드백 입력..."
          className="min-w-0 flex-1 w-full bg-transparent text-[14px] text-[var(--ink-primary)] focus:outline-none py-1"
        />
        <button
          type="submit"
          aria-label="피드백 추가"
          className="crystal-pill w-[40px] h-[40px] rounded-full flex items-center justify-center text-[var(--ink-secondary)] shrink-0 hover:text-[var(--ink-primary)] cursor-pointer"
        >
          <Plus className="w-[18px] h-[18px] stroke-[2]" />
        </button>
      </form>
    </div>
  );
};

export const FeedbackLensPanel: React.FC<FeedbackLensPanelProps> = ({
  feedbacks,
  onAdd,
  onToggle,
  onDelete,
  mobileOpen,
  onMobileClose,
}) => {
  const slabRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = slabRef.current;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      el.style.setProperty('--gx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 85 || info.velocity.y > 360) {
      onMobileClose();
    }
  };

  return (
    <>
      {/* Desktop Tall Beveled Liquid Glass Slab */}
      <aside
        ref={slabRef}
        data-glass-lens="feedback-slab"
        className="hidden lg:block gpu-glass-shell rounded-[26px] p-7"
      >
        <LensBody
          feedbacks={feedbacks}
          onAdd={onAdd}
          onToggle={onToggle}
          onDelete={onDelete}
        />
      </aside>

      {/* Mobile Native-Feel Swipe-to-Dismiss iOS Crystal Bottom Sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            onClick={onMobileClose}
            style={{ backgroundColor: 'var(--modal-backdrop)' }}
            className="lg:hidden fixed inset-0 z-50 flex items-end justify-center p-3 backdrop-blur-[6px]"
          >
            <motion.div
              initial={{ y: '100%', opacity: 0.6 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0.6 }}
              transition={{ duration: 0.34, ease: EASE_DRAWER }}
              drag="y"
              dragConstraints={{ top: 0 }}
              dragElastic={{ top: 0.06, bottom: 0.42 }}
              onDragEnd={handleDragEnd}
              onClick={(e) => e.stopPropagation()}
              className="crystal-slab w-full max-w-[440px] rounded-[28px] p-6 touch-pan-x"
            >
              <LensBody
                feedbacks={feedbacks}
                onAdd={onAdd}
                onToggle={onToggle}
                onDelete={onDelete}
                onClose={onMobileClose}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
