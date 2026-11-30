import type { ReactNode } from "react";

type Props = {
  title: string;
  subtitle: string;
  actions: ReactNode;
  sidebar: ReactNode;
  children: ReactNode;
};

export default function Layout({ title, subtitle, actions, sidebar, children }: Props) {
  return (
    <div className="min-h-full bg-canvas">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-[1800px] items-center justify-between gap-6 py-5 pl-12 pr-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-800">{title}</h1>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>
          <div className="flex items-center gap-3">{actions}</div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1800px] gap-8 py-10 pl-12 pr-8">
        {/* 子功能内容区 */}
        <aside className="w-56 shrink-0">{sidebar}</aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
