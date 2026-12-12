import { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import workerSource from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?raw";

// 与 extractClient 一致：worker 源码内联为 blob URL，沙箱/file:// 下都可用。
pdfjs.GlobalWorkerOptions.workerSrc = URL.createObjectURL(
  new Blob([workerSource], { type: "text/javascript" })
);

type Props = {
  url: string | null;
};

/**
 * 用 pdf.js 把 PDF 逐页渲染成 canvas，避免依赖浏览器内置 PDF 插件
 * （预览面板沙箱与 file:// 双击场景下 iframe 无法渲染 PDF blob）。
 */
export default function PdfPreview({ url }: Props) {
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!url || !host) return;
    let cancelled = false;
    host.replaceChildren();
    setError("");
    setLoading(true);

    (async () => {
      try {
        const response = await fetch(url);
        const buffer = await response.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
        if (cancelled) return;

        const renderWidth = Math.max(host.clientWidth || 800, 480);
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: 1 });
          const scale = renderWidth / viewport.width;
          const scaled = page.getViewport({ scale });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(scaled.width);
          canvas.height = Math.floor(scaled.height);
          canvas.style.display = "block";
          canvas.style.width = "100%";
          canvas.style.height = "auto";
          canvas.style.margin = "0 auto 12px";
          canvas.style.boxShadow = "0 1px 6px rgba(0,0,0,0.12)";
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;
          await page.render({ canvasContext: ctx, viewport: scaled }).promise;
          if (cancelled) return;
          host.appendChild(canvas);
        }
        if (!cancelled) setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "预览失败");
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [url]);

  if (error) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-xl bg-red-50 text-sm text-red-600">
        <span>预览失败：{error}</span>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-200/60 p-3">
      {loading && (
        <div className="flex h-48 items-center justify-center text-sm text-slate-400">正在渲染 PDF…</div>
      )}
      {/* 该容器完全由上面的 effect 用原生 DOM 管理，React 不放任何子节点，避免 removeChild 冲突 */}
      <div ref={canvasHostRef} className="mx-auto flex max-w-3xl flex-col" />
    </div>
  );
}
