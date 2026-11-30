import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import UploadDialog from "../components/UploadDialog";
import EditorDialog from "../components/EditorDialog";
import PreviewDialog from "../components/PreviewDialog";
import { readDateInput, todayUsDate } from "../date";
import { useI18n } from "../i18n";
import type { ContainerCandidate } from "../types";

const EMPTY_TEXT = `Date:${todayUsDate()}
Container No.:
B/L #:
DESCRIPTION(TYPE):
WEIGHT/GW (KGS):
SHIP FROM(SHIPPER):
SHIP TO(CONSIGNEE):
SHIP TO ADDRESS:
QTY:`;

export default function BolPage() {
  const { t } = useI18n();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [text, setText] = useState(EMPTY_TEXT);
  const [sourceName, setSourceName] = useState("");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("BOL.pdf");
  const [error, setError] = useState("");
  const [containers, setContainers] = useState<ContainerCandidate[]>([]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const handleExtracted = (
    extractedText: string,
    name: string,
    extractedContainers: ContainerCandidate[]
  ) => {
    setText(extractedText);
    setSourceName(name);
    setContainers(extractedContainers);
    setUploadOpen(false);
    setEditorOpen(true);
    setError("");
  };

  const handleImported = (blob: Blob) => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setPdfUrl(URL.createObjectURL(blob));
    // 文件名格式：BOL_箱号_日期.pdf，日期用 YYYYMMDD（日期选择器值为 YYYY-MM-DD）
    const container =
      text.match(/(?:^|[\n,;])[ \t]*Container(?:[ \t]*No\.?|[ \t]*#)?(?:[ \t]*\([^)]*\))?[ \t]*:[ \t]*([^\n,;:]+)/i)?.[1]
        ?.trim()
        .replace(/[^A-Za-z0-9_-]/g, "") || "generated";
    const date = readDateInput(text).replace(/-/g, "") || "generated";
    setFileName(`BOL_${container}_${date}.pdf`);
  };

  const sidebar = (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
        {t("actions")}
      </p>
      <button
        type="button"
        onClick={() => setUploadOpen(true)}
        className="mb-3 w-full rounded-xl bg-brand px-4 py-3 text-left text-sm font-medium text-white shadow-sm transition hover:bg-brand-dark"
      >
        {t("oneClick")}
        <span className="mt-1 block text-xs font-normal text-white/80">{t("oneClickDesc")}</span>
      </button>
      <button
        type="button"
        onClick={() => {
          setText(EMPTY_TEXT);
          setEditorOpen(true);
        }}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-brand-light hover:bg-brand-light"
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
              <span className="text-xs font-bold text-brand">{step.number}</span>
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
        containers={containers}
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
