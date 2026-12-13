import { useState, useEffect, type FormEvent } from 'react';
import { X, Trash2, Check } from 'lucide-react';
import type { NoteCategory } from '../types';
import { CATEGORY_COLORS } from '../lib/format';

interface CategoryModalProps {
  open: boolean;
  editingCategory: NoteCategory | null;
  onClose: () => void;
  onSave: (payload: { id?: string; name: string; color: string }) => Promise<void>;
  onDelete?: (categoryId: string) => Promise<void>;
}

export function CategoryModal({
  open,
  editingCategory,
  onClose,
  onSave,
  onDelete,
}: CategoryModalProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(CATEGORY_COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (open) {
      setName(editingCategory?.name ?? '');
      setColor(editingCategory?.color ?? CATEGORY_COLORS[0]);
      setConfirmDelete(false);
    }
  }, [open, editingCategory]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      await onSave({ id: editingCategory?.id, name: trimmed, color });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingCategory || !onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    try {
      await onDelete(editingCategory.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border-t sm:border border-white/10 bg-[#141720] px-5 pt-3 pb-safe sm:p-5 shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-white/15 mx-auto mb-3.5" />
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-white">
            {editingCategory ? 'Đổi tên / Sửa mục' : 'Tạo mục ghi chú mới'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl text-zinc-400 hover:text-zinc-200 bg-white/[0.06] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Tên mục</label>
            <input
              type="text"
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Học tập, Mua sắm, Công việc..."
              className="w-full h-12 rounded-2xl border border-white/[0.1] bg-[#1A1E29] px-4 text-base text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-2">Màu nhận diện</label>
            <div className="flex flex-wrap gap-3">
              {CATEGORY_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                    color === c
                      ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#141720]'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Chọn màu ${c}`}
                >
                  {color === c && <Check className="w-4 h-4 text-white drop-shadow" />}
                </button>
              ))}
            </div>
          </div>

          {editingCategory && (
            <p className="text-xs text-zinc-500 leading-relaxed">
              Khi xóa mục, các ghi chú bên trong vẫn được giữ lại (chuyển sang Chưa phân mục).
            </p>
          )}

          <div className="pt-2 flex items-center gap-2.5">
            {editingCategory && onDelete && (
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className={`h-12 px-4 rounded-2xl inline-flex items-center justify-center gap-1.5 text-sm font-semibold transition-all cursor-pointer ${
                  confirmDelete
                    ? 'bg-rose-600 text-white'
                    : 'bg-rose-500/12 text-rose-400 border border-rose-500/25'
                }`}
              >
                <Trash2 className="w-4 h-4" />
                <span>{confirmDelete ? 'Xác nhận xóa' : 'Xóa'}</span>
              </button>
            )}

            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="flex-1 h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-bold shadow-lg shadow-indigo-600/25 cursor-pointer"
            >
              {saving ? 'Đang lưu...' : editingCategory ? 'Lưu thay đổi' : 'Tạo mục mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
