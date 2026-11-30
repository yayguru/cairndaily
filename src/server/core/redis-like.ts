export type ZMember = { score: number; member: string };

export type RedisLike = {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string): Promise<void>;
  del(...keys: string[]): Promise<void>;
  incrBy(key: string, n: number): Promise<number>;
  zAdd(key: string, member: ZMember): Promise<void>;
  zRange(
    key: string,
    start: number,
    stop: number,
    options?: { reverse?: boolean }
  ): Promise<string[]>;
  zScore(key: string, member: string): Promise<number | undefined>;
};
