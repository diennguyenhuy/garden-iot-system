import { z } from 'zod';
import { uuidSchema } from '../common/schemas/uuid.schema.js';

const priceValueSchema = z
    .number('Price must be a finite number')
    .nonnegative('Price must be greater than or equal to 0')
    .max(9_999_999_999.99, 'Price exceeds maximum allowed value');

export const createVegetableSchema = z.object({
    gardenId: uuidSchema,
    name: z
        .string()
        .trim()
        .min(1, 'Vegetable name is required')
        .max(255, 'Vegetable name is too long'),
    quantityImported: z
        .number()
        .int('Quantity imported must be an integer')
        .nonnegative('Quantity imported cannot be negative')
        .default(0),
    sellingPrice: priceValueSchema,
});

export type CreateVegetableInput = z.infer<typeof createVegetableSchema>;

export const updateVegetableSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, 'Vegetable name is required')
        .max(255, 'Vegetable name is too long')
        .optional(),
    quantityImported: z
        .number()
        .int('Quantity imported must be an integer')
        .nonnegative('Quantity imported cannot be negative')
        .optional(),
    quantitySold: z
        .number()
        .int('Quantity sold must be an integer')
        .nonnegative('Quantity sold cannot be negative')
        .optional(),
}).refine(
    data => data.name !== undefined || data.quantityImported !== undefined || data.quantitySold !== undefined,
    {
        error: 'At least 1 field must be provided for update',
    }
);
export type UpdateVegetableInput = z.infer<typeof updateVegetableSchema>;

export const listVegetablesQuerySchema = z.object({
    gardenId: uuidSchema.optional(),
});

export type ListVegetablesQuery = z.infer<typeof listVegetablesQuerySchema>;

export const updateVegetablePriceSchema = z.object({
    price: priceValueSchema,
});

export type UpdateVegetablePriceInput = z.infer<typeof updateVegetablePriceSchema>;
