// Read lazily so tests (and `next start` with different env) always see the current values.
export const config = {
  get jwtSecret(): string {
    return process.env.JWT_SECRET ?? 'betlab-local-secret';
  },
  get testMode(): boolean {
    return process.env.TEST_MODE === 'true';
  },
  get buggy(): string {
    return process.env.BUGGY ?? 'false';
  },
};
