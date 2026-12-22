import { useEffect, useState } from 'react';
import { ensurePinyinEngine, isPinyinEngineReady, subscribePinyinEngine } from '@/utils/pinyinSearch';

/**
 * 在浏览器空闲时懒加载本地拼音词典，并在就绪后触发一次重渲染，
 * 让已经输入的拼音查询立刻生效；词典不随工具初始 chunk 加载（NFR-01）。
 */
export function usePinyinEngineReady(): boolean {
  const [ready, setReady] = useState(isPinyinEngineReady);

  useEffect(() => {
    if (ready) return;
    const unsubscribe = subscribePinyinEngine(() => setReady(true));
    let idleHandle: number | undefined;
    let timer: number | undefined;
    const load = () => { void ensurePinyinEngine(); };
    if (typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(load, { timeout: 1200 });
    } else {
      timer = window.setTimeout(load, 0);
    }
    return () => {
      unsubscribe();
      if (idleHandle !== undefined) window.cancelIdleCallback?.(idleHandle);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [ready]);

  return ready;
}
