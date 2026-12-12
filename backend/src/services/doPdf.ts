import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DEFAULT_TEMPLATE_PATH = path.join(BACKEND_ROOT, "templates", "DO_template.pdf");

/**
 * 在上传的 DELIVERY ORDER PDF 的 "FOR DELIVERY TO" 空白框内写入地址。
 * 与前端 doPdfClient.ts 保持一致：版式固定、内容不固定，只按固定坐标覆盖并写入。
 * 基准页面 Letter 612 x 792，左下原点，单位 pt。
 */
const BASE_WIDTH = 612;
const BASE_HEIGHT = 792;

const BOX = { x: 37, y: 443, width: 311, height: 78 };
const TEXT_X = 42;
const TEXT_TOP = 509;
const LINE_HEIGHT = 14;
const FONT_SIZE = 11;
const MAX_LINES = 4;
const MIN_FONT_SIZE = 7;

/** 地址格式：名字 / 地址 / 电话邮箱，三行分别换行显示；兼容分号/顿号分隔 */
function normalizeAddress(address: string): string {
  return address
    .split(/\r?\n/)
    .flatMap((line) => line.split(/[;；、]/))
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");
}

type LaidOutLine = { text: string; size: number };

/** 严格按输入行显示：一行输入对应 PDF 里的一行，不再自动折行；过长自动缩小字号；最多 4 行 */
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

  const sx = page.getWidth() / BASE_WIDTH;
  const sy = page.getHeight() / BASE_HEIGHT;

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

/** 未上传 PDF 时使用默认模板 */
export async function fillDoPdfFromFile(data: Uint8Array | null, address: string): Promise<Uint8Array> {
  const bytes = data ?? new Uint8Array(fs.readFileSync(DEFAULT_TEMPLATE_PATH));
  return fillDoPdf(bytes, address);
}
