const pad = (value: number) => String(value).padStart(2, "0");

/** 统一输出模板当前使用的 MM/DD/YYYY 格式 */
export function formatUsDate(year: number, month: number, day: number): string {
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return "";
  }
  return `${pad(month)}/${pad(day)}/${year}`;
}

export function todayUsDate(): string {
  const now = new Date();
  return formatUsDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** 接受 MM/DD/YYYY、YYYY-MM-DD、MM-DD-YYYY 等写法，统一成 MM/DD/YYYY；无法识别时回退当天 */
export function normalizeUsDate(value: string): string {
  const raw = value.trim();
  if (!raw) return todayUsDate();

  const iso = raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (iso) {
    return formatUsDate(Number(iso[1]), Number(iso[2]), Number(iso[3])) || todayUsDate();
  }

  const us = raw.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (us) {
    const yearPart = us[3];
    const year = yearPart.length === 2 ? 2000 + Number(yearPart) : Number(yearPart);
    return formatUsDate(year, Number(us[1]), Number(us[2])) || todayUsDate();
  }

  return todayUsDate();
}
