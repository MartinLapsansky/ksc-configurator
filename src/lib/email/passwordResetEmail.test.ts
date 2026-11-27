import { sendPasswordResetEmail } from "./passwordResetEmail";

const mockEmailsSend = jest.fn();

jest.mock("resend", () => ({
  Resend: jest.fn(() => ({ emails: { send: mockEmailsSend } })),
}));

const originalEnv = { ...process.env };

const resetLink = "https://example.ie/auth/reset-password/abc123";

beforeEach(() => {
  mockEmailsSend.mockReset();
  mockEmailsSend.mockResolvedValue({ data: { id: "email-1" }, error: null });

  jest.spyOn(console, "error").mockImplementation(() => {});

  process.env.RESEND_API_KEY = "test-api-key";
  process.env.EMAIL_FROM = "no-reply@example.ie";
  process.env.EMAIL_LOGO_URL = "https://example.ie/logo.png";
});

afterEach(() => {
  jest.restoreAllMocks();
  process.env = { ...originalEnv };
});

describe("sendPasswordResetEmail", () => {
  it("sends the reset link to the user", async () => {
    const result = await sendPasswordResetEmail({
      email: "jane@example.ie",
      link: resetLink,
      expiresInMinutes: 10,
    });

    expect(result).toBe(true);
    expect(mockEmailsSend).toHaveBeenCalledTimes(1);
    expect(mockEmailsSend).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "no-reply@example.ie",
        to: ["jane@example.ie"],
        subject: "Reset your Customizeit password",
        html: expect.stringContaining(resetLink),
        text: expect.stringContaining(resetLink),
      }),
    );
  });

  it("includes the logo and the expiry period in the html", async () => {
    await sendPasswordResetEmail({
      email: "jane@example.ie",
      link: resetLink,
      expiresInMinutes: 10,
    });

    const payload = mockEmailsSend.mock.calls[0][0];

    expect(payload.html).toContain("https://example.ie/logo.png");
    expect(payload.html).toContain("10 minutes");
  });

  it("skips sending when the resend api key is not configured", async () => {
    delete process.env.RESEND_API_KEY;

    const result = await sendPasswordResetEmail({
      email: "jane@example.ie",
      link: resetLink,
      expiresInMinutes: 10,
    });

    expect(result).toBe(false);
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });

  it("skips sending when the sender address is not configured", async () => {
    delete process.env.EMAIL_FROM;

    const result = await sendPasswordResetEmail({
      email: "jane@example.ie",
      link: resetLink,
      expiresInMinutes: 10,
    });

    expect(result).toBe(false);
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });

  it("skips sending when the logo url is invalid", async () => {
    process.env.EMAIL_LOGO_URL = "not-a-url";

    const result = await sendPasswordResetEmail({
      email: "jane@example.ie",
      link: resetLink,
      expiresInMinutes: 10,
    });

    expect(result).toBe(false);
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });

  it("returns false when resend reports an error", async () => {
    mockEmailsSend.mockResolvedValue({
      data: null,
      error: { message: "provider down" },
    });

    const result = await sendPasswordResetEmail({
      email: "jane@example.ie",
      link: resetLink,
      expiresInMinutes: 10,
    });

    expect(result).toBe(false);
  });

  it("returns false when resend throws", async () => {
    mockEmailsSend.mockRejectedValue(new Error("network error"));

    const result = await sendPasswordResetEmail({
      email: "jane@example.ie",
      link: resetLink,
      expiresInMinutes: 10,
    });

    expect(result).toBe(false);
  });
});
