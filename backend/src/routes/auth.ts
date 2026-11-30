import { Router } from "express";
import { appendLoginRecord, getRecentLogins } from "../services/loginDb.js";

const router = Router();

const USERNAME = process.env.AUTH_USER ?? "admin";
const PASSWORD = process.env.AUTH_PASSWORD ?? "admin";

/** 登录：账号密码均为 admin，成功后写入一条登录记录 */
router.post("/login", async (req, res) => {
  const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (username !== USERNAME || password !== PASSWORD) {
    res.status(401).json({ error: "用户名或密码错误" });
    return;
  }

  try {
    const logins = await appendLoginRecord(username);
    res.json({ user: username, logins });
  } catch (error) {
    console.error("写入登录记录失败:", error);
    res.status(500).json({ error: "登录记录写入失败" });
  }
});

/** 最近 3 条登录记录 */
router.get("/logins", async (_req, res) => {
  try {
    res.json({ logins: await getRecentLogins() });
  } catch (error) {
    console.error("读取登录记录失败:", error);
    res.status(500).json({ error: "登录记录读取失败" });
  }
});

export default router;
