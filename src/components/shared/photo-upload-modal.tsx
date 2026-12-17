"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X, Loader2, Upload } from "lucide-react";
import { uploadDocumentationPhoto } from "@/lib/http/documentation";
import { OptimizedThumbnail } from "@/components/shared/optimized-thumbnail";
import { createImagePreview, prepareImageForUpload, revokeImagePreview } from "@/lib/utils/image-client";

interface PhotoUploadModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  storageBucket: string;
  storagePath: string;
  onConfirm: (photoUrl: string, file: File) => Promise<void>;
  onCancel: () => void;
}

export function PhotoUploadModal({
  open,
  title,
  description,
  confirmLabel,
  storageBucket,
  storagePath,
  onConfirm,
  onCancel,
}: PhotoUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      revokeImagePreview(preview);
    };
  }, [preview]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
      setError("Format file harus JPEG, PNG, atau WebP.");
      return;
    }

    try {
      const optimizedFile = await prepareImageForUpload(selected);
      setError(null);
      setFile(optimizedFile);
      setPreview((current) => {
        revokeImagePreview(current);
        return createImagePreview(optimizedFile);
      });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Gagal memproses gambar.");
    }
  };

  const handleConfirm = async () => {
    if (!file) {
      setError("Silakan unggah foto terlebih dahulu.");
      return;
    }

    setUploading(true);
    setError(null);

    try {
      // Unggah melalui layanan server yang menggunakan supabaseAdmin untuk melewati RLS.
      const formData = new FormData();
      formData.append("file", file);
      formData.append("storageBucket", storageBucket);
      formData.append("storagePath", storagePath);

      const uploadResult = await uploadDocumentationPhoto(formData);

      if (!uploadResult.success || !uploadResult.url) {
        setError(uploadResult.error || "Gagal mengunggah foto.");
        setUploading(false);
        return;
      }

      await onConfirm(uploadResult.url, file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat mengunggah.");
    }
    setUploading(false);
  };

  const handleCancel = () => {
    setFile(null);
    setPreview((current) => {
      revokeImagePreview(current);
      return null;
    });
    setError(null);
    onCancel();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl mx-4">
        <h3 className="text-lg font-bold text-slate-800 mb-2">{title}</h3>
        <p className="text-sm text-slate-500 mb-5">{description}</p>

        {/* Area pratinjau dan unggah foto */}
        {preview ? (
          <div className="relative mb-4">
            <OptimizedThumbnail
              src={preview}
              alt="Preview"
              className="relative w-full h-56 rounded-xl overflow-hidden border border-slate-200"
              sizes="448px"
            />
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPreview((current) => {
                  revokeImagePreview(current);
                  return null;
                });
              }}
              className="absolute top-2 right-2 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 cursor-pointer transition-colors"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full h-40 mb-4 rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center gap-2 text-slate-400 hover:text-orange-500 hover:border-orange-300 transition-colors cursor-pointer"
          >
            <Camera size={32} />
            <span className="text-sm font-medium">Klik untuk unggah foto</span>
            <span className="text-xs text-slate-400">JPEG, PNG, WebP · Maks. 5MB</span>
          </button>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFileChange}
        />

        {error && (
          <p className="text-xs text-red-600 mb-3 font-medium">{error}</p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleCancel}
            disabled={uploading}
            className="flex-1 h-10 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={uploading || !file}
            className="flex-1 h-10 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
