const pad = (value: number) => String(value).padStart(2, "0");

/** 把日期对象转换成模板使用的 MM/DD/YYYY */
export function formatUsDate(date: Date): string {
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()}`;
}

export function todayUsDate(): string {
  return formatUsDate(new Date());
}

/** MM/DD/YYYY → YYYY-MM-DD，供 <input type="date"> 使用 */
export function toInputDate(value: string): string {
  const match = value.trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  return match ? `${match[3]}-${pad(Number(match[1]))}-${pad(Number(match[2]))}` : "";
}

const DATE_LABEL = "(?:DATE(?:\\s*\\(\\s*DATE\\s*\\))?|日期)";
const DATE_LINE = `(^|[\\n,;])(\\s*)(${DATE_LABEL})(\\s*:\\s*)([^\\n,;]*)`;

/** 从 textarea 文本中读取 DATE 字段，缺失时取当天 */
export function readDateInput(text: string): string {
  const match = text.match(new RegExp(`(?:^|[\\n,;])\\s*${DATE_LABEL}\\s*:\\s*([^\\n,;]+)`, "i"));
  if (!match) return toInputDate(todayUsDate());
  return toInputDate(match[1].trim()) || toInputDate(todayUsDate());
}

/** 把日期选择器的值写回 textarea，保留其余内容（保留原有标签写法） */
export function writeDateInput(text: string, inputDate: string): string {
  const valueParts = inputDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!valueParts) return text;
  const value = `${valueParts[2]}/${valueParts[3]}/${valueParts[1]}`;

  const linePattern = new RegExp(DATE_LINE, "i");
  if (linePattern.test(text)) {
    return text.replace(
      linePattern,
      (_whole, prefix: string, spaces: string, _key: string, separator: string) =>
        `${prefix}${spaces}${_key}${separator}${value}`
    );
  }
  return `${text.trimEnd()}\nDate:${value}`;
}
