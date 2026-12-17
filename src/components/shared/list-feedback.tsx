import { Loader2 } from "lucide-react";

export function ListFeedback({ error, isValidating, retry }: {
  error?: Error;
  isValidating: boolean;
  retry: () => void;
}) {
  if (error) return (
    <div role="alert" className="flex items-center gap-3 text-sm text-red-600">
      Daftar gagal diperbarui.
      <button type="button" className="cursor-pointer underline" onClick={retry}>Coba lagi</button>
    </div>
  );
  return isValidating ? <Loader2 aria-label="Memuat data" className="animate-spin text-orange-600" /> : null;
}
