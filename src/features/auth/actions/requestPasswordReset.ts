"use server";

import { prisma } from "@/lib/prisma";
import {
  createPasswordResetToken,
  PASSWORD_RESET_TOKEN_EXPIRY_MINUTES,
} from "@/lib/auth/passwordReset";
import { sendPasswordResetEmail } from "@/lib/email/passwordResetEmail";
import { requestPasswordResetSchema } from "@/features/auth/schemas/passwordResetSchema";

export type RequestPasswordResetResult = {
  ok: boolean;
  error?: string;
};

const APP_URL_FALLBACK = "https://customizeit.kcsports.ie";

function getAppUrl(): string {
  return (process.env.APP_URL ?? APP_URL_FALLBACK).replace(/\/+$/, "");
}

/**
 * Issues a single-use password reset link for an existing account and emails
 * it through Resend. Unknown emails are reported explicitly and never receive
 * an email.
 */
export async function requestPasswordReset(
  input: unknown,
): Promise<RequestPasswordResetResult> {
  const parsed = requestPasswordResetSchema.safeParse(input);

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message ?? "Invalid input" };
  }

  const { email } = parsed.data;

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true },
    });

    if (!user) {
      return { ok: false, error: "No account exists for this email address." };
    }

    const token = await createPasswordResetToken(user.email);
    const link = `${getAppUrl()}/auth/reset-password/${token}`;

    const sent = await sendPasswordResetEmail({
      email: user.email,
      link,
      expiresInMinutes: PASSWORD_RESET_TOKEN_EXPIRY_MINUTES,
    });

    if (!sent) {
      return {
        ok: false,
        error: "We could not send the reset email. Please try again later.",
      };
    }

    return { ok: true };
  } catch (error) {
    console.error("Password reset request failed:", error);
    return {
      ok: false,
      error: "We could not send the reset email. Please try again later.",
    };
  }
}
