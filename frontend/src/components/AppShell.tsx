import type { ReactNode } from "react";
import { useI18n } from "../i18n";
import type { Language } from "../i18n/translations";

export type TabKey = "home" | "bol" | "do";

type Props = {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  onLogout: () => void;
  children: ReactNode;
};

const TABS: { key: TabKey; labelKey: "tabHome" | "tabBol" | "tabDo"; icon: string }[] = [
  { key: "home", labelKey: "tabHome", icon: "⌂" },
  { key: "bol", labelKey: "tabBol", icon: "▤" },
  { key: "do", labelKey: "tabDo", icon: "▧" },
];

export default function AppShell({ activeTab, onTabChange, onLogout, children }: Props) {
  const { lang, setLang, t } = useI18n();

  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-8 text-center">
          <img src="/logo.jpg" alt="Ying International Transportation" className="mx-auto h-24 w-24 object-contain" />
          <p className="mt-3 text-sm font-semibold leading-6 text-slate-800">{t("brandName")}</p>
        </div>
        <nav className="px-3 py-5" aria-label="Tools">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">{t("sidebarTools")}</p>
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onTabChange(tab.key)}
                aria-current={active ? "page" : undefined}
                className={`mb-1 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                  active
                    ? "border-l-4 border-accent bg-brand-light text-brand-dark shadow-sm"
                    : "border-l-4 border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-800"
                }`}
              >
                <span className={`text-lg leading-none ${active ? "text-brand" : "text-slate-400"}`}>{tab.icon}</span>
                <span>{t(tab.labelKey)}</span>
              </button>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
          © {new Date().getFullYear()} Ying International Transportation
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="shrink-0 border-b border-slate-200 bg-white">
          <div className="mx-auto flex w-full max-w-[1800px] items-center justify-between gap-4 px-8 py-3">
            <span className="text-base font-semibold text-brand-dark">{t("welcomeUser")}</span>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="Language">
                {(["cn", "en"] as Language[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    aria-pressed={lang === code}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                      lang === code ? "bg-brand text-white shadow-sm" : "text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    {code.toUpperCase()}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg border border-slate-200 px-4 py-1.5 text-sm font-medium text-slate-600 transition hover:border-brand hover:text-brand"
              >
                {t("signOut")}
              </button>
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 overflow-hidden">
          <div className="mx-auto w-full max-w-[1800px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
