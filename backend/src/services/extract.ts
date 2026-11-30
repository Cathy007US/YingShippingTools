import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { todayUsDate } from "./date.js";

export type PdfLine = { y: number; tokens: string[] };

/** 把 pdf.js 的文本片段按行、按 x 坐标重组成可解析的行 */
export async function readPdfLines(data: Uint8Array): Promise<{ lines: PdfLine[]; pageCount: number }> {
  const pdf = await pdfjs.getDocument({ data, useSystemFonts: true }).promise;
  const lines: PdfLine[] = [];

  for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
    const page = await pdf.getPage(pageNo);
    const content = await page.getTextContent();
    const grouped = new Map<number, { x: number; end: number; text: string }[]>();

    for (const item of content.items as { str?: string; transform: number[]; width?: number }[]) {
      const text = item.str?.trim();
      if (!text) continue;
      const y = Math.round(item.transform[5] / 4) * 4;
      const x = item.transform[4];
      if (!grouped.has(y)) grouped.set(y, []);
      grouped.get(y)!.push({
        x,
        end: x + (item.width ?? text.length * 5),
        text,
      });
    }

    const pageLines: PdfLine[] = [];
    for (const [y, parts] of grouped) {
      parts.sort((a, b) => a.x - b.x);
      const tokens: string[] = [];
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const previous = parts[i - 1];
        // 同一行紧挨着的片段合并，间隔较远的视为不同列
        if (previous && part.x - previous.end < 2.5 && tokens.length) {
          tokens[tokens.length - 1] += ` ${part.text}`;
        } else {
          tokens.push(part.text);
        }
      }
      pageLines.push({ y, tokens: tokens.map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean) });
    }
    // PDF 文本流的顺序不等于视觉顺序，必须按 y 从上到下排序后再解析
    pageLines.sort((a, b) => b.y - a.y);
    lines.push(...pageLines);
  }

  return { lines, pageCount: pdf.numPages };
}

export type ExtractedFields = {
  date: string;
  container: string;
  bL: string;
  type: string;
  weight: string;
  shipper: string;
  consignee: string;
  qty: string;
};

const isBlankLine = (line: PdfLine) => line.tokens.length === 0;
const lineText = (line: PdfLine) => line.tokens.join(" | ");

function findLine(lines: PdfLine[], pattern: RegExp, from = 0): number {
  return lines.findIndex(
    (line, index) => index >= from && line.tokens.some((t) => pattern.test(t))
  );
}

function nextValueLine(lines: PdfLine[], labelIndex: number): string {
  for (let i = labelIndex + 1; i < Math.min(labelIndex + 5, lines.length); i++) {
    if (isBlankLine(lines[i])) continue;
    const text = lines[i].tokens
      .join(" ")
      .replace(/\s+(?:UMX|ELARIS|ONEY)[A-Z0-9-]+.*$/i, "")
      .trim();
    if (text && !/^(INVOICE|DATE|AMS|ISF|HOUSE|MASTER)/i.test(text)) return text;
  }
  return "";
}

function findBL(lines: PdfLine[]): string {
  const labelIndex = findLine(lines, /MASTER\s+B\/L\s*No\.?/i);
  const candidates: string[] = [];
  const scanFrom = labelIndex >= 0 ? labelIndex + 1 : 0;
  for (let i = scanFrom; i < Math.min(scanFrom + 8, lines.length); i++) {
    const inLine = lines[i].tokens.filter(
      (token) => /^[A-Z0-9]{9,20}$/.test(token) && !/^(HOUSE|MASTER|BILL|LADING)/i.test(token)
    );
    if (inLine.length) {
      // 同一行可能同时出现 HOUSE / MASTER 单号，主单号通常更长
      candidates.push(inLine.sort((a, b) => b.length - a.length)[0]);
      break;
    }
  }
  if (candidates.length) return candidates[0];

  const houseIndex = findLine(lines, /HOUSE\s+B\/L\s*No\.?/i);
  for (let i = houseIndex + 1; i < Math.min(houseIndex + 5, lines.length); i++) {
    const token = lines[i].tokens.find((t) => /^[A-Z0-9]{9,20}$/.test(t));
    if (token) return token;
  }
  return "";
}

function parseContainerRow(lines: PdfLine[]) {
  for (const line of lines) {
    const tokens = line.tokens;
    const idx = tokens.findIndex((t) => /^[A-Z]{4}\d{7}$/.test(t));
    if (idx < 0) continue;

    const container = tokens[idx];
    const type = (tokens[idx + 1] ?? "").replace(/'\s+/g, "'").trim();
    const piece = tokens
      .slice(idx + 2)
      .find((t) => /^\d{1,4}$/.test(t));
    const weight = tokens
      .slice(idx + 2)
      .find((t) => /^[\d,]+(?:\.\d{1,2})?$/.test(t) && t !== piece);

    return {
      container,
      type,
      piece: piece ?? "",
      weight: weight ?? "",
      raw: lineText(line),
    };
  }
  return { container: "", type: "", piece: "", weight: "", raw: "" };
}

/** 从 PDF 行数据中抽取业务字段 */
export function parseFields(lines: PdfLine[]): ExtractedFields {
  const shipperIndex = findLine(lines, /^SHIPPER$/i);
  const consigneeIndex = findLine(lines, /^CONSIGNEE$/i);
  const row = parseContainerRow(lines);

  const weightNumber = Number(row.weight.replace(/,/g, ""));
  const weight = Number.isFinite(weightNumber) && weightNumber > 0
    ? `${Math.round(weightNumber)} KGS`
    : row.weight;

  return {
    date: todayUsDate(),
    container: row.container,
    bL: findBL(lines),
    type: row.type,
    weight,
    shipper: nextValueLine(lines, shipperIndex),
    consignee: nextValueLine(lines, consigneeIndex),
    qty: row.piece ? `${row.piece} Packages` : "",
  };
}

/** 生成 textarea 里的可编辑文本 */
export function toTextareaText(fields: ExtractedFields): string {
  return [
    `DATE:${fields.date}`,
    `Container:${fields.container}`,
    `B/L:${fields.bL}`,
    `TYPE:${fields.type}`,
    `WEIGHT:${fields.weight}`,
    `SHIPPER:${fields.shipper}`,
    `CONSIGNEE:${fields.consignee}`,
    `QTY:${fields.qty}`,
  ].join("\n");
}

export async function extractFromPdf(data: Uint8Array): Promise<{
  fields: ExtractedFields;
  text: string;
  pageCount: number;
}> {
  const { lines, pageCount } = await readPdfLines(data);
  const fields = parseFields(lines);
  return { fields, text: toTextareaText(fields), pageCount };
}
