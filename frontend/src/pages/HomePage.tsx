import { useI18n } from "../i18n";

const IMAGES = [
  { src: "/history.png", alt: "Ying International Transportation - Our History" },
];

export default function HomePage() {
  const { t } = useI18n();

  return (
    <div className="min-h-full bg-canvas">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-[1800px] items-center justify-between px-8 py-4">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-700">{t("homeTagline")}</h1>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-[1800px] flex-col gap-8 px-8 py-8">
        {IMAGES.map((image) => (
          <img
            key={image.src}
            src={image.src}
            alt={image.alt}
            className="mx-auto block h-auto w-full translate-y-[30px] rounded-2xl border border-slate-200 bg-white object-contain shadow-sm"
          />
        ))}
      </div>
    </div>
  );
}
