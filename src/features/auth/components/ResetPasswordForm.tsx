"use client";

import { useState } from "react";
import Link from "next/link";
import Button from "@/components/shared/Button";
import PasswordInput from "@/components/ui/PasswordInput";
import { resetPassword } from "@/features/auth/actions/resetPassword";
import validatePassword from "@/features/auth/utils/validateCredentials";

type ResetPasswordFormProps = {
  email: string;
  token: string;
};

export default function ResetPasswordForm({
  email,
  token,
}: ResetPasswordFormProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const passwordError = validatePassword(password);

    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const result = await resetPassword({ token, password, confirmPassword });

      if (!result.ok) {
        setError(result.error ?? "Password reset failed.");
        return;
      }

      setIsSuccess(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-md sm:p-8">
          <h1 className="mb-3 text-2xl font-bold text-black sm:text-3xl">
            Password reset
          </h1>
          <p className="mb-6 text-sm text-gray-600">
            Your password has been updated. You can now log in with your new
            password.
          </p>
          <Button href="/auth/signin" variant="brand" size="sm">
            Log in
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-md sm:p-8">
        <h1 className="mb-2 text-center text-2xl font-bold text-black sm:text-3xl">
          Reset your password
        </h1>
        <p className="mb-6 text-center text-sm text-gray-600">
          Choose a new password for{" "}
          <span className="font-medium text-black">{email}</span>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700"
            >
              Email
            </label>
            <input
              type="email"
              id="email"
              value={email}
              readOnly
              disabled
              className="mt-1 block w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-gray-500 shadow-sm outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700"
            >
              New password
            </label>
            <PasswordInput
              id="password"
              value={password}
              onChangeAction={setPassword}
              required
              className=""
            />
            <p className="mt-1 text-xs text-gray-500">
              At least 8 characters, one uppercase letter, one number and one
              special character.
            </p>
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium text-gray-700"
            >
              Confirm new password
            </label>
            <PasswordInput
              id="confirmPassword"
              value={confirmPassword}
              onChangeAction={setConfirmPassword}
              required
              className=""
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex justify-start">
            <Link
              href="/auth/forgot-password"
              className="text-sm text-black hover:underline"
            >
              Request a new link
            </Link>
          </div>

          <div className="pt-2 text-center">
            <Button
              type="submit"
              disabled={isLoading}
              variant="brand"
              size="sm"
            >
              {isLoading && (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
                />
              )}
              {isLoading ? "Resetting..." : "Reset password"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
