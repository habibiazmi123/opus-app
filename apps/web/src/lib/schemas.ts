import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  name: z.string().optional(),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  // confirmPassword: z.string()
});

export const youtubeUrlSchema = z.object({
  youtubeUrl: z.string().url('Invalid URL').regex(
    /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/,
    'Must be a valid YouTube URL'
  ),
});

export type LoginSchema = z.infer<typeof loginSchema>;
export type RegisterSchema = z.infer<typeof registerSchema>;
export type YoutubeUrlSchema = z.infer<typeof youtubeUrlSchema>;
