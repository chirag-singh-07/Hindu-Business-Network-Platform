import { z } from 'zod';

const emptyToUndefined = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const emailFromSchema = z.string().trim().refine(
  (value) => {
    const displayNameSender = /^(?:"[^"\r\n]+"|[^"<>\r\n]+)\s+<([^<>\s]+)>$/.exec(
      value,
    );
    const address = displayNameSender?.[1] ?? value;
    return z.email().safeParse(address).success;
  },
  { message: 'Invalid email address or sender format' },
);

const environmentSchema = z.object({
  NODE_ENV: z.preprocess(
    emptyToUndefined,
    z.enum(['development', 'test', 'production']).default('development'),
  ),
  BIND_HOST: z.enum(['127.0.0.1','0.0.0.0']).default('0.0.0.0'),
  PORT: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(65535).default(3000),
  ),
  API_PREFIX: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .regex(/^[a-zA-Z0-9/-]+$/)
      .default('api/v1'),
  ),
  CORS_ORIGINS: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .default(
        'http://localhost:3001,http://localhost:3002,http://localhost:3003,http://localhost:3005',
      ),
  ),
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//),
  AUTH_ACCESS_TOKEN_SECRET: z.string().min(32),
  AUTH_ACCESS_TOKEN_TTL_SECONDS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(60).max(3600).default(900),
  ),
  AUTH_REFRESH_TOKEN_TTL_DAYS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(90).default(30),
  ),
  AUTH_EMAIL_OTP_TTL_MINUTES: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(30).default(10),
  ),
  ADMIN_MFA_OTP_TTL_MINUTES: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(10).default(5),
  ),
  PAYMENT_PROVIDER: z.enum(['disabled', 'razorpay']).default('disabled'),
  RAZORPAY_KEY_ID: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  RAZORPAY_KEY_SECRET: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  RAZORPAY_WEBHOOK_SECRET: z.preprocess(emptyToUndefined, z.string().min(16).optional()),
  RESEND_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  EMAIL_FROM: z.preprocess(emptyToUndefined, emailFromSchema.optional()),
});

export type Environment = z.infer<typeof environmentSchema>;

export function validateEnvironment(
  input: Record<string, unknown>,
): Environment {
  const parsed = environmentSchema.safeParse(input);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return parsed.data;
}
