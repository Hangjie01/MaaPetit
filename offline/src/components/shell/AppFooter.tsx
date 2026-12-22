import { ExternalLink, Github, ShieldCheck } from 'lucide-react';
import {
  APP_NAME, APP_VERSION, LICENSE_ID, LICENSE_URL, SOURCE_URL, UPSTREAM_COMMIT, UPSTREAM_REPO_URL,
} from '@/lib/appInfo';

/**
 * 页脚常驻（FR-35 / L-02 / L-03）：版本号、对应源码、许可证、非官方声明四要素。
 * 移动端收敛为一行紧凑排版，四项都不隐藏。外链均为普通 <a>，不发起任何运行时请求。
 */
export function AppFooter() {
  return (
    <footer className="shrink-0 border-t border-border bg-bg-secondary text-[11px] leading-4 text-text-secondary">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 sm:gap-x-3 sm:px-5">
        <span className="font-semibold text-text-primary">
          <span className="hidden sm:inline">{APP_NAME} </span>v{APP_VERSION}
        </span>
        <span aria-hidden className="text-text-muted">·</span>
        <a
          href={SOURCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 underline-offset-2 hover:text-text-primary hover:underline"
          title={`对应源码（${UPSTREAM_COMMIT} 基线）`}
        >
          对应源码
          <ExternalLink className="h-3 w-3" aria-hidden />
        </a>
        <span aria-hidden className="text-text-muted">·</span>
        <a
          href={LICENSE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 underline-offset-2 hover:text-text-primary hover:underline"
        >
          <ShieldCheck className="h-3 w-3" aria-hidden />
          {LICENSE_ID}
        </a>
        <span aria-hidden className="text-text-muted">·</span>
        <span className="sm:hidden">非官方</span>
        <span className="hidden sm:inline">非官方工具，与游戏官方无关</span>
        <span className="ms-auto hidden items-center gap-1 text-text-muted lg:inline-flex">
          <Github className="h-3 w-3" aria-hidden />
          衍生自
          <a
            href={UPSTREAM_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-2 hover:text-text-primary hover:underline"
          >
            MaaPetit
          </a>
          <span>@{UPSTREAM_COMMIT}</span>
        </span>
      </div>
    </footer>
  );
}
