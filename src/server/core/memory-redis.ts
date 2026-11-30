import type { RedisLike, ZMember } from './redis-like';

export class MemoryRedis implements RedisLike {
  readonly strings = new Map<string, string>();
  readonly zsets = new Map<string, Map<string, number>>();

  async get(key: string): Promise<string | undefined> {
    return this.strings.get(key);
  }

  async set(key: string, value: string): Promise<void> {
    this.strings.set(key, value);
  }

  async del(...keys: string[]): Promise<void> {
    for (const key of keys) {
      this.strings.delete(key);
      this.zsets.delete(key);
    }
  }

  async incrBy(key: string, n: number): Promise<number> {
    const next = (Number(this.strings.get(key) ?? '0') || 0) + n;
    this.strings.set(key, String(next));
    return next;
  }

  async zAdd(key: string, member: ZMember): Promise<void> {
    const current = this.zsets.get(key) ?? new Map<string, number>();
    current.set(member.member, member.score);
    this.zsets.set(key, current);
  }

  async zRange(
    key: string,
    start: number,
    stop: number,
    options?: { reverse?: boolean }
  ): Promise<string[]> {
    const current = this.zsets.get(key);
    if (!current) return [];
    const ranked = [...current.entries()].sort((a, b) =>
      options?.reverse
        ? b[1] - a[1] || a[0].localeCompare(b[0])
        : a[1] - b[1] || a[0].localeCompare(b[0])
    );
    const end = stop < 0 ? ranked.length + stop + 1 : stop + 1;
    return ranked.slice(start, end).map(([member]) => member);
  }

  async zScore(key: string, member: string): Promise<number | undefined> {
    return this.zsets.get(key)?.get(member);
  }
}
