/** ブラウザ保存は使えない環境もあるので必ず握りつぶす */
export const safeStorage = {
  get(store: "local" | "session", key: string): string | null {
    try {
      return (store === "local" ? localStorage : sessionStorage).getItem(key);
    } catch {
      return null;
    }
  },
  set(store: "local" | "session", key: string, value: string): void {
    try {
      (store === "local" ? localStorage : sessionStorage).setItem(key, value);
    } catch {
      /* 保存できなくても動作は続ける */
    }
  },
};
