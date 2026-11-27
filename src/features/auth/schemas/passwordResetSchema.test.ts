import {
  requestPasswordResetSchema,
  resetPasswordSchema,
} from "@/features/auth/schemas/passwordResetSchema";
import { registerSchema } from "@/features/auth/schemas/registerSchema";

describe("requestPasswordResetSchema", () => {
  it("trims and lowercases the email", () => {
    const result = requestPasswordResetSchema.safeParse({
      email: "  Jane.Doe@Example.IE ",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("jane.doe@example.ie");
    }
  });

  it("rejects an invalid email address", () => {
    const result = requestPasswordResetSchema.safeParse({
      email: "not-an-email",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Enter a valid email address",
      );
    }
  });

  it("rejects a missing email", () => {
    expect(requestPasswordResetSchema.safeParse({}).success).toBe(false);
  });
});

describe("resetPasswordSchema", () => {
  const validInput = {
    token: "token-1",
    password: "Password1*",
    confirmPassword: "Password1*",
  };

  it("accepts a valid password", () => {
    expect(resetPasswordSchema.safeParse(validInput).success).toBe(true);
  });

  it("rejects a missing token", () => {
    expect(
      resetPasswordSchema.safeParse({ ...validInput, token: "" }).success,
    ).toBe(false);
  });

  it.each([
    ["short", "Pass1*", "Password must be at least 8 characters long"],
    ["no uppercase", "password1*", "Password must contain at least one uppercase letter"],
    ["no number", "Password*", "Password must contain at least one number"],
    ["no special", "Password1", "Password must contain at least one special character"],
  ])("rejects a password that is %s", (_case, password, message) => {
    const result = resetPasswordSchema.safeParse({
      token: "token-1",
      password,
      confirmPassword: password,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(message);
    }
  });

  it("rejects mismatched passwords", () => {
    const result = resetPasswordSchema.safeParse({
      ...validInput,
      confirmPassword: "Password2*",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Passwords do not match");
    }
  });
});

describe("registerSchema password policy", () => {
  it("still accepts a valid registration password", () => {
    expect(
      registerSchema.safeParse({
        token: "token-1",
        password: "Password1*",
        confirmPassword: "Password1*",
      }).success,
    ).toBe(true);
  });

  it("still rejects a weak registration password", () => {
    expect(
      registerSchema.safeParse({
        token: "token-1",
        password: "weak",
        confirmPassword: "weak",
      }).success,
    ).toBe(false);
  });
});
