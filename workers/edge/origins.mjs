export function allowedOrigin(origin, env) {
  if (!origin) return false;
  if (origin === env.APP_ORIGIN) return true;
  try {
    const extra = JSON.parse(env.ADDITIONAL_APP_ORIGINS || '[]');
    return Array.isArray(extra) && extra.some(value => typeof value === 'string'
      && value.startsWith('https://') && new URL(value).origin === value && value === origin);
  } catch { return false; }
}
