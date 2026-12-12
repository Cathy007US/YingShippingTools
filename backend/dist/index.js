import "dotenv/config";
import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bolRouter from "./routes/bol.js";
import doRouter from "./routes/do.js";
import authRouter from "./routes/auth.js";
const PORT = Number(process.env.PORT ?? 3004);
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5174";
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STATIC_DIR = path.join(ROOT_DIR, "frontend", "dist");
const hasStatic = fs.existsSync(path.join(STATIC_DIR, "index.html"));
const app = express();
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: "2mb" }));
app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "bol-generator" });
});
app.use("/api/bol", bolRouter);
app.use("/api/do", doRouter);
app.use("/api/auth", authRouter);
if (hasStatic) {
    // 生产/本地包模式：一个端口同时提供前端页面与 API
    app.use(express.static(STATIC_DIR));
    app.get("*", (req, res, next) => {
        if (req.path.startsWith("/api/")) {
            next();
            return;
        }
        res.sendFile(path.join(STATIC_DIR, "index.html"));
    });
}
else {
    app.get("/", (_req, res) => {
        res
            .type("text")
            .send("前端尚未构建。请运行 npm run build，或使用 npm run dev 启动开发服务。");
    });
}
app.use((_req, res) => {
    res.status(404).json({ error: "接口不存在" });
});
app.listen(PORT, () => {
    console.log(hasStatic
        ? `生成 BOL 已启动：http://localhost:${PORT}`
        : `BOL API 服务已启动：http://localhost:${PORT}`);
});
