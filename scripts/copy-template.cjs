/** 保持前端内联用的 BOL 模板与后端模板一致 */
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const source = path.join(root, "backend", "templates", "BOL_template.pdf");
const targetDir = path.join(root, "frontend", "src", "assets");
const target = path.join(targetDir, "BOL_template.pdf");

fs.mkdirSync(targetDir, { recursive: true });
fs.copyFileSync(source, target);
console.log("BOL 模板已同步到前端内联资源");
