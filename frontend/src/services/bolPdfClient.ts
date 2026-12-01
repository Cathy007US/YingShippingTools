import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import templateUrl from "../assets/BOL_template.pdf?url";
import { normalizeUsDate, todayUsDate } from "./dateClient";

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

function labelToField(label: string): keyof BolFields | null {
  const raw = label.replace(/\s+/g, " ").trim().toLowerCase();
  const names = [raw];
  const paren = raw.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
  if (paren) {
    names.push(paren[1].trim(), paren[2].trim());
  }
  for (const name of names) {
    const key = name.replace(/[.#]/g, "").trim();
    if (/^(date|bol date|日期|date of issue)$/.test(key)) return "date";
    if (/^container/.test(key)) return "container";
    if (/^b\/l|^bl /.test(key) || key === "bl") return "bL";
    if (/^description|^type$/.test(key)) return "type";
    if (/^weight|^weight\/gw/.test(key)) return "weight";
    if (/^ship\s*from|^shipper/.test(key)) return "shipper";
    if (/^ship\s*to\s*address|^address$/.test(key)) return "address";
    if (/^ship\s*to|^consignee/.test(key)) return "consignee";
    if (/^qty|^quantity/.test(key)) return "qty";
  }
  return null;
}

export function parseBolText(text: string): BolFields {
  const fields = emptyFields();
  const keyPattern = /(?:^|[,\n;])\s*([^\n:,;]{1,60}?)\s*:/g;
  const matches = [...text.matchAll(keyPattern)].filter((match) => labelToField(match[1]) !== null);

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const field = labelToField(match[1]);
    if (!field) continue;
    const start = (match.index ?? 0) + match[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index ?? text.length : text.length;
    const value = text
      .slice(start, end)
      .trim()
      .replace(/[,;\n]+$/, "")
      .trim();

    fields[field] = value;
  }

  return fields;
}

let templateBytesPromise: Promise<Uint8Array> | null = null;

function loadTemplateBytes(): Promise<Uint8Array> {
  if (!templateBytesPromise) {
    // templateUrl 在构建时内联为 data URI，file:// 下也可读取
    templateBytesPromise = fetch(templateUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`读取 BOL 模板失败（${response.status}）`);
        return response.arrayBuffer();
      })
      .then((buffer) => new Uint8Array(buffer));
  }
  return templateBytesPromise;
}

export async function generateBolPdf(text: string): Promise<Uint8Array> {
  const fields = parseBolText(text);
  const templateBytes = await loadTemplateBytes();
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
    maxWidth: number,
    font = regular
  ) => {
    const words = value.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (current && font.widthOfTextAtSize(candidate, size) > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
    lines.slice(0, 2).forEach((line, index) => {
      page.drawText(line, { x, y: y - index * lineHeight, size, font, color: ink });
    });
  };

  const displayDate = normalizeUsDate(fields.date || todayUsDate());
  cover(20, 724, 150, 14);
  drawFitted(`Date: ${displayDate}`, 24, 729, 10, 140, regular);

  cover(38, 660, 235, 36);
  drawWrapped(`Address: ${fields.shipper || "-"}`, 42, 683, 13, 12, 225);

  cover(28, 582, 285, 42);
  const consignee = fields.consignee || "-";
  const isCompany = /\b(?:INC|INCORPORATED)\b/i.test(consignee);
  if (isCompany) {
    drawFitted(`Company: ${consignee}`, 32, 613, 12, 275, regular);
    if (fields.address) {
      drawWrapped(`Address: ${fields.address}`, 32, 599, 15, 14, 275, bold);
    }
  } else {
    const singleLine = fields.address && !consignee.includes(fields.address)
      ? `${consignee}, ${fields.address}`
      : consignee;
    drawWrapped(`Address: ${singleLine}`, 32, 613, 15, 14, 275, bold);
  }

  cover(405, 672, 186, 24);
  drawFitted(fields.bL || "-", 407, 680, 17, 182);

  cover(455, 568, 136, 26);
  drawFitted(fields.container || "-", 456, 577, 18, 132);

  cover(28, 360, 94, 20);
  drawFitted(fields.container || "-", 31, 368, 14, 88);
  cover(268, 360, 105, 20);
  drawFitted(fields.type || "-", 271, 368, 14, 100);
  cover(360, 360, 80, 20);
  drawFitted(fields.qty || "-", 363, 368, 14, 76);
  cover(445, 360, 82, 20);
  drawFitted(fields.weight || "-", 449, 368, 14, 78);

  return await pdfDoc.save();
}
