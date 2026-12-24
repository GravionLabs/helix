// Types of resolve.mjs for the specs that are type-checked (ng test).
export function resolveTokens(
  data: object,
  options?: { darkSelector?: string; components?: boolean | string[] },
): { css: string; json: Record<'light' | 'dark', Record<string, string>> };
