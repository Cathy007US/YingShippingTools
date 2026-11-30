import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export type LoginRecord = {
  user: string;
  time: string;
};

/** 本地数据库文件：C 盘用户目录下的 JSON 文件，可通过 LOGIN_DB_PATH 覆盖 */
const DB_PATH = path.resolve(
  process.env.LOGIN_DB_PATH ?? path.join(os.homedir(), "YingShippingTools", "logins.json")
);
const MAX_RECORDS = 3;

async function readRecords(): Promise<LoginRecord[]> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LoginRecord =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as LoginRecord).user === "string" &&
        typeof (item as LoginRecord).time === "string"
    );
  } catch {
    return [];
  }
}

/** 追加一条登录记录，只保留最近 MAX_RECORDS 条（最新的在最前） */
export async function appendLoginRecord(user: string): Promise<LoginRecord[]> {
  const records = await readRecords();
  const next = [{ user, time: new Date().toISOString() }, ...records].slice(0, MAX_RECORDS);
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(next, null, 2), "utf-8");
  return next;
}

/** 读取最近登录记录 */
export async function getRecentLogins(): Promise<LoginRecord[]> {
  const records = await readRecords();
  return records.slice(0, MAX_RECORDS);
}
