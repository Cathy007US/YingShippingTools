/**
 * 把构建时内联的 data URI（Vite ?url + assetsInlineLimit）解码为字节。
 * 使用 atob 同步解码，不走 fetch —— 避免预览面板沙箱对 data:/blob: fetch 的 CORS 拦截。
 */
export function dataUriToBytes(uri: string): Uint8Array {
  const comma = uri.indexOf(",");
  if (comma < 0 || !uri.startsWith("data:")) {
    throw new Error("内联资源不是有效的 data URI");
  }
  const meta = uri.slice(0, comma);
  const payload = uri.slice(comma + 1);
  const binary = meta.includes(";base64") ? atob(payload) : decodeURIComponent(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
