import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ForgotPasswordForm from "@/features/auth/components/ForgotPasswordForm";
import { requestPasswordReset } from "@/features/auth/actions/requestPasswordReset";

jest.mock("@/features/auth/actions/requestPasswordReset", () => ({
  requestPasswordReset: jest.fn(),
}));

const mockRequestPasswordReset =
  requestPasswordReset as unknown as jest.Mock;

function submitForm() {
  const form = screen
    .getByRole("button", { name: /send reset link/i })
    .closest("form");

  if (!form) {
    throw new Error("Form not found");
  }

  fireEvent.submit(form);
}

describe("ForgotPasswordForm", () => {
  beforeEach(() => {
    mockRequestPasswordReset.mockReset();
  });

  it("renders the email form", () => {
    render(<ForgotPasswordForm />);

    expect(
      screen.getByRole("heading", { name: "Forgot password?" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Send reset link" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to log in" }),
    ).toHaveAttribute("href", "/auth/signin");
  });

  it("shows a validation error for an invalid email without calling the action", () => {
    render(<ForgotPasswordForm />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "not-an-email" },
    });
    submitForm();

    expect(screen.getByText("Invalid email address.")).toBeInTheDocument();
    expect(mockRequestPasswordReset).not.toHaveBeenCalled();
  });

  it("shows the confirmation after the reset link is sent", async () => {
    mockRequestPasswordReset.mockResolvedValue({ ok: true });

    render(<ForgotPasswordForm />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: " Jane@Example.IE " },
    });
    submitForm();

    expect(
      await screen.findByText(/We've sent a password reset link to/i),
    ).toBeInTheDocument();
    expect(screen.getByText("jane@example.ie")).toBeInTheDocument();
    expect(screen.getByText(/expires in 10 minutes/i)).toBeInTheDocument();
    expect(mockRequestPasswordReset).toHaveBeenCalledWith({
      email: "Jane@Example.IE",
    });
  });

  it("shows the server error when no account exists", async () => {
    mockRequestPasswordReset.mockResolvedValue({
      ok: false,
      error: "No account exists for this email address.",
    });

    render(<ForgotPasswordForm />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "nobody@example.ie" },
    });
    submitForm();

    expect(
      await screen.findByText("No account exists for this email address."),
    ).toBeInTheDocument();
  });

  it("shows a generic error when the action throws", async () => {
    mockRequestPasswordReset.mockRejectedValue(new Error("boom"));

    render(<ForgotPasswordForm />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "jane@example.ie" },
    });
    submitForm();

    expect(
      await screen.findByText("Something went wrong. Please try again."),
    ).toBeInTheDocument();
  });

  it("disables the submit button while the request is in flight", async () => {
    let resolveAction: (value: { ok: boolean }) => void = () => {};
    mockRequestPasswordReset.mockReturnValue(
      new Promise((resolve) => {
        resolveAction = resolve;
      }),
    );

    render(<ForgotPasswordForm />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "jane@example.ie" },
    });
    submitForm();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /sending/i }),
      ).toBeDisabled();
    });

    resolveAction({ ok: true });

    await screen.findByText(/We've sent a password reset link to/i);
  });
});
