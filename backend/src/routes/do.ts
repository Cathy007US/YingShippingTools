import { Router, type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import { fillDoPdfFromFile } from "../services/doPdf.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const isPdf = file.mimetype === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      callback(new Error("PDF files only"));
      return;
    }
    callback(null, true);
  },
});

const handleUpload = (req: Request, res: Response, next: NextFunction) => {
  upload.single("file")(req, res, (error: unknown) => {
    if (error) {
      const message = error instanceof Error ? error.message : "Upload failed";
      res.status(400).json({ error: message });
      return;
    }
    next();
  });
};

/** 上传 DELIVERY ORDER PDF + 地址，在 FOR DELIVERY TO 空白框填入地址，返回生成的 PDF */
router.post("/generate", handleUpload, async (req, res) => {
  try {
    const address = typeof req.body?.address === "string" ? req.body.address : "";
    if (!address.trim()) {
      res.status(400).json({ error: "请输入要填写的地址" });
      return;
    }

    // 未上传文件时服务端使用内置默认 DO 模板
    const bytes = await fillDoPdfFromFile(req.file ? new Uint8Array(req.file.buffer) : null, address);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Length", String(bytes.byteLength));
    res.send(Buffer.from(bytes));
  } catch (error) {
    console.error("生成 DO 失败:", error);
    res.status(500).json({ error: "生成 DO PDF 失败，请确认文件是否为可读取的 PDF" });
  }
});

export default router;
