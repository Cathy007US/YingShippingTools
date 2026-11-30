import { useState, type FormEvent } from "react";
import { login } from "../api";
import { useI18n } from "../i18n";
import type { Language } from "../i18n/translations";

type Props = {
  onSuccess: (user: string) => void;
};

export default function LoginPage({ onSuccess }: Props) {
  const { lang, setLang, t } = useI18n();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await login(username, password);
      onSuccess(result.user);
    } catch (err) {
      setError(t("loginError"));
      console.error("登录失败:", err);
    } finally {
      setLoading(false);
    }
  };

  // 背景色取自 bg.png 上下边缘（顶部天空浅蓝 → 底部海水深蓝），让图片边缘能自然融入背景
  const pageBackground =
    "linear-gradient(180deg, #DFF2F8 0%, #93C6E0 30%, #2E6E97 68%, #122D40 100%)";
  // 四边羽化遮罩，图片边缘柔和淡出到背景色，避免硬边和色带
  const edgeMask =
    "linear-gradient(to bottom, transparent 0%, #000 5%, #000 95%, transparent 100%), linear-gradient(to right, transparent 0%, #000 4%, #000 96%, transparent 100%)";

  return (
    <div className="min-h-screen overflow-hidden" style={{ background: pageBackground }}>
      <div className="relative mx-auto flex min-h-screen w-full max-w-[1800px] items-center justify-center px-4 sm:px-16">
        {/* 背景图：随超大屏适度放大，四边羽化融入背景色；登录框居中显示 */}
        <img
          src="/bg.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 w-full max-w-[1800px] -translate-x-1/2 -translate-y-1/2 select-none"
          style={{
            maskImage: edgeMask,
            WebkitMaskImage: edgeMask,
            maskComposite: "intersect",
            WebkitMaskComposite: "source-in",
          }}
        />
        <div className="absolute right-6 top-6 z-10 flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white/90 p-0.5 shadow-sm backdrop-blur">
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

        <form
          onSubmit={handleSubmit}
          className="relative z-10 w-full max-w-sm rounded-2xl border border-white/60 bg-white/95 p-8 shadow-xl backdrop-blur"
        >
          <div className="mx-auto mb-6 h-16 w-16">
            <img src="/logo.jpg" alt="Ying International Transportation" className="h-full w-full object-contain" />
          </div>
          <h1 className="text-center text-2xl font-bold tracking-tight text-brand-dark">{t("loginTitle")}</h1>

          <label className="mt-6 block text-sm font-medium text-slate-700">
            {t("username")}
            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-light"
            />
          </label>
          <label className="mt-4 block text-sm font-medium text-slate-700">
            {t("password")}
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-light"
            />
          </label>

          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full rounded-lg bg-brand px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "..." : t("signIn")}
          </button>
        </form>
      </div>
    </div>
  );
}
