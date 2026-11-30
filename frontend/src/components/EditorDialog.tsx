import { useEffect, useRef, useState } from "react";
import Modal from "./Modal";
import { generateBol } from "../api";
import { readDateInput, writeDateInput } from "../date";
import { useI18n } from "../i18n";
import type { ContainerCandidate } from "../types";

type Props = {
  open: boolean;
  text: string;
  containers: ContainerCandidate[];
  onTextChange: (value: string) => void;
  onClose: () => void;
  onImported: (blob: Blob) => void;
};

type Status = "idle" | "loading" | "done";

/** 把 textarea 中某个字段的值替换为指定内容，保留原标签写法与分隔符 */
function replaceFieldValue(text: string, labelPattern: string, value: string): string {
  const re = new RegExp(`((?:^|[\\n,;])\\s*(?:${labelPattern})\\s*:\\s*)([^\\n,;]*)`, "gi");
  if (!re.test(text)) return text;
  return text.replace(re, (_whole, prefix: string) => `${prefix}${value}`);
}

/** 用选中的 Container 候选覆盖 textarea 中对应的四个字段 */
function applyContainer(text: string, c: ContainerCandidate): string {
  let next = text;
  next = replaceFieldValue(next, "Container(?:\\s*No\\.?|\\s*#)?(?:\\s*\\([^)]*\\))?", c.container);
  next = replaceFieldValue(next, "(?:DESCRIPTION(?:\\s*\\([^)]*\\))?|TYPE)", c.type);
  next = replaceFieldValue(next, "(?:WEIGHT/GW(?:\\s*\\([^)]*\\))*|WEIGHT)", c.weight);
  next = replaceFieldValue(next, "(?:QTY(?:\\s*\\([^)]*\\))?|QUANTITY)", c.piece ? `${c.piece} Packages` : "");
  return next;
}

export default function EditorDialog({ open, text, containers, onTextChange, onClose, onImported }: Props) {
  const { t, tError } = useI18n();
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [selectedContainer, setSelectedContainer] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setStatus("idle");
      setError("");
      const active = containers.findIndex(
        (c) => c.container && text.includes(c.container)
      );
      setSelectedContainer(active >= 0 ? active : 0);
    }
  }, [open, containers]);

  const dateValue = readDateInput(text);
  const showContainers = containers.length > 1;

  const handleImport = async () => {
    if (!text.trim()) {
      setError(t("errorEmptyBol"));
      return;
    }
    setStatus("loading");
    setError("");
    try {
      const blob = await generateBol(text);
      onImported(blob);
      setStatus("done");
      timerRef.current = setTimeout(() => {
        setStatus("idle");
        onClose();
      }, 900);
    } catch (err) {
      setError(err instanceof Error ? tError(err.message) : t("errorImportGeneric"));
      setStatus("idle");
    }
  };

  return (
    <Modal open={open} title={t("editorTitle")} onClose={onClose} closable={status !== "loading"} width="max-w-3xl">
      <p className="mb-3 text-sm text-slate-500">
        {t("editorDescBefore")} <code className="rounded bg-slate-100 px-1">{t("editorDescCode")}</code>
        {t("editorDescAfter")}
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <label htmlFor="bol-date" className="text-sm font-medium text-slate-700">
          {t("bolDate")}
        </label>
        <input
          id="bol-date"
          type="date"
          value={dateValue}
          disabled={status === "loading"}
          onChange={(event) => onTextChange(writeDateInput(text, event.target.value))}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-brand focus:ring-2 focus:ring-brand-light disabled:opacity-50"
        />
        <span className="text-xs text-slate-400">{t("dateHint")}</span>
      </div>

      {showContainers && (
        <div className="mb-4 rounded-xl border border-brand-light bg-brand-light/60 p-4">
          <p className="mb-3 text-sm font-medium text-brand-dark">{t("containerChoiceTitle")}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {containers.map((candidate, index) => (
              <button
                key={`${candidate.container}-${index}`}
                type="button"
                disabled={status === "loading"}
                onClick={() => {
                  setSelectedContainer(index);
                  onTextChange(applyContainer(text, candidate));
                }}
                className={`rounded-lg border px-3 py-2.5 text-left text-sm transition disabled:opacity-50 ${
                  selectedContainer === index
                    ? "border-brand bg-white shadow-sm ring-1 ring-brand"
                    : "border-brand-light bg-white hover:border-brand"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">
                    {candidate.container || t("containerUnknown")}
                  </span>
                  {selectedContainer === index && (
                    <span className="rounded bg-brand px-2 py-0.5 text-[11px] font-medium text-white">
                      {t("selected")}
                    </span>
                  )}
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  {t("typeLabel")}: {candidate.type || "-"} · {t("qtyLabel")}: {candidate.piece || "-"} · {t("weightLabel")}: {candidate.weight || "-"}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-brand">{t("containerChoiceHint")}</p>
        </div>
      )}

      <textarea
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        spellCheck={false}
        placeholder={"Date:11/28/2026\nContainer No.:ZXJU0946143\nB/L #:ONEYTAOGQ4013900\nDESCRIPTION(TYPE):40'HQ\nWEIGHT/GW (KGS):3825 KGS\nSHIP FROM(SHIPPER):...\nSHIP TO(CONSIGNEE):...\nSHIP TO ADDRESS:1230 REMINGTON ROAD, SCHAUMBURG, 60173\nQTY:10 Packages"}
        className="h-72 w-full resize-y rounded-xl border border-slate-300 bg-slate-50 p-4 text-sm leading-7 text-slate-800 outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand-light"
      />
      <p className="mt-2 text-xs text-slate-400">
        {t("supportedFields")}Date / Container No. / B/L # / DESCRIPTION(TYPE) / WEIGHT/GW (KGS) / SHIP FROM(SHIPPER) / SHIP TO(CONSIGNEE) / QTY / SHIP TO ADDRESS
      </p>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <div className="mt-6 flex items-center justify-between gap-3">
        <span className="text-sm">
          {status === "loading" && <span className="text-brand">{t("importing")}</span>}
          {status === "done" && <span className="font-medium text-emerald-600">{t("done")}</span>}
        </span>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={status === "loading"}
            className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={status !== "idle"}
            className="min-w-32 rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-brand-light"
          >
            {status === "loading" ? t("importing") : status === "done" ? t("done") : t("importBol")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
