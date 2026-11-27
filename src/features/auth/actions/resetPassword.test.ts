import { prisma } from "@/lib/prisma";
import {
  consumePasswordResetToken,
  getValidPasswordResetToken,
} from "@/lib/auth/passwordReset";
import { resetPassword } from "@/features/auth/actions/resetPassword";

jest.mock("bcryptjs", () => ({
  hash: jest.fn(async () => "hashed-password"),
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      updateMany: jest.fn(),
    },
  },
}));

jest.mock("@/lib/auth/passwordReset", () => ({
  getValidPasswordResetToken: jest.fn(),
  consumePasswordResetToken: jest.fn(),
}));

const updateMany = prisma.user.updateMany as unknown as jest.Mock;
const getValidToken = getValidPasswordResetToken as unknown as jest.Mock;
const consumeToken = consumePasswordResetToken as unknown as jest.Mock;

const validToken = {
  id: "reset-1",
  email: "jane@example.ie",
  expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  usedAt: null,
};

const validInput = {
  token: "raw-token",
  password: "Password1*",
  confirmPassword: "Password1*",
};

beforeEach(() => {
  updateMany.mockReset();
  getValidToken.mockReset();
  consumeToken.mockReset();

  jest.spyOn(console, "error").mockImplementation(() => {});

  getValidToken.mockResolvedValue(validToken);
  updateMany.mockResolvedValue({ count: 1 });
  consumeToken.mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("resetPassword", () => {
  it("rejects an invalid password before looking up the token", async () => {
    const result = await resetPassword({
      token: "raw-token",
      password: "weak",
      confirmPassword: "weak",
    });

    expect(result.ok).toBe(false);
    expect(getValidToken).not.toHaveBeenCalled();
  });

  it("rejects mismatched passwords", async () => {
    const result = await resetPassword({
      ...validInput,
      confirmPassword: "Password2*",
    });

    expect(result).toEqual({ ok: false, error: "Passwords do not match" });
    expect(getValidToken).not.toHaveBeenCalled();
  });

  it("rejects an invalid or expired token", async () => {
    getValidToken.mockResolvedValue(null);

    const result = await resetPassword(validInput);

    expect(result).toEqual({
      ok: false,
      error: "This password reset link is invalid or has expired.",
    });
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("updates the password and consumes the token", async () => {
    const result = await resetPassword(validInput);

    expect(result).toEqual({ ok: true });
    expect(updateMany).toHaveBeenCalledWith({
      where: { email: "jane@example.ie" },
      data: { password: "hashed-password" },
    });
    expect(consumeToken).toHaveBeenCalledWith("raw-token");
  });

  it("does not report success when no user was updated", async () => {
    updateMany.mockResolvedValue({ count: 0 });

    const result = await resetPassword(validInput);

    expect(result).toEqual({
      ok: false,
      error: "This password reset link is invalid or has expired.",
    });
    expect(consumeToken).not.toHaveBeenCalled();
  });

  it("returns an error when the update fails", async () => {
    updateMany.mockRejectedValue(new Error("database down"));

    const result = await resetPassword(validInput);

    expect(result).toEqual({
      ok: false,
      error: "Password reset failed. Please try again.",
    });
    expect(consumeToken).not.toHaveBeenCalled();
  });

  it("still reports success when the token could not be marked as used", async () => {
    consumeToken.mockResolvedValue(false);

    const result = await resetPassword(validInput);

    expect(result).toEqual({ ok: true });
  });
});
