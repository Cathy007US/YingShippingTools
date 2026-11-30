import { useEffect, useRef, useState } from "react";
import Modal from "./Modal";
import { generateBol } from "../api";
import { readDateInput, writeDateInput } from "../date";
import { useI18n } from "../i18n";

type Props = {
  open: boolean;
  text: string;
  onTextChange: (value: string) => void;
  onClose: () => void;
  onImported: (blob: Blob) => void;
};

type Status = "idle" | "loading" | "done";

export default function EditorDialog({ open, text, onTextChange, onClose, onImported }: Props) {
  const { t, tError } = useI18n();
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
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
    }
  }, [open]);

  const dateValue = readDateInput(text);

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
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
        />
        <span className="text-xs text-slate-400">{t("dateHint")}</span>
      </div>

      <textarea
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        spellCheck={false}
        placeholder={"DATE:11/28/2026\nContainer:ZXJU0946143\nB/L:ONEYTAOGQ4013900\nTYPE:40'HQ\nWEIGHT:3825 KGS\nSHIPPER:...\nCONSIGNEE:...\nQTY:10 Packages"}
        className="h-72 w-full resize-y rounded-xl border border-slate-300 bg-slate-50 p-4 text-sm leading-7 text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
      />
      <p className="mt-2 text-xs text-slate-400">
        {t("supportedFields")}DATE / Container / B/L / TYPE / WEIGHT / SHIPPER / CONSIGNEE / QTY / SHIP TO ADDRESS
      </p>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <div className="mt-6 flex items-center justify-between gap-3">
        <span className="text-sm">
          {status === "loading" && <span className="text-blue-600">{t("importing")}</span>}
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
            className="min-w-32 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            {status === "loading" ? t("importing") : status === "done" ? t("done") : t("importBol")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
