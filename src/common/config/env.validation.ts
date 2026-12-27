import { z } from 'zod';

export const envSchema = z.object({
    NODE_ENV: z
        .enum(['development', 'production', 'test'])
        .default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
    JWT_SECRET: z
        .string()
        .min(32, 'JWT_SECRET must be at least 32 characters long'),
    JWT_EXPIRES_IN: z.string().min(1).default('1d'),
    MQTT_ENABLED: z.stringbool().default(true),
    MQTT_BROKER_URL: z.string().min(1).default('mqtt://broker.hivemq.com:1883'),
    MQTT_TOPIC_PREFIX: z.string().trim().min(1).default('garden-iot-local'),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
    const result = envSchema.safeParse(config);

    if (!result.success) {
        const details = result.error.issues
            .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
            .join('\n');

        throw new Error(`Invalid environment variables:\n${details}`);
    }

    return result.data;
}
