import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import {
  translations,
  type Language,
  type TranslationKey,
} from "./translations";

const STORAGE_KEY = "bol-generator-language";

type I18nValue = {
  lang: Language;
  setLang: (language: Language) => void;
  t: (key: TranslationKey, params?: Record<string, string>) => string;
  tError: (message: string) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

const backendErrorKeys: Record<string, TranslationKey> = {
  "只支持 PDF 文件": "errorPdfOnlyServer",
  "请选择要上传的 PDF 文件": "errorSelectFile",
  "PDF 解析失败，请确认文件是否为可读取的 PDF": "errorPdfParse",
  "BOL 内容不能为空": "errorEmptyBol",
  "生成 BOL PDF 失败，请稍后重试": "errorGenerate",
  接口不存在: "errorEndpoint",
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    // 可通过 ?lang=cn / ?lang=en 直接指定，便于分享和排查；默认英文
    const fromQuery = new URLSearchParams(window.location.search).get("lang");
    if (fromQuery === "cn" || fromQuery === "en") return fromQuery;
    try {
      return localStorage.getItem(STORAGE_KEY) === "cn" ? "cn" : "en";
    } catch {
      return "en";
    }
  });

  const setLang = (language: Language) => {
    setLangState(language);
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // 隐私模式下 localStorage 不可用时忽略
    }
  };

  const value = useMemo<I18nValue>(() => {
    const t: I18nValue["t"] = (key, params) => {
      const template = translations[lang][key];
      if (!params) return template;
      return template.replace(/\{(\w+)\}/g, (_match, name: string) => params[name] ?? "");
    };

    const tError: I18nValue["tError"] = (message) => {
      const requestFailed = message.match(/^请求失败（(\d+)）/);
      if (requestFailed) return `${t("errorRequestFailed")} (${requestFailed[1]})`;
      const key = backendErrorKeys[message];
      return key ? t(key) : message;
    };

    return { lang, setLang, t, tError };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside I18nProvider");
  return context;
}
