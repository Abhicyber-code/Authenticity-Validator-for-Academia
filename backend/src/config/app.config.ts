import { registerAs } from '@nestjs/config';

export const appConfig = registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 4000,
  host: process.env.HOST || 'localhost',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  logLevel: process.env.LOG_LEVEL || 'info',
  enableLogging: process.env.ENABLE_LOGGING === 'true',
  maxFileSize: process.env.MAX_FILE_SIZE || '10MB',
  allowedFileTypes: process.env.ALLOWED_FILE_TYPES?.split(',') || ['pdf', 'jpg', 'jpeg', 'png'],
  uploadPath: process.env.UPLOAD_PATH || './uploads',
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS, 10) || 12,
  rateLimitWindow: process.env.RATE_LIMIT_WINDOW || '15m',
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
}));