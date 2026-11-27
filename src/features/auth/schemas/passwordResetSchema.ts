import { z } from "zod";
import { passwordSchema } from "@/features/auth/schemas/passwordSchema";

/**
 * Email is normalised (trimmed + lowercased) before the format check so the
 * lookup matches the value stored on the user record.
 */
export const requestPasswordResetSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(
    z.email({ message: "Enter a valid email address" }),
  ),
});

export type RequestPasswordResetInput = z.infer<
  typeof requestPasswordResetSchema
>;

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
