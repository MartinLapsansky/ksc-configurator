"use server";

import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  consumePasswordResetToken,
  getValidPasswordResetToken,
} from "@/lib/auth/passwordReset";
import { resetPasswordSchema } from "@/features/auth/schemas/passwordResetSchema";

export type ResetPasswordResult = {
  ok: boolean;
  error?: string;
};

const INVALID_LINK_ERROR =
  "This password reset link is invalid or has expired.";

/**
 * Sets a new password for the account referenced by a valid reset token. The
 * token is single-use and expires after 10 minutes.
 */
export async function resetPassword(
  input: unknown,
): Promise<ResetPasswordResult> {
  const parsed = resetPasswordSchema.safeParse(input);

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message ?? "Invalid input" };
  }

  const { token, password } = parsed.data;

  const resetToken = await getValidPasswordResetToken(token);

  if (!resetToken) {
    return { ok: false, error: INVALID_LINK_ERROR };
  }

  const hashedPassword = await hash(password, 10);

  try {
    const updated = await prisma.user.updateMany({
      where: { email: resetToken.email },
      data: { password: hashedPassword },
    });

    if (updated.count !== 1) {
      console.error(
        `Password reset failed: no user found for ${resetToken.email}.`,
      );
      return { ok: false, error: INVALID_LINK_ERROR };
    }
  } catch (error) {
    console.error("Password update failed:", error);
    return { ok: false, error: "Password reset failed. Please try again." };
  }

  try {
    const consumed = await consumePasswordResetToken(token);

    if (!consumed) {
      // The password was updated but the token could not be marked as used.
      // This is a defensive edge case; log it loudly for visibility.
      console.error(
        `Failed to consume password reset token for ${resetToken.email}.`,
      );
    }
  } catch (error) {
    console.error("Failed to consume password reset token:", error);
  }

  return { ok: true };
}
