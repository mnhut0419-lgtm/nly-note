import { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Pin,
  FolderPlus,
  Pencil,
  CheckSquare,
  Image as ImageIcon,
  FileText,
  X,
} from 'lucide-react';
import type { Note, NoteCategory } from '../types';
import { formatRelativeTime, getChecklistStats, stripHtmlToSnippet } from '../lib/format';
import { NoteEditor } from './NoteEditor';

interface NotesViewProps {
  userId: string;
  notes: Note[];
  categories: NoteCategory[];
  selectedCategoryId: string | null;
  onSelectCategory: (catId: string | null) => void;
  activeNoteId: string | null;
  onSelectNote: (noteId: string | null) => void;
  onCreateNote: (categoryId: string | null) => Promise<void>;
  onUpdateNote: (
    noteId: string,
    patch: Partial<Pick<Note, 'title' | 'content' | 'category_id' | 'tags' | 'is_pinned' | 'images'>>
  ) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
  onOpenNewCategory: () => void;
  onOpenEditCategory: (cat: NoteCategory) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function NotesView({
  userId,
  notes,
  categories,
  selectedCategoryId,
  onSelectCategory,
  activeNoteId,
  onSelectNote,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  onOpenNewCategory,
  onOpenEditCategory,
  onNotify,
}: NotesViewProps) {
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const n of notes) {
      for (const t of n.tags ?? []) {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([tag]) => tag);
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => {
        if (selectedCategoryId === 'pinned' && !n.is_pinned) return false;
        if (selectedCategoryId && selectedCategoryId !== 'pinned' && n.category_id !== selectedCategoryId) {
          return false;
        }
        if (selectedTag && !(n.tags ?? []).includes(selectedTag)) return false;
        if (q) {
          const hay = `${n.title} ${stripHtmlToSnippet(n.content, 500)} ${(n.tags ?? []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      });
  }, [notes, selectedCategoryId, selectedTag, search]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) ?? null,
    [notes, activeNoteId]
  );

  const createInCurrentCategory = () =>
    onCreateNote(selectedCategoryId && selectedCategoryId !== 'pinned' ? selectedCategoryId : null);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 lg:py-6 h-full flex flex-col">
      {/* Compact Native Top Controls */}
      <div className="space-y-3 mb-3.5 shrink-0">
        {/* Desktop Header */}
        <div className="hidden lg:flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Ghi chú</h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              {filteredNotes.length} ghi chú · {categories.length} mục
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenNewCategory}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/[0.08] bg-[#14171F] hover:bg-[#1B1F2A] text-xs font-semibold text-zinc-200 cursor-pointer"
            >
              <FolderPlus className="w-4 h-4 text-indigo-400" />
              <span>Mục mới</span>
            </button>
            <button
              type="button"
              onClick={createInCurrentCategory}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Ghi chú mới</span>
            </button>
          </div>
        </div>

        {/* Search + Mobile Primary Actions Row */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm ghi chú, nội dung, #tag..."
              className="w-full h-11 rounded-2xl border border-white/[0.09] bg-[#141720] pl-10 pr-10 text-base lg:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/70"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenNewCategory}
            title="Tạo mục ghi chú mới"
            className="lg:hidden w-11 h-11 rounded-2xl border border-white/[0.09] bg-[#141720] text-indigo-300 flex items-center justify-center shrink-0 active:scale-95"
          >
            <FolderPlus className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={createInCurrentCategory}
            title="Tạo ghi chú mới"
            className="lg:hidden w-11 h-11 rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/25 flex items-center justify-center shrink-0 active:scale-95"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Horizontal Category Chips */}
        <div className="-mx-4 px-4 lg:mx-0 lg:px-0 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            className={`h-9 px-3.5 rounded-xl text-xs font-semibold shrink-0 transition-all cursor-pointer ${
              selectedCategoryId === null
                ? 'bg-white text-zinc-950'
                : 'bg-[#141720] text-zinc-300 border border-white/[0.08]'
            }`}
          >
            Tất cả ({notes.length})
          </button>

          <button
            type="button"
            onClick={() => onSelectCategory('pinned')}
            className={`h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold shrink-0 transition-all cursor-pointer ${
              selectedCategoryId === 'pinned'
                ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                : 'bg-[#141720] text-zinc-300 border border-white/[0.08]'
            }`}
          >
            <Pin className="w-3.5 h-3.5" />
            <span>Ghim ({notes.filter((n) => n.is_pinned).length})</span>
          </button>

          {categories.map((cat) => {
            const count = notes.filter((n) => n.category_id === cat.id).length;
            const active = selectedCategoryId === cat.id;
            return (
              <div key={cat.id} className="inline-flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'rounded-l-xl bg-indigo-500/20 text-indigo-200 border border-indigo-500/40 border-r-0'
                      : 'rounded-xl bg-[#141720] text-zinc-200 border border-white/[0.08]'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span>{cat.name}</span>
                  <span className="text-zinc-500 font-normal">({count})</span>
                </button>
                {active && (
                  <button
                    type="button"
                    onClick={() => onOpenEditCategory(cat)}
                    title={`Đổi tên hoặc sửa mục "${cat.name}"`}
                    className="h-9 px-2.5 rounded-r-xl bg-indigo-500/25 text-indigo-200 hover:text-white border border-indigo-500/40 border-l-white/10 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Optional Tags Row */}
        {allTags.length > 0 && (
          <div className="-mx-4 px-4 lg:mx-0 lg:px-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {selectedTag && (
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className="h-7 px-3 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30 shrink-0 cursor-pointer"
              >
                Bỏ #{selectedTag} ×
              </button>
            )}
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                className={`h-7 px-3 rounded-full text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                  selectedTag === tag
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white/[0.05] text-zinc-400 hover:text-zinc-200 border border-white/[0.07]'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Master-Detail Area */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Notes List */}
        <div className="lg:col-span-4 app-scroll pr-0.5 space-y-2.5 pb-4">
          {filteredNotes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.1] bg-[#12141A]/60 p-8 text-center">
              <FileText className="w-9 h-9 text-zinc-600 mx-auto mb-2.5" />
              <p className="text-sm text-zinc-400 mb-4">
                {search || selectedTag
                  ? 'Không tìm thấy ghi chú phù hợp.'
                  : 'Mục này chưa có ghi chú nào.'}
              </p>
              <button
                type="button"
                onClick={createInCurrentCategory}
                className="h-11 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white cursor-pointer"
              >
                + Tạo ghi chú ngay
              </button>
            </div>
          ) : (
            filteredNotes.map((note) => {
              const isSelected = note.id === activeNoteId;
              const cat = note.category_id ? categoryMap.get(note.category_id) : undefined;
              const checklist = getChecklistStats(note.content);
              const snippet = stripHtmlToSnippet(note.content, 95);

              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onSelectNote(note.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all active:scale-[0.99] cursor-pointer ${
                    isSelected
                      ? 'border-indigo-500/50 bg-indigo-500/[0.12] shadow-md shadow-indigo-950/30'
                      : 'border-white/[0.08] bg-[#13161F] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-[15px] text-white line-clamp-1">
                      {note.title.trim() || 'Ghi chú chưa đặt tên'}
                    </h3>
                    {note.is_pinned && (
                      <Pin className="w-4 h-4 text-amber-400 shrink-0 fill-amber-400/20 mt-0.5" />
                    )}
                  </div>
                  <p className="text-[13px] text-zinc-400 line-clamp-2 mt-1.5 leading-relaxed">
                    {snippet || 'Chưa có nội dung...'}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2 text-xs text-zinc-500">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      {cat && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white/[0.06] text-zinc-200 truncate max-w-[120px]">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="truncate">{cat.name}</span>
                        </span>
                      )}
                      {checklist.total > 0 && (
                        <span className="inline-flex items-center gap-1 text-indigo-300 font-medium">
                          <CheckSquare className="w-3.5 h-3.5" />
                          {checklist.done}/{checklist.total}
                        </span>
                      )}
                      {note.images && note.images.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                          <ImageIcon className="w-3.5 h-3.5" />
                          {note.images.length}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0">{formatRelativeTime(note.updated_at)}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Full-Screen Mobile Note Editor (z-50 ABOVE Bottom Nav!) / Desktop Split Pane */}
        <div
          className={`lg:col-span-8 min-h-0 ${
            activeNote
              ? 'fixed inset-0 z-50 h-[100dvh] w-full lg:static lg:z-auto lg:h-full'
              : 'hidden lg:flex'
          }`}
        >
          {activeNote ? (
            <NoteEditor
              note={activeNote}
              userId={userId}
              categories={categories}
              onUpdateNote={onUpdateNote}
              onDeleteNote={onDeleteNote}
              onBack={() => onSelectNote(null)}
              onNotify={onNotify}
            />
          ) : (
            <div className="w-full h-full rounded-2xl border border-dashed border-white/[0.08] bg-[#101218]/60 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/20 flex items-center justify-center text-indigo-300 mb-3">
                <FileText className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-zinc-300">Chọn một ghi chú để xem hoặc chỉnh sửa</p>
              <p className="text-xs text-zinc-500 mt-1">
                Hoặc bấm "Ghi chú mới" để viết nhanh ý tưởng hôm nay
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
