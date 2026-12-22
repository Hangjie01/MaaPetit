/** 测试用的内存 localStorage 替身：支持配额注入与命名空间断言。 */
export interface FakeStorage extends Storage {
  dump(): Record<string, string>;
  failWritesWhen(predicate: ((key: string, value: string) => boolean) | null): void;
}

export function createFakeStorage(initial: Record<string, string> = {}): FakeStorage {
  const map = new Map<string, string>(Object.entries(initial));
  let shouldFail: ((key: string, value: string) => boolean) | null = null;

  const storage = {
    get length() {
      return map.size;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      if (shouldFail?.(key, value)) {
        throw new Error('QuotaExceededError');
      }
      map.set(key, String(value));
    },
    removeItem(key: string) {
      map.delete(key);
    },
    clear() {
      map.clear();
    },
    dump() {
      return Object.fromEntries(map);
    },
    failWritesWhen(predicate: ((key: string, value: string) => boolean) | null) {
      shouldFail = predicate;
    },
  };
  return storage as FakeStorage;
}
