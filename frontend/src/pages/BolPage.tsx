import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import UploadDialog from "../components/UploadDialog";
import EditorDialog from "../components/EditorDialog";
import PreviewDialog from "../components/PreviewDialog";
import { todayUsDate } from "../date";
import { useI18n } from "../i18n";
import type { Language } from "../i18n/translations";

const EMPTY_TEXT = `DATE:${todayUsDate()}
Container:
B/L:
TYPE:
WEIGHT:
SHIPPER:
CONSIGNEE:
QTY:`;

export default function BolPage() {
  const { lang, setLang, t } = useI18n();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [text, setText] = useState(EMPTY_TEXT);
  const [sourceName, setSourceName] = useState("");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("BOL.pdf");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const handleExtracted = (extractedText: string, name: string) => {
    setText(extractedText);
    setSourceName(name);
    setUploadOpen(false);
    setEditorOpen(true);
    setError("");
  };

  const handleImported = (blob: Blob) => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setPdfUrl(URL.createObjectURL(blob));
    const container = text.match(/Container\s*:\s*([^\n,]+)/i)?.[1]?.trim() ?? "generated";
    setFileName(`BOL_${container.replace(/[^A-Za-z0-9_-]/g, "") || "generated"}.pdf`);
  };

  const sidebar = (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
        {t("actions")}
      </p>
      <button
        type="button"
        onClick={() => setUploadOpen(true)}
        className="mb-3 w-full rounded-xl bg-blue-600 px-4 py-3 text-left text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
      >
        {t("oneClick")}
        <span className="mt-1 block text-xs font-normal text-blue-100">{t("oneClickDesc")}</span>
      </button>
      <button
        type="button"
        onClick={() => {
          setText(EMPTY_TEXT);
          setEditorOpen(true);
        }}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50"
      >
        {t("manual")}
        <span className="mt-1 block text-xs font-normal text-slate-400">{t("manualDesc")}</span>
      </button>
      <div className="mt-6 border-t border-slate-100 pt-4 text-xs leading-6 text-slate-400">
        {t("flow")}
      </div>
    </div>
  );

  const actions = (
    <>
      <div
        className="mr-1 flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5"
        role="group"
        aria-label="Language"
      >
        {(["cn", "en"] as Language[]).map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setLang(code)}
            aria-pressed={lang === code}
            className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
              lang === code
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            }`}
          >
            {code.toUpperCase()}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={!pdfUrl}
        onClick={() => setPreviewOpen(true)}
        className={`rounded-lg px-5 py-2.5 text-sm font-medium shadow-sm transition ${
          pdfUrl
            ? "bg-blue-600 text-white hover:bg-blue-700"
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

  return (
    <Layout
      title={t("appTitle")}
      subtitle={t("appSubtitle")}
      actions={actions}
      sidebar={sidebar}
    >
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
              {pdfUrl ? t("statusGenerated") : t("statusEmpty")}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {pdfUrl
                ? t("fileReady", { file: fileName })
                : t("clickToStart")}
            </p>
            {sourceName && (
              <p className="mt-2 truncate text-xs text-slate-400">
                {t("sourceFile")}{sourceName}
              </p>
            )}
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { number: "01", title: t("step1Title"), desc: t("step1Desc") },
            { number: "02", title: t("step2Title"), desc: t("step2Desc") },
            { number: "03", title: t("step3Title"), desc: t("step3Desc") },
          ].map((step) => (
            <div key={step.number} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <span className="text-xs font-bold text-blue-500">{step.number}</span>
              <p className="mt-2 text-sm font-medium text-slate-700">{step.title}</p>
              <p className="mt-1 text-xs leading-5 text-slate-400">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <UploadDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onExtracted={handleExtracted}
      />
      <EditorDialog
        open={editorOpen}
        text={text}
        onTextChange={setText}
        onClose={() => setEditorOpen(false)}
        onImported={handleImported}
      />
      <PreviewDialog
        open={previewOpen}
        url={pdfUrl}
        fileName={fileName}
        onClose={() => setPreviewOpen(false)}
        onEdit={() => {
          setPreviewOpen(false);
          setEditorOpen(true);
        }}
      />
    </Layout>
  );
}
