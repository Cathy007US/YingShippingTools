import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { normalizeUsDate, todayUsDate } from "./date.js";
const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const emptyFields = () => ({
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
 * 把标签映射为内部字段名。支持：
 * - 模板标题与 PDF 标题不同时：DESCRIPTION(TYPE):、SHIP FROM(SHIPPER):
 * - 同名时直接用模板标题：Date:、Container No.:、B/L #:、QTY:
 * - 历史写法：DATE:、TYPE:、SHIPPER:、Container: 等
 * 括号内、括号外的名称任一命中即可。
 */
function labelToField(label) {
    const raw = label.replace(/\s+/g, " ").trim().toLowerCase();
    const names = [raw];
    const paren = raw.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
    if (paren) {
        names.push(paren[1].trim(), paren[2].trim());
    }
    for (const name of names) {
        const key = name.replace(/[.#]/g, "").trim();
        if (/^(date|bol date|日期|date of issue)$/.test(key))
            return "date";
        if (/^container/.test(key))
            return "container";
        if (/^b\/l|^bl /.test(key) || key === "bl")
            return "bL";
        if (/^description|^type$/.test(key))
            return "type";
        if (/^weight|^weight\/gw/.test(key))
            return "weight";
        if (/^ship\s*from|^shipper/.test(key))
            return "shipper";
        if (/^ship\s*to\s*address|^address$/.test(key))
            return "address";
        if (/^ship\s*to|^consignee/.test(key))
            return "consignee";
        if (/^qty|^quantity/.test(key))
            return "qty";
    }
    return null;
}
/**
 * 解析 textarea 文本。同时兼容换行分隔和 "Container:xxx,B/L:yyy" 逗号分隔格式。
 * 只会在 KEY: 之前切分，因此值内部的逗号（如 "CO.,LTD."）会被保留。
 */
export function parseBolText(text) {
    const fields = emptyFields();
    // 标签可以由字母/中文/空格/括号/斜杠/# 等组成，直到冒号；无法识别的标签会被跳过
    const keyPattern = /(?:^|[,\n;])\s*([^\n:,;]{1,60}?)\s*:/g;
    const matches = [...text.matchAll(keyPattern)].filter((match) => labelToField(match[1]) !== null);
    for (let i = 0; i < matches.length; i++) {
        const match = matches[i];
        const field = labelToField(match[1]);
        if (!field)
            continue;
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
export async function generateBolPdf(text) {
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
    const cover = (x, y, width, height) => {
        page.drawRectangle({ x, y, width, height, color: white, opacity: 1 });
    };
    const drawFitted = (value, x, y, size, maxWidth, font = bold) => {
        let fontSize = size;
        while (fontSize > 6 && font.widthOfTextAtSize(value, fontSize) > maxWidth) {
            fontSize -= 0.5;
        }
        page.drawText(value, { x, y, size: fontSize, font, color: ink });
    };
    const drawWrapped = (value, x, y, lineHeight, size, maxWidth, font = regular) => {
        const words = value.split(/\s+/).filter(Boolean);
        const lines = [];
        let current = "";
        for (const word of words) {
            const candidate = current ? `${current} ${word}` : word;
            if (current && font.widthOfTextAtSize(candidate, size) > maxWidth) {
                lines.push(current);
                current = word;
            }
            else {
                current = candidate;
            }
        }
        if (current)
            lines.push(current);
        lines.slice(0, 2).forEach((line, index) => {
            page.drawText(line, { x, y: y - index * lineHeight, size, font, color: ink });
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
    // CONSIGNEE 含 INC / INCORPORATED 时按公司处理：Company 用 12pt 常规字体（与 SHIP FROM 的 Address 一致），
    // Address 用 14pt 加粗并自动折行（最多两行），避免 drawFitted 为塞进一行而把字号压小。
    // 否则合并为一行 Address，避免出现两个重复的 Address 标签。
    cover(28, 582, 285, 42);
    const consignee = fields.consignee || "-";
    const isCompany = /\b(?:INC|INCORPORATED)\b/i.test(consignee);
    if (isCompany) {
        drawFitted(`Company: ${consignee}`, 32, 613, 12, 275, regular);
        if (fields.address) {
            drawWrapped(`Address: ${fields.address}`, 32, 599, 15, 14, 275, bold);
        }
    }
    else {
        const singleLine = fields.address && !consignee.includes(fields.address)
            ? `${consignee}, ${fields.address}`
            : consignee;
        drawWrapped(`Address: ${singleLine}`, 32, 613, 15, 14, 275, bold);
    }
    // B/L # ← B/L
    // 模板右侧表格竖线在 x≈592.4，白矩形右边缘收到 591 以内，避免把竖线盖掉造成断线。
    cover(405, 672, 186, 24);
    drawFitted(fields.bL || "-", 407, 680, 17, 182);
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
