import { Router } from "express";
import multer from "multer";
import { extractFromPdf } from "../services/extract.js";
import { generateBolPdf } from "../services/bolPdf.js";
const router = Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 25 * 1024 * 1024 },
    fileFilter: (_req, file, callback) => {
        const isPdf = file.mimetype === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf");
        if (!isPdf) {
            callback(new Error("只支持 PDF 文件"));
            return;
        }
        callback(null, true);
    },
});
const handleUpload = (req, res, next) => {
    upload.single("file")(req, res, (error) => {
        if (error) {
            const message = error instanceof Error ? error.message : "上传失败";
            res.status(400).json({ error: message });
            return;
        }
        next();
    });
};
/** 上传源 PDF，提取 BOL 字段到 textarea 文本 */
router.post("/extract", handleUpload, async (req, res) => {
    try {
        if (!req.file) {
            res.status(400).json({ error: "请选择要上传的 PDF 文件" });
            return;
        }
        const result = await extractFromPdf(new Uint8Array(req.file.buffer));
        res.json({
            text: result.text,
            fields: result.fields,
            containers: result.fields.containers,
            pageCount: result.pageCount,
            fileName: req.file.originalname,
        });
    }
    catch (error) {
        console.error("提取 PDF 失败:", error);
        res.status(500).json({ error: "PDF 解析失败，请确认文件是否为可读取的 PDF" });
    }
});
/** 根据 textarea 内容生成填充后的 BOL PDF */
router.post("/generate", async (req, res) => {
    try {
        const content = typeof req.body?.content === "string" ? req.body.content : "";
        if (!content.trim()) {
            res.status(400).json({ error: "BOL 内容不能为空" });
            return;
        }
        const { bytes, fields } = await generateBolPdf(content);
        const safeName = (fields.container || "BOL").replace(/[^A-Za-z0-9_-]/g, "");
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `inline; filename="BOL_${safeName}.pdf"`);
        res.setHeader("Content-Length", String(bytes.byteLength));
        res.send(Buffer.from(bytes));
    }
    catch (error) {
        console.error("生成 BOL 失败:", error);
        res.status(500).json({ error: "生成 BOL PDF 失败，请稍后重试" });
    }
});
export default router;
