export const JWT_SECRET = process.env.JWT_SECRET || 'sunsetsail-dev-secret-change-in-production';
export const PORT = Number(process.env.PORT) || 4000;
export const IS_PRODUCTION = process.env.NODE_ENV === 'production';
// Only mark the auth cookie Secure when the app is actually served over HTTPS
// (directly or via a TLS-terminating reverse proxy) — a Secure cookie is
// silently dropped by browsers on plain HTTP, which would lock everyone out.
// Defaults to off so a fresh plain-HTTP deploy works; set COOKIE_SECURE=true
// once HTTPS is in front of it.
export const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';
