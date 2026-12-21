import { z } from 'zod';
import { uuidSchema } from '../common/schemas/uuid.schema.js';

export const revenuePeriodSchema = z.enum(['day', 'week', 'month']);
export type RevenuePeriod = z.infer<typeof revenuePeriodSchema>;

export const revenueSummaryQuerySchema = z.object({
    period: revenuePeriodSchema.default('day'),
    date: z.iso.date('date must be in YYYY-MM-DD format').optional(),
    gardenId: uuidSchema.optional(),
});
export type RevenueSummaryQuery = z.infer<typeof revenueSummaryQuerySchema>;

export const revenueBreakdownQuerySchema = z.object({
    groupBy: revenuePeriodSchema.default('day'),
    from: z.iso.datetime('from must be a valid ISO datetime').optional(),
    to: z.iso.datetime('to must be a valid ISO datetime').optional(),
    gardenId: uuidSchema.optional(),
}).refine(
    q => !q.from || !q.to || new Date(q.from) <= new Date(q.to),
    {
        error: 'from must be before or equal to to',
    }
);

export type RevenueBreakdownQuery = z.infer<typeof revenueBreakdownQuerySchema>;

export const revenueByGardenSchema = z.object({
    from: z.iso.datetime('from must be a valid ISO datetime').optional(),
    to: z.iso.datetime('to must be a valid ISO datetime').optional(),
}).refine(
    q => !q.from || !q.to || new Date(q.from) <= new Date(q.to),
    {
        error: 'from must be before or equal to to',
    }
);
export type RevenueByGardenQuery = z.infer<typeof revenueByGardenSchema>;