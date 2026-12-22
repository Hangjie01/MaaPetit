import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import zhCN from './locales/zh-CN';

/**
 * 离线版只提供简体中文：保留 i18next 调用形态，避免改动业务里的 t() 调用。
 * 资源在构建时同步初始化，Node 测试环境也可直接使用。
 */
export type SupportedLanguage = 'zh-CN';

/** 固定返回 zh-CN；保留参数是为了不改动上游工具函数的调用签名。 */
export function uiLanguage(_language?: string | null): SupportedLanguage {
  return 'zh-CN';
}

i18n.on('languageChanged', (language) => {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = language;
  }
});

i18n.use(initReactI18next).init({
  resources: { 'zh-CN': { translation: zhCN } },
  lng: 'zh-CN',
  supportedLngs: ['zh-CN'],
  fallbackLng: 'zh-CN',
  initImmediate: false,
  showSupportNotice: false,
  interpolation: { escapeValue: false },
});

if (typeof document !== 'undefined' && document.documentElement) {
  document.documentElement.lang = 'zh-CN';
}

export default i18n;
