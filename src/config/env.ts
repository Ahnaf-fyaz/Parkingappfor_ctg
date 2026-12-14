import crypto from 'crypto';

const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');

export const ENV = {
  PORT: Number(process.env.PORT || 3000),
  JWT_SECRET: process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
    ? process.env.JWT_SECRET
    : runtimeFallbackSecret,
  PLATFORM_FEE_RATE: 0.1,
  ADMIN_EMAIL_BOOTSTRAP: 'ravenravioli42@gmail.com',
};
