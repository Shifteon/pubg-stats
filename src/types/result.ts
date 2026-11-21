export type Err = string;

export type Result<T, Err> =
  | { ok: true; data: T; error: null }
  | { ok: false; data: null; error: Err };

export const ok = <T>(data: T): Result<T, never> => ({
  ok: true,
  data,
  error: null,
});

export const err = (error: Err): Result<never, Err> => ({
  ok: false,
  data: null,
  error,
});
