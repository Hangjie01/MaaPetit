import type { ReactNode } from 'react';
import { ExternalLink, Github, Leaf, Scale, ShieldAlert, ShieldCheck, Sprout } from 'lucide-react';
import { DataManagementCard } from '@/components/about/DataManagementCard';
import {
  APP_NAME, APP_VERSION, BUILD_TIME, DATA_VERSION, LICENSE_ID, LICENSE_URL,
  SOURCE_REPO_URL, SOURCE_URL, UPSTREAM_COMMIT, UPSTREAM_REPO_URL, formatBuildTime,
} from '@/lib/appInfo';

function Card({
  icon, title, children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-bg-secondary p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-bold text-text-primary">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent/12 text-accent" aria-hidden>{icon}</span>
        {title}
      </h2>
      <div className="mt-3 space-y-2 text-[13px] leading-6 text-text-secondary">{children}</div>
    </section>
  );
}

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-0.5 font-medium text-accent underline-offset-2 hover:underline"
    >
      {children}
      <ExternalLink className="h-3 w-3" aria-hidden />
    </a>
  );
}

/** 关于页（FR-34 / FR-36）：项目与上游关系、许可、来源、免责声明与反馈入口。 */
export default function AboutPage() {
  return (
    <div className="flex-1 overflow-y-auto bg-bg-canvas">
      <article className="mx-auto w-full max-w-[880px] space-y-4 px-4 py-6 sm:space-y-5 sm:px-6">
        <header className="flex items-start gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent text-on-accent" aria-hidden>
            <Sprout className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-text-primary">{APP_NAME}</h1>
            <p className="mt-1 text-[13px] leading-6 text-text-secondary">
              面向《星布谷地》玩家的离线规划工具：作物图鉴与堆肥配比、焕彩果王、今日菜市，
              以及花朵图鉴、配方反查与排阵求解。
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold">
              <span className="rounded-full border border-border bg-bg-tertiary px-2 py-0.5 text-text-secondary">非官方工具</span>
              <span className="rounded-full border border-border bg-bg-tertiary px-2 py-0.5 text-text-secondary">不连游戏</span>
              <span className="rounded-full border border-border bg-bg-tertiary px-2 py-0.5 text-text-secondary">数据只存本机</span>
              <span className="rounded-full border border-border bg-bg-tertiary px-2 py-0.5 text-text-secondary">纯离线可用</span>
            </div>
          </div>
        </header>

        <Card icon={<ShieldAlert className="h-4 w-4" />} title="免责声明与能力边界">
          <p>
            本工具为玩家自制的非官方项目，与米哈游及《星布谷地》的开发、发行方没有任何关联或授权关系。
          </p>
          <p>
            本工具<strong className="font-semibold text-text-primary">不连接游戏客户端、不读取内存或存档、不代替你点击或操作游戏、不修改客户端文件</strong>；
            所有库存、数量与进度都由你手动填写，数据仅保存在当前浏览器本地。
          </p>
        </Card>

        <Card icon={<Scale className="h-4 w-4" />} title="开源、署名与对应源码">
          <p>
            本项目衍生自{' '}
            <ExtLink href={UPSTREAM_REPO_URL}>architect9331/MaaPetit</ExtLink>
            {' '}(commit <code className="rounded bg-bg-tertiary px-1 py-0.5 text-[12px]">{UPSTREAM_COMMIT}</code>)，
            移除自动化与桌面端依赖、改为独立 Web / PWA 应用，并替换了图标与语言包；保留上游版权与署名。
          </p>
          <p>
            许可证：{LICENSE_ID}，<ExtLink href={LICENSE_URL}>查看 AGPL-3.0 许可全文</ExtLink>
            （随仓库的 LICENSE 文件发布）。
            依据 AGPL-3.0 第 13 条，线上版本对应的完整源码可在{' '}
            <ExtLink href={SOURCE_URL}>对应源码入口</ExtLink> 获取；如发现内容问题，欢迎通过{' '}
            <ExtLink href={`${SOURCE_REPO_URL}/issues/new/choose`}>GitHub Issues</ExtLink> 反馈。
          </p>
        </Card>

        <Card icon={<Leaf className="h-4 w-4" />} title="数据来源与校对说明">
          <p>
            作物、果王、肥料、花朵与配方数据均内嵌随包发布，不请求任何在线接口或远程图片：
            主要来自上游项目 MaaPetit 内嵌的图鉴数据（AGPL-3.0-only）；部分标签与说明整理自公开社区资料与 BWIKI（CC BY-SA 4.0）。
          </p>
          <p>
            数据版本：<strong className="font-semibold text-text-primary">{DATA_VERSION}</strong>。
            所有内容<strong className="font-semibold text-text-primary">仅作规划参考，以游戏内为准</strong>；游戏版本更新后请以游戏内实际数值为准。
          </p>
        </Card>

        <Card icon={<ShieldCheck className="h-4 w-4" />} title="版本信息">
          <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-[120px_1fr]">
            <dt className="text-text-muted">应用版本</dt>
            <dd className="font-medium text-text-primary">v{APP_VERSION}</dd>
            <dt className="text-text-muted">构建时间</dt>
            <dd className="tabular-nums">{formatBuildTime(BUILD_TIME)}</dd>
            <dt className="text-text-muted">上游基线</dt>
            <dd><code className="rounded bg-bg-tertiary px-1 py-0.5 text-[12px]">{UPSTREAM_COMMIT}</code></dd>
            <dt className="text-text-muted">许可证</dt>
            <dd>{LICENSE_ID}</dd>
          </dl>
        </Card>

        <DataManagementCard />

        <Card icon={<Github className="h-4 w-4" />} title="反馈与参与">
          <p>
            数据纠错、功能建议或离线使用问题，请前往{' '}
            <ExtLink href={`${SOURCE_REPO_URL}/issues/new/choose`}>GitHub Issues</ExtLink> 选择对应模板提交；
            反馈前请先确认问题能离线复现，并说明浏览器与设备型号。
          </p>
        </Card>
      </article>
    </div>
  );
}
