import { prisma } from "@/lib/prisma";
import {
  createPasswordResetToken,
  PASSWORD_RESET_TOKEN_EXPIRY_MINUTES,
} from "@/lib/auth/passwordReset";
import { sendPasswordResetEmail } from "@/lib/email/passwordResetEmail";
import { requestPasswordReset } from "@/features/auth/actions/requestPasswordReset";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
    },
  },
}));

jest.mock("@/lib/auth/passwordReset", () => ({
  createPasswordResetToken: jest.fn(),
  PASSWORD_RESET_TOKEN_EXPIRY_MINUTES: 10,
}));

jest.mock("@/lib/email/passwordResetEmail", () => ({
  sendPasswordResetEmail: jest.fn(),
}));

const findUnique = prisma.user.findUnique as unknown as jest.Mock;
const createToken = createPasswordResetToken as unknown as jest.Mock;
const sendEmail = sendPasswordResetEmail as unknown as jest.Mock;

const originalEnv = { ...process.env };

beforeEach(() => {
  findUnique.mockReset();
  createToken.mockReset();
  sendEmail.mockReset();

  jest.spyOn(console, "error").mockImplementation(() => {});

  process.env.APP_URL = "https://app.example.ie/";

  findUnique.mockResolvedValue({ id: "user-1", email: "jane@example.ie" });
  createToken.mockResolvedValue("raw-token");
  sendEmail.mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
  process.env = { ...originalEnv };
});

describe("requestPasswordReset", () => {
  it("rejects invalid input before touching the database", async () => {
    const result = await requestPasswordReset({ email: "not-an-email" });

    expect(result).toEqual({
      ok: false,
      error: "Enter a valid email address",
    });
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("reports unknown accounts without creating a token or sending an email", async () => {
    findUnique.mockResolvedValue(null);

    const result = await requestPasswordReset({ email: "nobody@example.ie" });

    expect(result).toEqual({
      ok: false,
      error: "No account exists for this email address.",
    });
    expect(createToken).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("normalises the email before the lookup", async () => {
    await requestPasswordReset({ email: "  Jane@Example.IE " });

    expect(findUnique).toHaveBeenCalledWith({
      where: { email: "jane@example.ie" },
      select: { id: true, email: true },
    });
  });

  it("creates a token and emails the reset link for an existing account", async () => {
    const result = await requestPasswordReset({ email: "jane@example.ie" });

    expect(result).toEqual({ ok: true });
    expect(createToken).toHaveBeenCalledWith("jane@example.ie");
    expect(sendEmail).toHaveBeenCalledWith({
      email: "jane@example.ie",
      link: "https://app.example.ie/auth/reset-password/raw-token",
      expiresInMinutes: PASSWORD_RESET_TOKEN_EXPIRY_MINUTES,
    });
  });

  it("returns an error when the email could not be sent", async () => {
    sendEmail.mockResolvedValue(false);

    const result = await requestPasswordReset({ email: "jane@example.ie" });

    expect(result).toEqual({
      ok: false,
      error: "We could not send the reset email. Please try again later.",
    });
  });

  it("returns an error and logs unexpected failures", async () => {
    createToken.mockRejectedValue(new Error("database down"));

    const result = await requestPasswordReset({ email: "jane@example.ie" });

    expect(result).toEqual({
      ok: false,
      error: "We could not send the reset email. Please try again later.",
    });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("returns an error when the user lookup fails", async () => {
    findUnique.mockRejectedValue(new Error("database down"));

    const result = await requestPasswordReset({ email: "jane@example.ie" });

    expect(result).toEqual({
      ok: false,
      error: "We could not send the reset email. Please try again later.",
    });
    expect(createToken).not.toHaveBeenCalled();
  });
});
