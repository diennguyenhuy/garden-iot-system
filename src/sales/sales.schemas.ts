import { z } from 'zod';
import { uuidSchema } from '../common/schemas/uuid.schema.js';

const saleItemInputSchema = z.object({
    vegetableId: uuidSchema,
    quantity: z.number().int('Quantity must be an integer').positive('Quantity must be greater than 0'),
});

export const createSaleSchema = z.object({
    gardenId: uuidSchema,
    soldAt: z.iso.datetime('soldAt must be a valid ISO datetime').optional(),
    items: z.array(saleItemInputSchema)
        .min(1, 'A sale must contain at least 1 item')
        .refine(items => {
            const uniqueIds = new Set(items.map(i => i.vegetableId));
            return uniqueIds.size === items.length;
        },
        {
            error: 'Duplicate vegetableId in sale items is not allowed',
        }
    ),
});

export type CreateSaleInput = z.infer<typeof createSaleSchema>;

export const listSalesQuerySchema = z.object({
    gardenId: uuidSchema.optional(),
    from: z.iso.datetime('from must be a valid ISO datetime').optional(),
    to: z.iso.datetime('to must be a valid ISO datetime').optional(),
}).refine(
    q => !q.from || !q.to || new Date(q.from) <= new Date(q.to),
    {
        error: 'from must be before or equal to to',
    }
);

export type ListSalesQuery = z.infer<typeof listSalesQuerySchema>;