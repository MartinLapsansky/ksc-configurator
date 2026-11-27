"use client";

import { useState } from "react";
import Link from "next/link";
import Button from "@/components/shared/Button";
import { requestPasswordReset } from "@/features/auth/actions/requestPasswordReset";
import { validateEmail } from "@/features/auth/utils/validateCredentials";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!validateEmail(email)) {
      setError("Invalid email address.");
      return;
    }

    setIsLoading(true);

    try {
      const result = await requestPasswordReset({ email });

      if (!result.ok) {
        setError(result.error ?? "We could not send the reset email.");
        return;
      }

      setSentTo(email.trim().toLowerCase());
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-md sm:p-8">
        <h1 className="mb-2 text-center text-2xl font-bold text-black sm:text-3xl">
          Forgot password?
        </h1>
        <p className="mb-6 text-center text-sm text-gray-600">
          Enter the email address for your account and we&apos;ll send you a
          link to reset your password.
        </p>

        {sentTo ? (
          <div className="space-y-6 text-center">
            <p className="text-sm text-gray-600">
              We&apos;ve sent a password reset link to{" "}
              <span className="font-medium text-black">{sentTo}</span>. The link
              expires in 10 minutes.
            </p>
            <Link
              href="/auth/signin"
              className="text-sm text-black hover:underline"
            >
              Back to log in
            </Link>
          </div>
        ) : (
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
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm outline-none transition focus:ring-2 focus:ring-(--highlight)"
                required
              />
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="flex justify-start">
              <Link
                href="/auth/signin"
                className="text-sm text-black hover:underline"
              >
                Back to log in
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
                {isLoading ? "Sending..." : "Send reset link"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
