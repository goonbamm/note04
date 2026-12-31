import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { IdeaNote } from '../types';

interface SearchOverlayProps {
  open: boolean;
  notes: IdeaNote[];
  onClose: () => void;
  onSelect: (id: string) => void;
}

export const SearchOverlay: React.FC<SearchOverlayProps> = ({ open, notes, onClose, onSelect }) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter((n) =>
      [n.title, n.category, ...n.sections.map((s) => `${s.heading} ${s.body}`), ...n.feedbacks.map((f) => f.text)]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [notes, query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/18 backdrop-blur-[4px]"
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="crystal-slab w-full max-w-[560px] rounded-[26px] p-5"
          >
            <div className="relative z-10 glass-ink">
              <div className="flex items-center gap-3 pb-3.5 border-b border-black/10">
                <Search className="w-4 h-4 text-[#7c8391] shrink-0" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="아이디어 제목, 본문, 피드백 검색..."
                  className="flex-1 bg-transparent text-[15px] text-[#0d0e11] placeholder-[#8b92a0] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="닫기"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[#7c8391] hover:text-[#0d0e11] transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-2 max-h-[340px] overflow-y-auto no-scrollbar divide-y divide-black/[0.06]">
                {results.length === 0 ? (
                  <div className="py-10 text-center text-[13px] text-[#7c8391]">
                    일치하는 아이디어가 없습니다.
                  </div>
                ) : (
                  results.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        onSelect(n.id);
                        onClose();
                      }}
                      className="w-full text-left py-3.5 px-2.5 flex items-center justify-between gap-4 hover:bg-black/[0.035] rounded-xl transition cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="font-mono text-xs text-[#8a919e] shrink-0">
                          {String(n.number).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[15px] font-semibold text-[#0d0e11] truncate korean-display">
                            {n.title}
                          </div>
                          <div className="text-[12.5px] text-[#6d7482] truncate mt-0.5">
                            {n.sections[0]?.body || n.sections[0]?.heading || '내용 없음'}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs text-[#6d7482] font-mono shrink-0">
                        [{n.category}] {n.date}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
