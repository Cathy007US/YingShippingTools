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

export type ContainerCandidate = {
  container: string;
  type: string;
  piece: string;
  weight: string;
  raw: string;
};

export type ExtractedFields = {
  date: string;
  container: string;
  bL: string;
  type: string;
  weight: string;
  shipper: string;
  /** CONSIGNEE 的公司名（单独一行） */
  consignee: string;
  /** CONSIGNEE 的地址（公司名之后到 zipcode 结尾） */
  address: string;
  qty: string;
  /** PDF 中出现的全部 Container/TYPE 组合（已按柜号去重），供前端选择 */
  containers: ContainerCandidate[];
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

/** 地址行里需要丢弃的标签/噪音片段 */
const ADDRESS_NOISE = /^(TEL|FAX|PHONE|EMAIL|ATTN|AMS|ISF|HOUSE\s+DOCUMENT|SERVICE\s+TYPE|CY\s*\/\s*CY|REF\.?)/i;
/** 明显的单号（如 MLILMQD26091508、UMX-OI091718-092691）：字母开头且必须含数字，避免误伤纯字母城市名 */
const REFERENCE_CODE = /^(?=^[A-Z0-9-]{6,}$)[A-Z]{2,}[A-Z0-9-]*\d[A-Z0-9-]*$/;
const ZIP_CODE = /\b\d{5}(?:-\d{4})?\b/;

/** 清洗一行 tokens：去 TEL/FAX/单号等噪音，返回可读片段 */
function cleanAddressTokens(tokens: string[]): string[] {
  const kept: string[] = [];
  for (const raw of tokens) {
    // 去掉行首冒号或 `Company:` / `Address:` 前缀，保留其后的实际内容
    let token = raw.trim().replace(/^:\s*/, "").trim();
    const prefix = token.match(/^(COMPANY|ADDRESS|NAME)\s*:\s*/i);
    if (prefix) token = token.slice(prefix[0].length).trim();
    if (!token || ADDRESS_NOISE.test(token) || REFERENCE_CODE.test(token)) continue;
    kept.push(token);
  }
  return kept;
}

/**
 * 解析 CONSIGNEE 区块：公司名单独一行，地址取其后连续行直到 zipcode 结尾。
 * 例：
 *   CONSIGNEE
 *   BODOR LASER, INC
 *   : 1230 REMINGTON ROAD | TEL:
 *   SCHAUMBURG | HOUSE DOCUMENT No. | SERVICE TYPE
 *   SCHAUMBURG, | 60173 | UMX-OI091718-092691 | CY/CY
 * → { company: "BODOR LASER, INC", address: "1230 REMINGTON ROAD, SCHAUMBURG, 60173" }
 */
function parseConsignee(lines: PdfLine[], labelIndex: number): { company: string; address: string } {
  if (labelIndex < 0) return { company: "", address: "" };

  const start = labelIndex + 1;
  const end = Math.min(start + 12, lines.length);
  let company = "";
  const parts: string[] = [];

  for (let i = start; i < end; i++) {
    const line = lines[i];
    if (isBlankLine(line)) continue;

    // 遇到下一个区块标题就停止
    if (
      line.tokens.some((t) =>
        /^(NOTIFY|CARRIER|SUB\s*B\/L|VESSEL|PORT\s|MARKING|BROKER|FREIGHT\s|TERMS)/i.test(t.trim())
      )
    ) {
      break;
    }

    const cleaned = cleanAddressTokens(line.tokens);
    if (!cleaned.length) continue;

    const text = cleaned.join(" ").replace(/\s+/g, " ").trim();
    if (!company) {
      company = text;
      continue;
    }

    // 相邻行重复的城市名只保留一次（如 SCHAUMBURG 出现在两行）
    const last = parts[parts.length - 1]?.replace(/[.,\s]+$/g, "").toLowerCase();
    const first = text.split(/[,\s]+/)[0]?.toLowerCase();
    const segment = last && first === last ? text.replace(new RegExp(`^${first}[,\\s]*`, "i"), "") : text;
    if (segment.trim()) parts.push(segment.trim());

    if (ZIP_CODE.test(text)) break;
  }

  const address = parts
    .join(", ")
    .replace(/,\s*,/g, ",")
    .replace(/\s+,/g, ",")
    .trim();
  return { company, address };
}

/**
 * 提取 PDF 中所有 Container/TYPE 行。同一柜号可能在多页/多张表中重复出现，按柜号去重。
 */
function parseContainerRows(lines: PdfLine[]): ContainerCandidate[] {
  const candidates: ContainerCandidate[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    const tokens = line.tokens;
    const idx = tokens.findIndex((t) => /^[A-Z]{4}\d{7}$/.test(t));
    if (idx < 0) continue;

    const container = tokens[idx];
    if (seen.has(container)) continue;
    seen.add(container);

    const type = (tokens[idx + 1] ?? "").replace(/'\s+/g, "'").trim();
    const piece = tokens.slice(idx + 2).find((t) => /^\d{1,4}$/.test(t));
    const rawWeight = tokens
      .slice(idx + 2)
      .find((t) => /^[\d,]+(?:\.\d{1,2})?$/.test(t) && t !== piece);
    const weightNumber = Number((rawWeight ?? "").replace(/,/g, ""));
    const weight =
      Number.isFinite(weightNumber) && weightNumber > 0
        ? `${Math.round(weightNumber)} KGS`
        : rawWeight ?? "";

    candidates.push({
      container,
      type,
      piece: piece ?? "",
      weight,
      raw: lineText(line),
    });
  }
  return candidates;
}

/** 从 PDF 行数据中抽取业务字段 */
export function parseFields(lines: PdfLine[]): ExtractedFields {
  const shipperIndex = findLine(lines, /^SHIPPER$/i);
  const consigneeIndex = findLine(lines, /^CONSIGNEE$/i);
  const consignee = parseConsignee(lines, consigneeIndex);
  const containers = parseContainerRows(lines);
  const row = containers[0] ?? { container: "", type: "", piece: "", weight: "", raw: "" };

  return {
    date: todayUsDate(),
    container: row.container,
    bL: findBL(lines),
    type: row.type,
    weight: row.weight,
    shipper: nextValueLine(lines, shipperIndex),
    consignee: consignee.company,
    address: consignee.address,
    qty: row.piece ? `${row.piece} Packages` : "",
    containers,
  };
}

/**
 * 生成 textarea 里的可编辑文本。
 * 标签一律用 BOL 模板标题；仅当提取 PDF 的标题与模板标题不同时，才用 `模板标题(PDF标题)` 说明。
 */
export function toTextareaText(fields: ExtractedFields): string {
  return [
    `Date:${fields.date}`,
    `Container No.:${fields.container}`,
    `B/L #:${fields.bL}`,
    `DESCRIPTION(TYPE):${fields.type}`,
    `WEIGHT/GW (KGS):${fields.weight}`,
    `SHIP FROM(SHIPPER):${fields.shipper}`,
    `SHIP TO(CONSIGNEE):${fields.consignee}`,
    `SHIP TO ADDRESS:${fields.address}`,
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
