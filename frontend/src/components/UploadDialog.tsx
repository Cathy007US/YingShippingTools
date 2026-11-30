import { useRef, useState, type DragEvent } from "react";
import Modal from "./Modal";
import { extractPdf } from "../api";
import { useI18n } from "../i18n";
import type { ContainerCandidate } from "../types";

type Props = {
  open: boolean;
  onClose: () => void;
  onExtracted: (text: string, fileName: string, containers: ContainerCandidate[]) => void;
};

export default function UploadDialog({ open, onClose, onExtracted }: Props) {
  const { t, tError } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const pickFile = (candidate?: File | null) => {
    if (!candidate) return;
    if (!candidate.name.toLowerCase().endsWith(".pdf")) {
      setError(t("errorPdfOnly"));
      return;
    }
    setFile(candidate);
    setError("");
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    pickFile(event.dataTransfer.files?.[0]);
  };

  const handleSubmit = async () => {
    if (!file) {
      setError(t("errorSelectFile"));
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await extractPdf(file);
      onExtracted(result.text, file.name, result.containers ?? []);
    } catch (err) {
      setError(err instanceof Error ? tError(err.message) : t("errorExtractGeneric"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} title={t("uploadTitle")} onClose={onClose} closable={!loading}>
      <p className="mb-4 text-sm text-slate-500">{t("uploadDesc")}</p>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
          dragging ? "border-brand bg-brand-light" : "border-slate-300 bg-slate-50 hover:border-brand hover:bg-brand-light/50"
        }`}
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-light text-2xl text-brand">
          ↑
        </div>
        <p className="text-sm font-medium text-slate-700">{t("dropzone")}</p>
        <p className="mt-1 text-xs text-slate-400">{t("dropzoneHint")}</p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(event) => pickFile(event.target.files?.[0])}
        />
      </div>

      {file && (
        <div className="mt-4 flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
          <span className="rounded bg-brand-light px-2 py-1 text-xs font-semibold text-brand">PDF</span>
          <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{file.name}</span>
          <span className="text-xs text-slate-400">{(file.size / 1024).toFixed(0)} KB</span>
        </div>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          {t("cancel")}
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-brand-light"
        >
          {loading ? t("extracting") : t("uploadExtract")}
        </button>
      </div>
    </Modal>
  );
}
