import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import {
  consumePasswordResetToken,
  createPasswordResetToken,
  getValidPasswordResetToken,
  hashPasswordResetToken,
  PASSWORD_RESET_TOKEN_EXPIRY_MINUTES,
} from "@/lib/auth/passwordReset";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    passwordResetToken: {
      updateMany: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
    },
  },
}));

const updateMany = prisma.passwordResetToken.updateMany as unknown as jest.Mock;
const create = prisma.passwordResetToken.create as unknown as jest.Mock;
const findUnique = prisma.passwordResetToken.findUnique as unknown as jest.Mock;

beforeEach(() => {
  updateMany.mockReset();
  create.mockReset();
  findUnique.mockReset();
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("generate / hash", () => {
  it("hashes the token with sha-256", () => {
    const token = "abc123";

    expect(hashPasswordResetToken(token)).toBe(
      createHash("sha256").update(token).digest("hex"),
    );
  });
});

describe("createPasswordResetToken", () => {
  it("invalidates previous tokens and stores only the hashed token", async () => {
    updateMany.mockResolvedValue({ count: 1 });
    create.mockResolvedValue({ id: "reset-1" });

    const before = Date.now();
    const token = await createPasswordResetToken("jane@example.ie");

    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(updateMany).toHaveBeenCalledWith({
      where: { email: "jane@example.ie", usedAt: null },
      data: { usedAt: expect.any(Date) },
    });
    expect(create).toHaveBeenCalledTimes(1);

    const stored = create.mock.calls[0][0].data;

    expect(stored.email).toBe("jane@example.ie");
    expect(stored.tokenHash).toBe(hashPasswordResetToken(token));
    expect(stored.tokenHash).not.toBe(token);
    expect(stored.expiresAt.getTime()).toBeGreaterThanOrEqual(
      before + PASSWORD_RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000,
    );
  });
});

describe("getValidPasswordResetToken", () => {
  const validRecord = {
    id: "reset-1",
    email: "jane@example.ie",
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    usedAt: null,
  };

  it("returns a valid token", async () => {
    findUnique.mockResolvedValue(validRecord);

    const result = await getValidPasswordResetToken("raw-token");

    expect(result).toEqual(validRecord);
    expect(findUnique).toHaveBeenCalledWith({
      where: { tokenHash: hashPasswordResetToken("raw-token") },
      select: { id: true, email: true, expiresAt: true, usedAt: true },
    });
  });

  it("returns null for an unknown token", async () => {
    findUnique.mockResolvedValue(null);

    expect(await getValidPasswordResetToken("raw-token")).toBeNull();
  });

  it("returns null for an already used token", async () => {
    findUnique.mockResolvedValue({
      ...validRecord,
      usedAt: new Date(),
    });

    expect(await getValidPasswordResetToken("raw-token")).toBeNull();
  });

  it("returns null for an expired token", async () => {
    findUnique.mockResolvedValue({
      ...validRecord,
      expiresAt: new Date(Date.now() - 1000),
    });

    expect(await getValidPasswordResetToken("raw-token")).toBeNull();
  });
});

describe("consumePasswordResetToken", () => {
  it("returns true when exactly one token was marked as used", async () => {
    updateMany.mockResolvedValue({ count: 1 });

    expect(await consumePasswordResetToken("raw-token")).toBe(true);
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        tokenHash: hashPasswordResetToken("raw-token"),
        usedAt: null,
        expiresAt: { gt: expect.any(Date) },
      },
      data: { usedAt: expect.any(Date) },
    });
  });

  it("returns false when the token could not be consumed", async () => {
    updateMany.mockResolvedValue({ count: 0 });

    expect(await consumePasswordResetToken("raw-token")).toBe(false);
  });
});
