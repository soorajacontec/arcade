import { z } from "zod";

/** Passwords everyone tries first, including the one the seed script sets. */
const TOO_COMMON = ["admin123", "password", "password1", "12345678", "123456789", "qwerty123"];

export const newPasswordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use at most 72 characters")
  .refine((v) => !TOO_COMMON.includes(v.toLowerCase()), "That password is too easy to guess");
