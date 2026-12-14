import { useState, useEffect, useRef, type ChangeEvent, type KeyboardEvent } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Placeholder from '@tiptap/extension-placeholder';
import Highlight from '@tiptap/extension-highlight';
import {
  ChevronLeft,
  Pin,
  Trash2,
  Bold,
  Italic,
  Underline,
  Highlighter,
  Eraser,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Undo2,
  Redo2,
  ImagePlus,
  X,
  Tag,
  CloudCheck,
  Loader2,
  Folder,
  Maximize2,
} from 'lucide-react';
import type { Note, NoteCategory, NoteImage } from '../types';
import { deleteNoteImageFromStorage, getSignedImageUrl, uploadNoteImage } from '../lib/images';

const HIGHLIGHT_COLORS = [
  { name: 'Vàng', swatch: '#FACC15', bg: 'rgba(250, 204, 21, 0.30)' },
  { name: 'Xanh lá', swatch: '#34D399', bg: 'rgba(52, 211, 153, 0.28)' },
  { name: 'Xanh dương', swatch: '#38BDF8', bg: 'rgba(56, 189, 248, 0.28)' },
  { name: 'Hồng', swatch: '#FB7185', bg: 'rgba(251, 113, 133, 0.30)' },
  { name: 'Tím', swatch: '#A78BFA', bg: 'rgba(167, 139, 250, 0.30)' },
  { name: 'Cam', swatch: '#FB923C', bg: 'rgba(251, 146, 60, 0.30)' },
];

