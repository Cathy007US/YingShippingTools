import "dotenv/config";
import express from "express";
import cors from "cors";
import bolRouter from "./routes/bol.js";

const PORT = Number(process.env.PORT ?? 3004);
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5174";

const app = express();

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "bol-generator" });
});

app.use("/api/bol", bolRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "接口不存在" });
});

app.listen(PORT, () => {
  console.log(`BOL API 服务已启动：http://localhost:${PORT}`);
});
