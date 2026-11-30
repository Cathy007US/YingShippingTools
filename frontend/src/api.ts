import type { ExtractResponse, GenerateRequest } from "./types";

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
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch("/api/bol/extract", { method: "POST", body: formData });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as ExtractResponse;
}

/** 登录（账号密码均为 admin），成功返回用户名 */
export async function login(username: string, password: string): Promise<{ user: string }> {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as { user: string };
}

/** 根据 textarea 内容生成 BOL PDF（返回 Blob，供预览与下载共用） */
export async function generateBol(content: string): Promise<Blob> {
  const body: GenerateRequest = { content };
  const response = await fetch("/api/bol/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(await readError(response));
  return await response.blob();
}
