import { email, z } from 'zod';

export const registerSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email('Invalid email address')),
    name: z.string().trim().min(2, 'Name must be at least 2 characters long'),
    password: z.string().min(8, 'Password must be at least 8 characters long')
        .max(72, 'Password must be at least 72 characters long'),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email('Invalid email address')),
    password: z.string().min(1, 'Password is required'),
});

export type LoginInput = z.infer<typeof loginSchema>;
