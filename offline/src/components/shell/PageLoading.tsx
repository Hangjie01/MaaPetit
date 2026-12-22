import { Info, Sprout } from 'lucide-react';

export function PageLoading({ label = '正在载入…' }: { label?: string }) {
  return (
    <div className="flex flex-1 items-center justify-center gap-2 px-6 py-16 text-sm text-text-secondary" role="status" aria-live="polite">
      <Sprout className="h-4 w-4 animate-pulse text-accent" aria-hidden />
      <span>{label}</span>
    </div>
  );
}

export function BrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl bg-accent text-on-accent ${className}`} aria-hidden>
      <Sprout className="h-[58%] w-[58%]" strokeWidth={2.4} />
    </span>
  );
}

export function AboutGlyph() {
  return <Info className="h-4 w-4" aria-hidden />;
}
