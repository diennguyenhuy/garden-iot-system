import { z } from 'zod';
import { uuidSchema } from '../common/schemas/uuid.schema.js';

export const createGardenSchema = z.object({
    name: z.string().trim().min(1, 'Garden name is required').max(255, 'Garden name is too long'),
    ownerId: uuidSchema.optional(),
});

export type CreateGardenInput = z.infer<typeof createGardenSchema>;

export const updateGardenSchema = z.object({
    name: z.string().trim().min(1, 'Garden name is required').max(255, 'Garden name is too long'),
});

export type UpdateGardenInput = z.infer<typeof updateGardenSchema>;