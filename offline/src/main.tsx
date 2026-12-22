import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './i18n';
import './index.css';
import './styles/maapetit.css';
import { useLocalSettings } from './lib/settings';
import { applyResolvedTheme, resolveThemeMode, systemPrefersDark } from './lib/theme';

// 首次绘制前先写入主题变量，避免亮暗闪烁（FR-04）。
applyResolvedTheme(resolveThemeMode(useLocalSettings.getState().theme, systemPrefersDark()));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
