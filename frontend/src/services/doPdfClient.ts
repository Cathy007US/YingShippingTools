import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import defaultTemplateUrl from "../assets/DO_template.pdf?url";
import { dataUriToBytes } from "./dataUri";

let defaultTemplateBytes: Uint8Array | null = null;

/** 未上传 PDF 时使用的默认 DELIVERY ORDER 模板（DONGSHENG ZHANG LCB） */
function loadDefaultTemplate(): Uint8Array {
  if (!defaultTemplateBytes) {
    // 内联 data URI 用 atob 解码，避免沙箱环境拦截 fetch 导致 "Failed to fetch"
    try {
      defaultTemplateBytes = dataUriToBytes(defaultTemplateUrl);
    } catch {
      throw new Error("读取默认 DO 模板失败");
    }
  }
  return defaultTemplateBytes;
}

/**
 * 地址格式：名字 / 地址 / 电话邮箱，三行分别换行显示。
 * 分号用于分隔地址"行"（如 名字;地址;电话），但同一行里用分号分隔的多个邮箱
 * （如 Email: a@x.com; b@x.com）不应被拆成多行——否则第 6 行会超出上限被丢弃。
 * 规则：split 出的相邻段若含 @，则用分号合并回同一行。
 */
function normalizeAddress(address: string): string {
  const lines: string[] = [];
  for (const rawLine of address.split(/\r?\n/)) {
    const parts = rawLine.split(/[;；、]/).map((s) => s.trim()).filter(Boolean);
    let merged = "";
    for (const part of parts) {
      if (merged && (merged.includes("@") || part.includes("@"))) {
        merged += "; " + part;
      } else {
        if (merged) lines.push(merged);
        merged = part;
      }
    }
    if (merged) lines.push(merged);
  }
  return lines.join("\n");
}

/**
 * 在上传的 DELIVERY ORDER PDF 的 "FOR DELIVERY TO" 空白框内写入地址。
 *
 * 版式固定、内容不固定：不做任何字段提取，只在固定坐标覆盖空白框后写入用户地址。
 * 基准页面为 Letter 612 x 792（左下原点，单位 pt）：
 *   - "FOR DELIVERY TO" 黑底标题栏：y 522-532，x 36-576
 *   - 左侧空白填写框：x 36-350，y 442-522（分隔线 x=350，右侧为 ROUTE 栏）
 * 按实际页面宽高等比缩放，兼容同类模板的轻微尺寸差异。
 */
const BASE_WIDTH = 612;
const BASE_HEIGHT = 792;

// 空白框（基准坐标）
const BOX = {
  x: 37, // 左边框内缩 1pt，避免盖住竖线
  y: 443, // 底边内缩 1pt
  width: 311, // 到 x=348，不碰 x=350 分隔线
  height: 78, // 到 y=521，不碰 y=522 黑底标题栏
};
const TEXT_X = 42;
const TEXT_TOP = 509; // 第一行基线（距框顶约 12pt）
const LINE_HEIGHT = 14;
const FONT_SIZE = 11;
const MAX_LINES = 5;
const MIN_FONT_SIZE = 3;

type LaidOutLine = { text: string; size: number };

/**
 * 严格按输入行显示：一行输入对应 PDF 里的一行，不再自动折行。
 * 单行过长时自动缩小该行字号（最低 3pt）以适配框宽，确保电话+多个邮箱等长行完整显示；最多 MAX_LINES 行。
 */
function layoutAddress(address: string, measure: (line: string, size: number) => number): LaidOutLine[] {
  const maxWidth = BOX.width - (TEXT_X - BOX.x) - 5;
  const result: LaidOutLine[] = [];

  for (const rawLine of address.split(/\r?\n/)) {
    if (result.length >= MAX_LINES) break;
    const text = rawLine.trim();
    if (!text) {
      result.push({ text: "", size: FONT_SIZE });
      continue;
    }
    const width = measure(text, FONT_SIZE);
    const size = width > maxWidth ? Math.max(MIN_FONT_SIZE, (FONT_SIZE * maxWidth) / width) : FONT_SIZE;
    result.push({ text, size });
  }

  return result.slice(0, MAX_LINES);
}

export async function fillDoPdf(data: Uint8Array, addressInput: string): Promise<Uint8Array> {
  const address = normalizeAddress(addressInput);
  const pdfDoc = await PDFDocument.load(data);
  const page = pdfDoc.getPage(0);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const pageWidth = page.getWidth();
  const pageHeight = page.getHeight();
  const sx = pageWidth / BASE_WIDTH;
  const sy = pageHeight / BASE_HEIGHT;

  // 白底覆盖空白框（内缩，保留表格线与黑底标题栏）
  page.drawRectangle({
    x: BOX.x * sx,
    y: BOX.y * sy,
    width: BOX.width * sx,
    height: BOX.height * sy,
    color: rgb(1, 1, 1),
    opacity: 1,
  });

  const ink = rgb(0.08, 0.08, 0.08);
  const measure = (line: string, size: number) => font.widthOfTextAtSize(line, size);
  const lines = layoutAddress(address, measure);

  lines.forEach(({ text, size }, index) => {
    if (!text) return;
    page.drawText(text, {
      x: TEXT_X * sx,
      y: (TEXT_TOP - index * LINE_HEIGHT) * sy,
      size: size * sy,
      font,
      color: ink,
    });
  });

  return await pdfDoc.save();
}

/** 上传 PDF 时用上传文件，否则用默认模板 */
export async function fillDoPdfFromFile(file: File | null, address: string): Promise<Uint8Array> {
  const data = file ? new Uint8Array(await file.arrayBuffer()) : loadDefaultTemplate();
  return fillDoPdf(data, address);
}