interface NoteEditorProps {
  note: Note;
  userId: string;
  categories: NoteCategory[];
  onUpdateNote: (
    noteId: string,
    patch: Partial<Pick<Note, 'title' | 'content' | 'category_id' | 'tags' | 'is_pinned' | 'images'>>
  ) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
  onBack?: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function NoteEditor({
  note,
  userId,
  categories,
  onUpdateNote,
  onDeleteNote,
  onBack,
  onNotify,
}: NoteEditorProps) {
  const [title, setTitle] = useState(note.title);
  const [categoryId, setCategoryId] = useState<string | null>(note.category_id);
  const [tags, setTags] = useState<string[]>(note.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [isPinned, setIsPinned] = useState(note.is_pinned);
  const [images, setImages] = useState<NoteImage[]>(note.images ?? []);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [highlightBarOpen, setHighlightBarOpen] = useState(false);
  const [selectedHighlight, setSelectedHighlight] = useState(HIGHLIGHT_COLORS[0]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const latestNoteIdRef = useRef(note.id);
  const pendingPatchRef = useRef<
    Partial<Pick<Note, 'title' | 'content' | 'category_id' | 'tags' | 'is_pinned' | 'images'>>
  >({});

  const flushSave = async (targetId: string) => {
    const patch = pendingPatchRef.current;
    if (Object.keys(patch).length === 0) return;
    pendingPatchRef.current = {};
    setSaveState('saving');
    try {
      await onUpdateNote(targetId, patch);
    } finally {
      if (latestNoteIdRef.current === targetId) {
        setSaveState('saved');
      }
    }
  };

  const scheduleSave = (
    patch: Partial<Pick<Note, 'title' | 'content' | 'category_id' | 'tags' | 'is_pinned' | 'images'>>,
    immediate = false
  ) => {
    const targetId = latestNoteIdRef.current;
    pendingPatchRef.current = { ...pendingPatchRef.current, ...patch };
    setSaveState('saving');

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    if (immediate) {
      void flushSave(targetId);
    } else {
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        void flushSave(targetId);
      }, 650);
    }
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({
        placeholder: 'Bắt đầu viết ghi chú, checklist hoặc ý tưởng...',
      }),
    ],
    content: note.content || '',
    onUpdate: ({ editor: ed }) => {
      scheduleSave({ content: ed.getHTML() });
    },
  });

  useEffect(() => {
    const prevId = latestNoteIdRef.current;
    if (prevId !== note.id) {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (Object.keys(pendingPatchRef.current).length > 0) {
        void flushSave(prevId);
      }
    }

    latestNoteIdRef.current = note.id;
    setTitle(note.title);
    setCategoryId(note.category_id);
    setTags(note.tags ?? []);
    setTagInput('');
    setIsPinned(note.is_pinned);
    setImages(note.images ?? []);
    setConfirmDelete(false);
    setSaveState('saved');

    if (editor && editor.getHTML() !== (note.content || '<p></p>')) {
      editor.commands.setContent(note.content || '', { emitUpdate: false });
    }
  }, [note.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (Object.keys(pendingPatchRef.current).length > 0) {
        void flushSave(latestNoteIdRef.current);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;
    const loadUrls = async () => {
      const next: Record<string, string> = {};
      await Promise.all(
        images.map(async (img) => {
          const url = await getSignedImageUrl(img.path);
          if (url) next[img.path] = url;
        })
      );
      if (!cancelled) {
        setSignedUrls((prev) => ({ ...prev, ...next }));
      }
    };
    if (images.length > 0) {
      void loadUrls();
    }
    return () => {
      cancelled = true;
    };
  }, [images]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    scheduleSave({ title: val });
  };

  const handleCategoryChange = (val: string) => {
    const nextCat = val || null;
    setCategoryId(nextCat);
    scheduleSave({ category_id: nextCat }, true);
  };

  const handleTogglePin = () => {
    const next = !isPinned;
    setIsPinned(next);
    scheduleSave({ is_pinned: next }, true);
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/^#/, '').toLowerCase();
    if (!clean) return;
    if (tags.includes(clean)) {
      setTagInput('');
      return;
    }
    const next = [...tags, clean];
    setTags(next);
    setTagInput('');
    scheduleSave({ tags: next }, true);
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const next = tags.filter((t) => t !== tagToRemove);
    setTags(next);
    scheduleSave({ tags: next }, true);
  };

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadingImage(true);
    try {
      const uploaded: NoteImage[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const meta = await uploadNoteImage(userId, note.id, file);
        uploaded.push(meta);
      }
      if (uploaded.length > 0) {
        const nextImages = [...images, ...uploaded];
        setImages(nextImages);
        scheduleSave({ images: nextImages }, true);
        onNotify('success', `Đã tải lên ${uploaded.length} ảnh lên Cloud.`);
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Lỗi khi tải ảnh lên.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemoveImage = async (img: NoteImage) => {
    const nextImages = images.filter((i) => i.path !== img.path);
    setImages(nextImages);
    scheduleSave({ images: nextImages }, true);
    await deleteNoteImageFromStorage(img.path);
    onNotify('info', 'Đã xóa ảnh khỏi ghi chú.');
  };

  const handleDeleteNote = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    for (const img of images) {
      void deleteNoteImageFromStorage(img.path);
    }
    await onDeleteNote(note.id);
  };

  const renderToolbarButtons = (mobile: boolean) => {
    if (!editor) return null;
    const btnCls = (active: boolean) =>
      `${mobile ? 'w-11 h-11 shrink-0' : 'p-2'} rounded-xl flex items-center justify-center transition-colors cursor-pointer active:scale-95 ${
        active
          ? 'bg-indigo-500/25 text-indigo-300 border border-indigo-500/35'
          : 'text-zinc-300 lg:text-zinc-400 hover:text-white bg-white/[0.04] lg:bg-transparent hover:bg-white/[0.08] border border-transparent'
      }`;

    return (
      <>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          className={btnCls(editor.isActive('taskList'))}
          title="Checklist việc cần làm"
        >
          <CheckSquare className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingImage}
          className={`${
            mobile ? 'h-11 px-3.5 shrink-0' : 'px-2.5 py-1.5'
          } rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold bg-indigo-500/18 text-indigo-300 hover:bg-indigo-500/28 border border-indigo-500/30 transition-colors cursor-pointer disabled:opacity-60`}
          title="Chèn ảnh"
        >
          {uploadingImage ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ImagePlus className="w-4 h-4" />
          )}
          <span>Ảnh</span>
        </button>

        <div className="w-px h-5 bg-white/10 mx-1 shrink-0" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnCls(editor.isActive('bold'))}
          title="In đậm"
        >
          <Bold className="w-[18px] h-[18px]" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnCls(editor.isActive('italic'))}
          title="In nghiêng"
        >
          <Italic className="w-[18px] h-[18px]" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={btnCls(editor.isActive('underline'))}
          title="Gạch chân"
        >
          <Underline className="w-[18px] h-[18px]" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setHighlightBarOpen((v) => !v)}
          className={`${mobile ? 'w-11 h-11 shrink-0' : 'p-2'} relative rounded-xl flex flex-col items-center justify-center transition-colors cursor-pointer active:scale-95 ${
            highlightBarOpen || editor.isActive('highlight')
              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
              : 'text-zinc-300 lg:text-zinc-400 hover:text-white bg-white/[0.04] lg:bg-transparent hover:bg-white/[0.08] border border-transparent'
          }`}
          title="Tô sáng chữ (Highlight nhiều màu)"
        >
          <Highlighter className="w-[18px] h-[18px]" />
          <span
            className="w-4 h-1 rounded-full mt-0.5"
            style={{ backgroundColor: selectedHighlight.swatch }}
          />
        </button>

        <div className="w-px h-5 bg-white/10 mx-1 shrink-0" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={btnCls(editor.isActive('heading', { level: 1 }))}
          title="Tiêu đề lớn (H1)"
        >
          <Heading1 className="w-[18px] h-[18px]" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={btnCls(editor.isActive('heading', { level: 2 }))}
          title="Tiêu đề nhỏ (H2)"
        >
          <Heading2 className="w-[18px] h-[18px]" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={btnCls(editor.isActive('bulletList'))}
          title="Danh sách gạch đầu dòng"
        >
          <List className="w-[18px] h-[18px]" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={btnCls(editor.isActive('orderedList'))}
          title="Danh sách đánh số"
        >
          <ListOrdered className="w-[18px] h-[18px]" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={btnCls(editor.isActive('blockquote'))}
          title="Trích dẫn"
        >
          <Quote className="w-[18px] h-[18px]" />
        </button>

        <div className="w-px h-5 bg-white/10 mx-1 shrink-0" />

        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className={`${mobile ? 'w-11 h-11 shrink-0' : 'p-2'} rounded-xl flex items-center justify-center text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer`}
          title="Hoàn tác"
        >
          <Undo2 className="w-[18px] h-[18px]" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className={`${mobile ? 'w-11 h-11 shrink-0' : 'p-2'} rounded-xl flex items-center justify-center text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer`}
          title="Làm lại"
        >
          <Redo2 className="w-[18px] h-[18px]" />
        </button>
      </>
    );
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#0A0B0E] lg:bg-[#101218] lg:rounded-2xl lg:border lg:border-white/[0.07] overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleImagePick}
      />

      {/* Top Navigation Bar */}
      <div className="shrink-0 px-3 sm:px-4 pb-3 pt-safe lg:py-3 border-b border-white/[0.07] flex items-center justify-between gap-2 bg-[#0D0F14]/95 backdrop-blur-xl">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="lg:hidden h-10 pl-1.5 pr-3 rounded-xl inline-flex items-center gap-1 text-sm font-semibold text-indigo-400 active:bg-white/[0.06]"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>Ghi chú</span>
            </button>
          )}

          {/* Desktop Category selector */}
          <div className="hidden lg:flex relative items-center">
            <Folder className="w-3.5 h-3.5 text-zinc-400 absolute left-3 pointer-events-none" />
            <select
              value={categoryId ?? ''}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="appearance-none rounded-xl border border-white/[0.08] bg-[#181B23] pl-8 pr-6 py-1.5 text-xs font-medium text-zinc-200 focus:outline-none focus:border-indigo-500/60 cursor-pointer max-w-[170px] truncate"
            >
              <option value="">Chưa phân mục</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
            {saveState === 'saving' ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <CloudCheck className="w-4 h-4 text-emerald-400" />
                <span className="hidden sm:inline">Đã đồng bộ</span>
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePin}
            title={isPinned ? 'Bỏ ghim' : 'Ghim ghi chú'}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
              isPinned
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-white/[0.08] bg-white/[0.04] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Pin className={`w-4 h-4 ${isPinned ? 'fill-amber-400/30' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleDeleteNote}
            title="Xóa ghi chú"
            className={`h-10 px-3 rounded-xl border inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-all active:scale-95 cursor-pointer ${
              confirmDelete
                ? 'border-rose-500 bg-rose-600 text-white'
                : 'border-white/[0.08] bg-white/[0.04] text-zinc-400 hover:text-rose-400'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            {confirmDelete && <span>Xóa luôn?</span>}
          </button>
        </div>
      </div>

      {/* Desktop Top Formatting Toolbar */}
      <div className="hidden lg:flex shrink-0 px-3 py-2 border-b border-white/[0.06] bg-[#111319] items-center gap-1 overflow-x-auto no-scrollbar">
        {renderToolbarButtons(false)}
      </div>

      {/* Desktop Highlight Color Picker Bar */}
      {editor && highlightBarOpen && (
        <div className="hidden lg:flex shrink-0 px-4 py-2 border-b border-white/[0.07] bg-[#151822] items-center gap-2">
          <span className="text-xs font-semibold text-zinc-400 mr-1">Màu highlight:</span>
          {HIGHLIGHT_COLORS.map((c) => {
            const isCurrent = editor.isActive('highlight', { color: c.bg });
            return (
              <button
                key={c.name}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setSelectedHighlight(c);
                  editor.chain().focus().toggleHighlight({ color: c.bg }).run();
                }}
                title={`Highlight màu ${c.name}`}
                className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                  isCurrent
                    ? 'scale-110 border-white ring-2 ring-white/30'
                    : 'border-white/20 hover:scale-105'
                }`}
                style={{ backgroundColor: c.swatch }}
              />
            );
          })}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().unsetHighlight().run()}
            className="ml-1 h-7 px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-zinc-300 inline-flex items-center gap-1 cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Bỏ tô</span>
          </button>
          <button
            type="button"
            onClick={() => setHighlightBarOpen(false)}
            className="ml-auto p-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
            aria-label="Đóng bảng màu highlight"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Scrollable Note Content */}
      <div className="flex-1 min-h-0 app-scroll px-4 sm:px-6 py-4 space-y-4">
        {/* Title */}
        <input
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Tiêu đề ghi chú..."
          className="w-full bg-transparent text-2xl font-bold tracking-tight text-white placeholder:text-zinc-600 focus:outline-none"
        />

        {/* Mobile Category + Tags Row */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="lg:hidden relative inline-flex items-center">
            <Folder className="w-3.5 h-3.5 text-indigo-400 absolute left-3 pointer-events-none" />
            <select
              value={categoryId ?? ''}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="h-9 appearance-none rounded-xl border border-white/[0.1] bg-[#161922] pl-8 pr-4 text-xs font-semibold text-zinc-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="">Chưa phân mục</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {tags.map((t) => (
            <span
              key={t}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-full text-xs font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/25"
            >
              <span>#{t}</span>
              <button
                type="button"
                onClick={() => handleRemoveTag(t)}
                className="p-0.5 hover:text-white cursor-pointer"
                aria-label={`Xóa tag ${t}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}

          <div className="h-8 inline-flex items-center gap-1.5 px-3 rounded-full bg-white/[0.05] border border-white/[0.08]">
            <Tag className="w-3.5 h-3.5 text-zinc-500" />
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              onBlur={handleAddTag}
              placeholder="Thêm #tag..."
              className="bg-transparent text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none w-24"
            />
          </div>
        </div>

        {/* Rich Text + Checklist Area */}
        <div className="nly-editor pt-1 pb-6">
          <EditorContent editor={editor} />
        </div>

        {/* Attached Private Images */}
        {images.length > 0 && (
          <div className="pt-4 pb-6 border-t border-white/[0.07]">
            <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
              Hình ảnh đính kèm ({images.length})
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {images.map((img) => {
                const url = signedUrls[img.path];
                return (
                  <div
                    key={img.path}
                    className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#181B23]"
                  >
                    {url ? (
                      <img
                        src={url}
                        alt={img.name}
                        onClick={() => setLightboxUrl(url)}
                        className="w-full h-full object-cover cursor-zoom-in"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-500">
                        <Loader2 className="w-5 h-5 animate-spin" />
                      </div>
                    )}
                    <div className="absolute top-2 right-2 flex items-center gap-1.5">
                      {url && (
                        <button
                          type="button"
                          onClick={() => setLightboxUrl(url)}
                          className="w-8 h-8 rounded-xl bg-black/70 text-white flex items-center justify-center cursor-pointer"
                          title="Phóng to ảnh"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(img)}
                        className="w-8 h-8 rounded-xl bg-rose-600/90 text-white flex items-center justify-center cursor-pointer"
                        title="Xóa ảnh"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Highlight Color Picker Strip (sits right above bottom toolbar — never clipped!) */}
      {editor && highlightBarOpen && (
        <div className="lg:hidden shrink-0 border-t border-white/[0.09] bg-[#161924] px-3 py-2.5 flex items-center gap-2.5 overflow-x-auto no-scrollbar">
          {HIGHLIGHT_COLORS.map((c) => {
            const isCurrent = editor.isActive('highlight', { color: c.bg });
            return (
              <button
                key={c.name}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setSelectedHighlight(c);
                  editor.chain().focus().toggleHighlight({ color: c.bg }).run();
                }}
                aria-label={`Tô sáng màu ${c.name}`}
                className={`w-9 h-9 rounded-full border-2 shrink-0 active:scale-90 transition-transform ${
                  isCurrent ? 'scale-110 border-white ring-2 ring-white/30' : 'border-white/25'
                }`}
                style={{ backgroundColor: c.swatch }}
              />
            );
          })}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => editor.chain().focus().unsetHighlight().run()}
            className="h-9 px-3 rounded-xl bg-white/[0.08] text-xs font-bold text-zinc-200 inline-flex items-center gap-1.5 shrink-0 active:scale-95"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Bỏ tô</span>
          </button>
          <button
            type="button"
            onClick={() => setHighlightBarOpen(false)}
            className="ml-auto w-9 h-9 rounded-xl bg-white/[0.06] text-zinc-400 flex items-center justify-center shrink-0"
            aria-label="Đóng chọn màu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mobile Thumb-Reach Sticky Bottom Formatting Toolbar */}
      <div className="lg:hidden shrink-0 border-t border-white/[0.09] bg-[#12151E] px-2.5 pt-2 pb-safe-tight flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {renderToolbarButtons(true)}
      </div>

      {/* Fullscreen Image Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[90] bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Xem ảnh lớn"
            className="max-w-full max-h-[85dvh] rounded-2xl shadow-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
