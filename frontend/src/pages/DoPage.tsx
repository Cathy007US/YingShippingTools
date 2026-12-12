import { useEffect, useRef, useState } from "react";
import Layout from "../components/Layout";
import PreviewDialog from "../components/PreviewDialog";
import { generateDo } from "../api";
import { useI18n } from "../i18n";

export default function DoPage() {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [address, setAddress] = useState("");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("DO.pdf");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const pickFile = (candidate?: File | null) => {
    if (!candidate) return;
    if (!candidate.name.toLowerCase().endsWith(".pdf")) {
      setError(t("doErrorPdfOnly"));
      return;
    }
    setFile(candidate);
    setError("");
  };

  const handleGenerate = async () => {
    if (!address.trim()) {
      setError(t("doErrorAddress"));
      return;
    }
    setLoading(true);
    setError("");
    try {
      const blob = await generateDo(file, address);
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      setPdfUrl(URL.createObjectURL(blob));
      const base = file ? file.name.replace(/\.pdf$/i, "") : "default";
      setFileName(`DO_${base}_with_address.pdf`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("doErrorGenerate"));
    } finally {
      setLoading(false);
    }
  };

  const actions = (
    <>
      <button
        type="button"
        disabled={!pdfUrl}
        onClick={() => setPreviewOpen(true)}
        className={`rounded-lg px-5 py-2.5 text-sm font-medium shadow-sm transition ${
          pdfUrl
            ? "bg-brand text-white hover:bg-brand-dark"
            : "cursor-not-allowed bg-slate-200 text-slate-400 shadow-none"
        }`}
      >
        {t("preview")}
      </button>
      <button
        type="button"
        disabled={!pdfUrl}
        onClick={() => {
          if (!pdfUrl) return;
          const link = document.createElement("a");
          link.href = pdfUrl;
          link.download = fileName;
          link.click();
        }}
        className={`rounded-lg px-5 py-2.5 text-sm font-medium shadow-sm transition ${
          pdfUrl
            ? "bg-emerald-600 text-white hover:bg-emerald-700"
            : "cursor-not-allowed bg-slate-200 text-slate-400 shadow-none"
        }`}
      >
        {t("download")}
      </button>
    </>
  );

  const sidebar = (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">{t("actions")}</p>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="mb-2 w-full rounded-xl bg-brand px-4 py-3 text-left text-sm font-medium text-white shadow-sm transition hover:bg-brand-dark"
      >
        {t("doChooseFile")}
        <span className="mt-1 block text-xs font-normal text-white/80">{t("doChooseFileDesc")}</span>
      </button>
      <p className="mb-3 px-1 text-xs leading-5 text-amber-600">{t("doDefaultHint")}</p>
      {file && (
        <button
          type="button"
          onClick={() => {
            setFile(null);
            if (inputRef.current) inputRef.current.value = "";
          }}
          className="mb-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-500 transition hover:border-brand hover:text-brand"
        >
          {t("doUseDefault")}
        </button>
      )}
      <button
        type="button"
        onClick={handleGenerate}
        disabled={loading}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-brand-light hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? t("doGenerating") : t("doGenerate")}
        <span className="mt-1 block text-xs font-normal text-slate-400">{t("doGenerateDesc")}</span>
      </button>
      <div className="mt-6 border-t border-slate-100 pt-4 text-xs leading-6 text-slate-400">
        <p className="font-bold text-slate-600">Default DELIVERY ORDER:</p>
        <p>DONGSHENG ZHANG(LCB)</p>
        <p>527 QUEEN CT</p>
        <p>WESTBURY, NY 11590</p>
        <p>9179128250</p>
      </div>
    </div>
  );

  return (
    <Layout title={t("doTitle")} subtitle={t("doSubtitle")} actions={actions} sidebar={sidebar}>
      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-start gap-5">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-bold ${
              pdfUrl ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-400"
            }`}
          >
            {pdfUrl ? "✓" : "—"}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-slate-800">
              {pdfUrl ? t("doStatusDone") : t("doStatusEmpty")}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {pdfUrl ? t("fileReady", { file: fileName }) : t("doStatusDesc")}
            </p>
            <p className="mt-2 truncate text-xs text-slate-400">
              {file ? `${t("sourceFile")}${file.name}` : t("doUsingDefault")}
            </p>
          </div>
        </div>

        <div className="mt-8">
          <label className="block text-sm font-medium text-slate-700">
            {t("doAddressLabel")}
            <textarea
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              rows={4}
              placeholder={t("doAddressPlaceholder")}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm leading-7 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-light"
            />
          </label>
          <p className="mt-2 whitespace-pre-line text-xs text-slate-400">{t("doAddressHint")}</p>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="mt-4 w-full rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? t("doGenerating") : t("doGeneratePrimary")}
          </button>
        </div>
      </section>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(event) => pickFile(event.target.files?.[0])}
      />
      <PreviewDialog
        open={previewOpen}
        url={pdfUrl}
        fileName={fileName}
        onClose={() => setPreviewOpen(false)}
        onEdit={() => setPreviewOpen(false)}
      />
    </Layout>
  );
}
