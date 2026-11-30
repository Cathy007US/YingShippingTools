import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { normalizeUsDate, todayUsDate } from "./date.js";

const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export type BolFields = {
  date: string;
  container: string;
  bL: string;
  type: string;
  weight: string;
  shipper: string;
  consignee: string;
  qty: string;
  address: string;
};

const emptyFields = (): BolFields => ({
  date: "",
  container: "",
  bL: "",
  type: "",
  weight: "",
  shipper: "",
  consignee: "",
  qty: "",
  address: "",
});

/**
 * 解析 textarea 文本。同时兼容换行分隔和 "Container:xxx,B/L:yyy" 逗号分隔格式。
 * 只会在 KEY: 之前切分，因此值内部的逗号（如 "CO.,LTD."）会被保留。
 */
export function parseBolText(text: string): BolFields {
  const fields = emptyFields();
  const keyPattern =
    /(?:^|[,\n;])\s*(DATE|BOL\s*DATE|日期|Container(?:No\.?|#)?|B\/L(?:No\.?|#)?|TYPE|WEIGHT|SHIPPER|CONSIGNEE|QTY|QUANTITY|SHIP\s*TO\s*ADDRESS)\s*:/gi;
  const matches = [...text.matchAll(keyPattern)];

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const key = match[1].replace(/\s+/g, " ").trim().toLowerCase();
    const start = (match.index ?? 0) + match[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index ?? text.length : text.length;
    const value = text
      .slice(start, end)
      .trim()
      .replace(/[,;\n]+$/, "")
      .trim();

    if (/^date|^bol date|^日期/.test(key)) fields.date = value;
    else if (/^container/.test(key)) fields.container = value;
    else if (/^b\/l/.test(key)) fields.bL = value;
    else if (/^type/.test(key)) fields.type = value;
    else if (/^weight/.test(key)) fields.weight = value;
    else if (/^shipper/.test(key)) fields.shipper = value;
    else if (/^consignee/.test(key)) fields.consignee = value;
    else if (/^qty|^quantity/.test(key)) fields.qty = value;
    else if (/^ship to address/.test(key)) fields.address = value;
  }

  return fields;
}

export async function generateBolPdf(text: string): Promise<{ bytes: Uint8Array; fields: BolFields }> {
  const fields = parseBolText(text);
  const templatePath = process.env.BOL_TEMPLATE_PATH
    ? path.resolve(BACKEND_ROOT, process.env.BOL_TEMPLATE_PATH)
    : path.join(BACKEND_ROOT, "templates", "BOL_template.pdf");

  const templateBytes = fs.readFileSync(templatePath);
  const pdfDoc = await PDFDocument.load(templateBytes);
  const page = pdfDoc.getPage(0);
  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.08, 0.08);
  const white = rgb(1, 1, 1);

  const cover = (x: number, y: number, width: number, height: number) => {
    page.drawRectangle({ x, y, width, height, color: white, opacity: 1 });
  };

  const drawFitted = (
    value: string,
    x: number,
    y: number,
    size: number,
    maxWidth: number,
    font = bold
  ) => {
    let fontSize = size;
    while (fontSize > 6 && font.widthOfTextAtSize(value, fontSize) > maxWidth) {
      fontSize -= 0.5;
    }
    page.drawText(value, { x, y, size: fontSize, font, color: ink });
  };

  const drawWrapped = (
    value: string,
    x: number,
    y: number,
    lineHeight: number,
    size: number,
    maxWidth: number
  ) => {
    const words = value.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (current && regular.widthOfTextAtSize(candidate, size) > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
    lines.slice(0, 2).forEach((line, index) => {
      page.drawText(line, { x, y: y - index * lineHeight, size, font: regular, color: ink });
    });
  };

  // 左上角日期：默认当天，可通过 DATE 字段指定，格式固定 MM/DD/YYYY
  const displayDate = normalizeUsDate(fields.date || todayUsDate());
  cover(20, 724, 150, 14);
  drawFitted(`Date: ${displayDate}`, 24, 729, 10, 140, regular);

  // SHIP FROM ← SHIPPER
  cover(38, 660, 235, 36);
  drawWrapped(`Address: ${fields.shipper || "-"}`, 42, 683, 13, 12, 225);

  // SHIP TO ← CONSIGNEE
  cover(28, 590, 285, 34);
  drawFitted(`Company: ${fields.consignee || "-"}`, 32, 613, 14, 275);
  if (fields.address) {
    drawFitted(`Address: ${fields.address}`, 32, 599, 12, 275, regular);
  }

  // B/L # ← B/L
  cover(405, 672, 190, 24);
  drawFitted(fields.bL || "-", 407, 680, 17, 185);

  // Container # ← Container
  cover(455, 568, 136, 26);
  drawFitted(fields.container || "-", 456, 577, 18, 132);

  // CUSTOMER ORDER INFORMATION 表格第一行
  cover(28, 360, 94, 20);
  drawFitted(fields.container || "-", 31, 368, 14, 88);
  cover(268, 360, 105, 20);
  drawFitted(fields.type || "-", 271, 368, 14, 100);
  cover(360, 360, 80, 20);
  drawFitted(fields.qty || "-", 363, 368, 14, 76);
  cover(445, 360, 82, 20);
  drawFitted(fields.weight || "-", 449, 368, 14, 78);

  const bytes = await pdfDoc.save();
  return { bytes, fields };
}
