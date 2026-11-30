import Modal from "./Modal";
import { useI18n } from "../i18n";

type Props = {
  open: boolean;
  url: string | null;
  fileName: string;
  onClose: () => void;
  onEdit: () => void;
};

export default function PreviewDialog({ open, url, fileName, onClose, onEdit }: Props) {
  const { t } = useI18n();

  return (
    <Modal open={open} title={t("previewTitle")} onClose={onClose} width="max-w-5xl">
      {url ? (
        <iframe
          src={url}
          title={t("previewTitle")}
          className="h-[65vh] w-full rounded-xl border border-slate-200 bg-slate-100"
        />
      ) : (
        <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-400">
          {t("previewEmpty")}
        </div>
      )}

      <div className="mt-5 flex items-center justify-between gap-3">
        <span className="truncate text-xs text-slate-400">{fileName}</span>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onEdit}
            className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50"
          >
            {t("editAgain")}
          </button>
          <a
            href={url ?? undefined}
            download={fileName}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            {t("download")}
          </a>
        </div>
      </div>
    </Modal>
  );
}
