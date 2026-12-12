import type { ExtractResponse, GenerateRequest } from "./types";
import { extractFromPdf } from "./services/extractClient";
import { generateBolPdf } from "./services/bolPdfClient";
import { fillDoPdfFromFile } from "./services/doPdfClient";

let backendAvailable: boolean | null = null;

/** 判断当前页面是否有真实后端；静态预览/双击文件时使用浏览器内实现 */
async function hasBackend(): Promise<boolean> {
  if (typeof window !== "undefined" && window.location.protocol === "file:") return false;
  if (backendAvailable !== null) return backendAvailable;
  try {
    const response = await fetch("/api/health");
    const isJson = (response.headers.get("content-type") ?? "").includes("application/json");
    backendAvailable = response.ok && isJson;
  } catch {
    backendAvailable = false;
  }
  return backendAvailable;
}

async function readError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    return data.error ?? `请求失败（${response.status}）`;
  } catch {
    return `请求失败（${response.status}）`;
  }
}

/** 上传源 PDF，获取可编辑的 BOL 文本 */
export async function extractPdf(file: File): Promise<ExtractResponse> {
  if (!(await hasBackend())) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await extractFromPdf(bytes);
    return {
      text: result.text,
      fields: result.fields as unknown as Record<string, string>,
      containers: result.fields.containers,
      pageCount: result.pageCount,
      fileName: file.name,
    };
  }

  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch("/api/bol/extract", { method: "POST", body: formData });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as ExtractResponse;
}

type RemoteLoginResult =
  | { kind: "ok"; user: string }
  | { kind: "denied"; message: string }
  | { kind: "unavailable" };

async function tryRemoteLogin(username: string, password: string): Promise<RemoteLoginResult> {
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const isJson = (response.headers.get("content-type") ?? "").includes("application/json");

    // 静态预览服务器会把未知路径回退成 index.html（HTML/404），说明没有后端接口。
    if (!isJson) return { kind: "unavailable" };

    if (!response.ok) return { kind: "denied", message: await readError(response) };

    try {
      const data = (await response.json()) as { user?: string };
      return { kind: "ok", user: data.user ?? "admin" };
    } catch {
      return { kind: "unavailable" };
    }
  } catch {
    return { kind: "unavailable" };
  }
}

/** 登录（账号密码均为 admin），成功返回用户名 */
export async function login(username: string, password: string): Promise<{ user: string }> {
  // 离线单文件（file://）或本地静态预览（无后端 /api）时用本地校验兜底；
  // 真实服务器部署仍由后端校验，只有后端明确拒绝才报错。
  if (typeof window !== "undefined" && window.location.protocol === "file:") {
    if (username.trim() === "admin" && password.trim() === "admin") return { user: "admin" };
    throw new Error("用户名或密码错误");
  }

  const result = await tryRemoteLogin(username, password);
  if (result.kind === "ok") return { user: result.user };
  if (result.kind === "denied") throw new Error(result.message);

  if (username.trim() === "admin" && password.trim() === "admin") return { user: "admin" };
  throw new Error("用户名或密码错误");
}

/** 根据 textarea 内容生成 BOL PDF（返回 Blob，供预览与下载共用） */
export async function generateBol(content: string): Promise<Blob> {
  if (!(await hasBackend())) {
    const bytes = await generateBolPdf(content);
    return new Blob([bytes as BlobPart], { type: "application/pdf" });
  }

  const body: GenerateRequest = { content };
  const response = await fetch("/api/bol/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(await readError(response));
  return await response.blob();
}

/** 填入地址到 DO 的 FOR DELIVERY TO 空白框；file 为空时使用内置默认模板 */
export async function generateDo(file: File | null, address: string): Promise<Blob> {
  if (!(await hasBackend())) {
    const bytes = await fillDoPdfFromFile(file, address);
    return new Blob([bytes as BlobPart], { type: "application/pdf" });
  }

  const formData = new FormData();
  if (file) formData.append("file", file);
  formData.append("address", address);
  const response = await fetch("/api/do/generate", { method: "POST", body: formData });
  if (!response.ok) throw new Error(await readError(response));
  return await response.blob();
}
