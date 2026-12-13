import { supabase } from './supabase';
import type { NoteImage } from '../types';

const BUCKET = 'note-images';
const MAX_DIMENSION = 1600;
const QUALITY = 0.82;

const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

async function compressImage(file: File): Promise<{ blob: Blob; ext: string; mime: string }> {
  if (file.type === 'image/gif') {
    return { blob: file, ext: 'gif', mime: 'image/gif' };
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        if (width >= height) {
          height = Math.round((height * MAX_DIMENSION) / width);
          width = MAX_DIMENSION;
        } else {
          width = Math.round((width * MAX_DIMENSION) / height);
          height = MAX_DIMENSION;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ blob: file, ext: 'jpg', mime: file.type || 'image/jpeg' });
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({ blob, ext: 'webp', mime: 'image/webp' });
          } else {
            canvas.toBlob(
              (jpegBlob) => {
                if (jpegBlob) {
                  resolve({ blob: jpegBlob, ext: 'jpg', mime: 'image/jpeg' });
                } else {
                  resolve({ blob: file, ext: 'jpg', mime: file.type || 'image/jpeg' });
                }
              },
              'image/jpeg',
              QUALITY
            );
          }
        },
        'image/webp',
        QUALITY
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không đọc được file ảnh này.'));
    };

    img.src = objectUrl;
  });
}

export async function uploadNoteImage(
  userId: string,
  noteId: string,
  file: File
): Promise<NoteImage> {
  const { blob, ext, mime } = await compressImage(file);
  if (blob.size > 5 * 1024 * 1024) {
    throw new Error('Ảnh vẫn lớn hơn 5 MB sau khi nén. Vui lòng chọn ảnh nhỏ hơn.');
  }

  const fileId = crypto.randomUUID();
  const path = `${userId}/${noteId}/${fileId}.${ext}`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: mime,
    upsert: false,
  });

  if (error) {
    throw new Error(`Tải ảnh lên thất bại: ${error.message}`);
  }

  return {
    path,
    name: file.name,
    size: blob.size,
    uploaded_at: new Date().toISOString(),
  };
}

export async function getSignedImageUrl(path: string): Promise<string | null> {
  const cached = signedUrlCache.get(path);
  if (cached && cached.expiresAt > Date.now() + 60_000) {
    return cached.url;
  }

  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) {
    return null;
  }

  signedUrlCache.set(path, {
    url: data.signedUrl,
    expiresAt: Date.now() + 3600 * 1000,
  });
  return data.signedUrl;
}

export async function deleteNoteImageFromStorage(path: string): Promise<void> {
  signedUrlCache.delete(path);
  await supabase.storage.from(BUCKET).remove([path]);
}
