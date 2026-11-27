import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ResetPasswordForm from "@/features/auth/components/ResetPasswordForm";
import { resetPassword } from "@/features/auth/actions/resetPassword";

jest.mock("@/features/auth/actions/resetPassword", () => ({
  resetPassword: jest.fn(),
}));

const mockResetPassword = resetPassword as unknown as jest.Mock;

function submitForm() {
  const form = screen
    .getByRole("button", { name: /reset password/i })
    .closest("form");

  if (!form) {
    throw new Error("Form not found");
  }

  fireEvent.submit(form);
}

function fillPasswords(password: string, confirmPassword: string) {
  fireEvent.change(screen.getByLabelText("New password"), {
    target: { value: password },
  });
  fireEvent.change(screen.getByLabelText("Confirm new password"), {
    target: { value: confirmPassword },
  });
}

describe("ResetPasswordForm", () => {
  beforeEach(() => {
    mockResetPassword.mockReset();
  });

  it("renders the email and password fields", () => {
    render(<ResetPasswordForm email="jane@example.ie" token="raw-token" />);

    expect(screen.getByLabelText("Email")).toHaveValue("jane@example.ie");
    expect(screen.getByLabelText("Email")).toBeDisabled();
    expect(screen.getByLabelText("New password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm new password")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Request a new link" }),
    ).toHaveAttribute("href", "/auth/forgot-password");
  });

  it("shows the password policy error without calling the action", () => {
    render(<ResetPasswordForm email="jane@example.ie" token="raw-token" />);

    fillPasswords("weak", "weak");
    submitForm();

    expect(
      screen.getByText("Password must be at least 8 characters long"),
    ).toBeInTheDocument();
    expect(mockResetPassword).not.toHaveBeenCalled();
  });

  it("shows an error when the passwords do not match", () => {
    render(<ResetPasswordForm email="jane@example.ie" token="raw-token" />);

    fillPasswords("Password1*", "Password2*");
    submitForm();

    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
    expect(mockResetPassword).not.toHaveBeenCalled();
  });

  it("resets the password and shows the success state", async () => {
    mockResetPassword.mockResolvedValue({ ok: true });

    render(<ResetPasswordForm email="jane@example.ie" token="raw-token" />);

    fillPasswords("Password1*", "Password1*");
    submitForm();

    expect(
      await screen.findByText(/Your password has been updated/i),
    ).toBeInTheDocument();
    expect(mockResetPassword).toHaveBeenCalledWith({
      token: "raw-token",
      password: "Password1*",
      confirmPassword: "Password1*",
    });
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/auth/signin",
    );
  });

  it("shows the server error for an invalid link", async () => {
    mockResetPassword.mockResolvedValue({
      ok: false,
      error: "This password reset link is invalid or has expired.",
    });

    render(<ResetPasswordForm email="jane@example.ie" token="raw-token" />);

    fillPasswords("Password1*", "Password1*");
    submitForm();

    expect(
      await screen.findByText(
        "This password reset link is invalid or has expired.",
      ),
    ).toBeInTheDocument();
  });

  it("shows a generic error when the action throws", async () => {
    mockResetPassword.mockRejectedValue(new Error("boom"));

    render(<ResetPasswordForm email="jane@example.ie" token="raw-token" />);

    fillPasswords("Password1*", "Password1*");
    submitForm();

    expect(
      await screen.findByText("Something went wrong. Please try again."),
    ).toBeInTheDocument();
  });

  it("disables the submit button while the request is in flight", async () => {
    let resolveAction: (value: { ok: boolean }) => void = () => {};
    mockResetPassword.mockReturnValue(
      new Promise((resolve) => {
        resolveAction = resolve;
      }),
    );

    render(<ResetPasswordForm email="jane@example.ie" token="raw-token" />);

    fillPasswords("Password1*", "Password1*");
    submitForm();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /resetting/i }),
      ).toBeDisabled();
    });

    resolveAction({ ok: true });

    await screen.findByText(/Your password has been updated/i);
  });
});
