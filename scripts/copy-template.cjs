/** 保持前端内联用的模板（BOL / DO）与后端模板一致 */
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const targetDir = path.join(root, "frontend", "src", "assets");
fs.mkdirSync(targetDir, { recursive: true });

for (const name of ["BOL_template.pdf", "DO_template.pdf"]) {
  const source = path.join(root, "backend", "templates", name);
  if (!fs.existsSync(source)) {
    console.warn(`${name} 不存在，跳过同步`);
    continue;
  }
  fs.copyFileSync(source, path.join(targetDir, name));
  console.log(`${name} 已同步到前端内联资源`);
}
