import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

type CookieSameSite = 'strict' | 'lax' | 'none';

function parseCookieSameSite(raw?: string): CookieSameSite {
  const normalized = (raw || '').toLowerCase().trim();
  if (normalized === 'strict' || normalized === 'lax' || normalized === 'none') {
    return normalized;
  }
  return 'lax';
}

const cookieSameSite = parseCookieSameSite(process.env.COOKIE_SAME_SITE);

export const env = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  cookieSameSite,
  cookieSecure: process.env.NODE_ENV === 'production' || cookieSameSite === 'none',

  // Firebase
  firebaseServiceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '../serviceAccountKey.json',

  // JWT
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'fallback_access_secret_2026',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'fallback_refresh_secret_2026',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',

  // CORS & Client
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  corsAllowedOrigins: (process.env.CORS_ALLOWED_ORIGINS || 'http://localhost:5173').split(','),

  // SMTP Email
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: process.env.EMAIL_FROM || 'Skipli Sales <no-reply@skipli.com>',
};
