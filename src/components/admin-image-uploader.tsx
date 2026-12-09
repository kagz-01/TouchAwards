import { Link as LinkIcon, Loader2, Star, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { uploadAdminCatalogImage } from "@/lib/catalog/functions";
import { cn } from "@/lib/utils";

async function resizeToWebpDataUrl(file: File, maxDimension = 1200): Promise<string> {
  const rawUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image."));
      el.src = rawUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round((img.width || 800) * scale));
    const height = Math.max(1, Math.round((img.height || 800) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas image converter unavailable.");
    ctx.drawImage(img, 0, 0, width, height);

    const webp = canvas.toDataURL("image/webp", 0.88);
    if (webp.startsWith("data:image/webp")) return webp;
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(rawUrl);
  }
}

export function AdminImageUploader({
  primaryUrl,
  galleryUrls,
  onChange,
  folder = "products",
}: {
  primaryUrl: string;
  galleryUrls: string[];
  onChange: (nextPrimary: string, nextGallery: string[]) => void;
  folder?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [manualUrl, setManualUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const allUrls = Array.from(new Set([primaryUrl, ...galleryUrls].filter(Boolean)));

  function syncList(nextList: string[]) {
    const clean = Array.from(new Set(nextList.filter(Boolean)));
    onChange(clean[0] ?? "", clean);
  }

  async function uploadFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (!list.length) return;
    setUploading(true);
    setError(null);

    const added: string[] = [];
    try {
      for (const file of list) {
        const dataUrl = await resizeToWebpDataUrl(file);
        const result = await uploadAdminCatalogImage({
          data: { dataUrl, fileName: file.name, folder },
        });
        if (result.url) added.push(result.url);
      }
      if (added.length) {
        syncList([...allUrls, ...added]);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function handleAddManual() {
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    syncList([...allUrls, trimmed]);
    setManualUrl("");
    setError(null);
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files?.length) void uploadFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition-colors",
          dragOver ? "border-brass bg-brass/10" : "border-line bg-paper hover:border-brass",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) void uploadFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <div className="flex flex-col items-center gap-1.5">
          <span className="grid size-10 place-items-center rounded-xl border border-line bg-cream text-brass-deep">
            {uploading ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <Upload className="size-5" />
            )}
          </span>
          <p className="text-sm font-semibold text-ink">
            {uploading ? "Optimizing to WebP & uploading…" : "Upload award photos"}
          </p>
          <p className="font-mono text-[11px] text-stone">
            PNG · JPG · WebP · Auto-saved to Supabase catalog storage
          </p>
        </div>
      </div>

      {allUrls.length > 0 ? (
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {allUrls.map((url, idx) => {
            const isPrimary = idx === 0;
            return (
              <div
                key={url}
                className={cn(
                  "group relative aspect-square overflow-hidden rounded-xl border bg-paper",
                  isPrimary ? "border-brass ring-2 ring-brass/25" : "border-line",
                )}
              >
                <img src={url} alt="" className="h-full w-full object-contain p-1.5" />
                {isPrimary ? (
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-ink px-2 py-0.5 font-mono text-[9px] font-semibold text-cream uppercase">
                    Primary
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => syncList([url, ...allUrls.filter((u) => u !== url)])}
                    title="Set as primary image"
                    className="absolute top-1.5 left-1.5 grid size-6 place-items-center rounded-full bg-ink/80 text-cream opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Star className="size-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => syncList(allUrls.filter((u) => u !== url))}
                  aria-label="Remove image"
                  className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-ink/80 text-cream opacity-0 transition-opacity hover:bg-red-700 group-hover:opacity-100"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="flex gap-2">
        <div className="relative flex-1">
          <LinkIcon className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-stone" />
          <input
            type="text"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddManual();
              }
            }}
            placeholder="/products/AWD-001.webp or https://..."
            className="min-h-10 w-full rounded-xl border border-line bg-paper pr-3 pl-8 font-mono text-xs text-ink outline-none focus:border-brass"
          />
        </div>
        <button
          type="button"
          onClick={handleAddManual}
          className="min-h-10 rounded-xl border border-line bg-cream px-3 text-xs font-semibold text-ink hover:border-brass"
        >
          Add URL
        </button>
      </div>

      {error ? <p className="text-xs font-medium text-red-700">{error}</p> : null}
    </div>
  );
}
