import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

/** Reset links are only valid for a short window. */
export const PASSWORD_RESET_TOKEN_EXPIRY_MINUTES = 10;

/**
 * Generates the raw token that is placed in the reset link. Only its hash is
 * stored in the database so a leaked database dump cannot be used to reset
 * passwords.
 */
export function generatePasswordResetToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashPasswordResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Creates a new password reset token for the email address. Any previously
 * issued, still unused token for the same address is invalidated so only the
 * most recent link works.
 *
 * Returns the raw token; the caller is responsible for putting it in a link.
 */
export async function createPasswordResetToken(email: string): Promise<string> {
  const token = generatePasswordResetToken();
  const expiresAt = new Date(
    Date.now() + PASSWORD_RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000,
  );

  await prisma.passwordResetToken.updateMany({
    where: { email, usedAt: null },
    data: { usedAt: new Date() },
  });

  await prisma.passwordResetToken.create({
    data: {
      email,
      tokenHash: hashPasswordResetToken(token),
      expiresAt,
    },
  });

  return token;
}

/**
 * Looks up a valid, unused, non-expired password reset token by its raw value.
 * Returns `null` when the token cannot be used.
 */
export async function getValidPasswordResetToken(token: string) {
  const passwordResetToken = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashPasswordResetToken(token) },
    select: {
      id: true,
      email: true,
      expiresAt: true,
      usedAt: true,
    },
  });

  if (!passwordResetToken) return null;
  if (passwordResetToken.usedAt) return null;
  if (passwordResetToken.expiresAt.getTime() <= Date.now()) return null;

  return passwordResetToken;
}

/**
 * Marks a password reset token as used. Only succeeds when the token is still
 * unused, which prevents the same link from being redeemed twice.
 */
export async function consumePasswordResetToken(token: string): Promise<boolean> {
  const result = await prisma.passwordResetToken.updateMany({
    where: {
      tokenHash: hashPasswordResetToken(token),
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: { usedAt: new Date() },
  });

  return result.count === 1;
}
