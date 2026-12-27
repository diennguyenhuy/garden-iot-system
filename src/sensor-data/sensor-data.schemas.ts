import { z } from 'zod';
import { uuidSchema } from '../common/schemas/uuid.schema.js';

export const telemetryPayloadSchema = z.object({
    temperature: z.number().min(-50, 'Temperature out of range').max(150, 'Temperature out of range'),
    humidity: z.number().min(0, 'Humidity must be between 0 and 100').max(100, 'Humidity must be between 0 and 100'),
    recordedAt: z.iso.datetime('recordedAt must be a valid ISO datetime').optional(),
});

export type TelemetryPayload = z.infer<typeof telemetryPayloadSchema>;

export const listSensorDataQuerySchema = z.object({
    gardenId: uuidSchema.optional(),
    deviceId: uuidSchema.optional(),
    from: z.iso.datetime('from must be a valid ISO datetime').optional(),
    to: z.iso.datetime('to must be a valid ISO datetime').optional(),
    limit: z.coerce.number().int().min(1).max(500).default(50),
}).refine(
    q => !q.from || !q.to || new Date(q.from) <= new Date(q.to),
    { error: 'from must be before or equal to to' },
);

export type ListSensorDataQuery = z.infer<typeof listSensorDataQuerySchema>;

export const latestSensorDataQuerySchema = z.object({
    gardenId: uuidSchema.optional(),
    deviceId: uuidSchema.optional(),
}).refine(
    q => Boolean(q.gardenId || q.deviceId),
    { error: 'Either gardenId or deviceId must be provided', },
);

export type LatestSensorDataQuery = z.infer<typeof latestSensorDataQuerySchema>;

export const sensorDataStatsQuerySchema = z.object({
    gardenId: uuidSchema.optional(),
    deviceId: uuidSchema.optional(),
    from: z.iso.datetime('from must be a valid ISO datetime').optional(),
    to: z.iso.datetime('to must be valid ISO datetime').optional(),
}).refine(
    q => !q.from || !q.to || new Date(q.from) <= new Date(q.to),
    { error: 'from must be before or equal to to' },
);

export type SensorDataStatsQuery = z.infer<typeof sensorDataStatsQuerySchema>;