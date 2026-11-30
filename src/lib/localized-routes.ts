/** Only these detail route families currently have EN, HI and MR pages. */
export function normalizeSeoPath(path: string): string {
  const absolute = path.startsWith('/') ? path : `/${path}`;
  return absolute.replace(/\/+$/, '') || '/';
}
export function getLocalizedPaths(path: string): Record<'en' | 'mr' | 'hi' | 'x-default', string> | undefined {
  const base = normalizeSeoPath(path).replace(/^\/(mr|hi)(?=\/|$)/, '') || '/';
  if (!/^\/(places|destinations|guides|blog)\/[^/]+$/.test(base)) return undefined;
  return { en: base, mr: `/mr${base}`, hi: `/hi${base}`, 'x-default': base };
}
