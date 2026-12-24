import { z } from 'zod';
import { uuidSchema } from '../common/schemas/uuid.schema.js';

export const deviceIdentifierSchema = z
    .string()
    .trim()
    .min(3, 'Device Identifier must be at least 3 characters')
    .max(100, 'Device Identifier is too long')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Device Identifier may only contain letters, numbers, dots, underscores and hyphens');

export const createDeviceSchema = z.object({
    gardenId: uuidSchema,
    deviceIdentifier: deviceIdentifierSchema,
});

export type CreateDeviceInput = z.infer<typeof createDeviceSchema>;

export const updateDeviceSchema = z.object({
    gardenId: uuidSchema.optional(),
    deviceIdentifier: deviceIdentifierSchema.optional(),
}).refine(data => data.gardenId !== undefined || data.deviceIdentifier !== undefined, {
    error: 'At least 1 field must be provided for update',
});

export type UpdateDeviceInput = z.infer<typeof updateDeviceSchema>;

export const listDevicesQuerySchema = z.object({
    gardenId: uuidSchema.optional(),
});

export type ListDevicesQuery = z.infer<typeof listDevicesQuerySchema>;