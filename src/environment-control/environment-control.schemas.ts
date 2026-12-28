import { z } from 'zod';

const ledStateSchema = z.enum(['ON', 'OFF']);

export const controlLedsSchema = z.object({
    red: ledStateSchema.optional(),
    yellow: ledStateSchema.optional(),
    green: ledStateSchema.optional(),
}).refine(
    data => data.red !== undefined || data.yellow !== undefined || data.green !== undefined,
    {
        error: 'At least 1 LED state (red, yellow, green) must be provided',
    }
);

export type ControlLedsInput = z.infer<typeof controlLedsSchema>;