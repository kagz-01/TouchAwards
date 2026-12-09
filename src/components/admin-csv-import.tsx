import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { useState } from "react";
import { importAdminCatalogCsv } from "@/lib/catalog/functions";

interface ImportResult {
  created: number;
  updated: number;
  errors: Array<{ row: number; error: string }>;
}

const SAMPLE_CSV = `name,sku,type,material,cm,lead,price_1,price_5,price_10,price_25,price_50,occasions,image_url,blurb,is_published
Meridian Facet Crystal Award,AWD-901,crystal,crystal,about 22 cm,3,11500,10600,9800,8900,8100,corporate;school,/products/AWD-180.webp,"Tall faceted crystal honour engraved on lower face.",true
`;

export function AdminCsvImportModal({
  onClose,
  onImported,
}: {
  onClose: () => void;
  onImported: () => void;
}) {
  const [csv, setCsv] = useState("");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const previewHeaders = lines[0] ? lines[0].split(",").map((h) => h.trim()) : [];
  const dataRowCount = Math.max(0, lines.length - 1);

  async function handleFile(file: File) {
    const text = await file.text();
    setCsv(text);
    setResult(null);
    setError(null);
  }

  function handleDownloadSample() {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "touchawards-catalog-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSubmit() {
    if (!csv.trim()) return;
    setRunning(true);
    setError(null);
    try {
      const data = await importAdminCatalogCsv({ data: { csv } });
      setResult(data);
      if (data.created + data.updated > 0) {
        onImported();
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "CSV import failed.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Bulk CSV catalog importer"
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-line bg-cream shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-ink px-6 py-4 text-cream">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="size-5 text-brass" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-semibold">Bulk CSV Award Importer</h2>
              <p className="text-xs text-cream/75">Upserts by SKU directly into catalog_products</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close importer"
            className="grid size-9 place-items-center rounded-xl text-cream/80 hover:bg-white/10 hover:text-cream"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[78vh] space-y-4 overflow-y-auto p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper px-4 text-xs font-semibold text-ink hover:border-brass">
              <Upload className="size-4 text-brass-deep" aria-hidden="true" />
              Choose .CSV file
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                }}
              />
            </label>
            <button
              type="button"
              onClick={handleDownloadSample}
              className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-brass-deep hover:underline"
            >
              <Download className="size-3.5" aria-hidden="true" />
              Download sample CSV
            </button>
          </div>

          <textarea
            rows={7}
            value={csv}
            onChange={(e) => {
              setCsv(e.target.value);
              setResult(null);
            }}
            placeholder="name,sku,type,material,cm,lead,price_1,occasions,image_url,is_published"
            className="w-full rounded-2xl border border-line bg-paper p-3 font-mono text-xs text-ink outline-none focus:border-brass"
          />

          {previewHeaders.length > 0 ? (
            <div className="rounded-2xl border border-line bg-paper p-3 text-xs">
              <p className="font-semibold text-ink">
                Detected {dataRowCount} row(s) across {previewHeaders.length} columns
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {previewHeaders.map((header) => (
                  <span
                    key={header}
                    className="rounded-md border border-line bg-cream px-2 py-0.5 font-mono text-[11px] text-ink-soft"
                  >
                    {header}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-900">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{error}</p>
            </div>
          ) : null}

          {result ? (
            <div className="space-y-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-950">
              <p className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="size-4 text-emerald-700" />
                Imported {result.created} new, updated {result.updated} existing awards.
              </p>
              {result.errors.length > 0 ? (
                <ul className="space-y-1 text-red-800">
                  {result.errors.map((err) => (
                    <li key={err.row}>
                      Row {err.row}: {err.error}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line bg-paper px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-xl border border-line bg-cream px-4 text-xs font-semibold text-ink hover:border-brass"
          >
            Close
          </button>
          <button
            type="button"
            disabled={running || dataRowCount === 0}
            onClick={() => void handleSubmit()}
            className="brass-sheen inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-ink px-5 text-xs font-semibold text-cream disabled:opacity-50"
          >
            {running ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {running ? "Importing…" : `Import ${dataRowCount} row(s)`}
          </button>
        </div>
      </div>
    </div>
  );
}
