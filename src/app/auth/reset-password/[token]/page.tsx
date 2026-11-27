import Link from "next/link";
import { getValidPasswordResetToken } from "@/lib/auth/passwordReset";
import ResetPasswordForm from "@/features/auth/components/ResetPasswordForm";

type ResetPasswordPageProps = {
  params: Promise<{ token: string }>;
};

export default async function ResetPasswordPage({
  params,
}: ResetPasswordPageProps) {
  const { token } = await params;

  const passwordResetToken = await getValidPasswordResetToken(token);

  if (!passwordResetToken) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-md sm:p-8">
          <h1 className="mb-3 text-2xl font-bold text-black sm:text-3xl">
            Password reset link is invalid or has expired
          </h1>
          <p className="mb-6 text-sm text-gray-600">
            Password reset links are valid for 10 minutes and can only be used
            once. Please request a new link to continue.
          </p>
          <div className="flex flex-col items-center gap-3">
            <Link
              href="/auth/forgot-password"
              className="text-sm text-black hover:underline"
            >
              Request a new link
            </Link>
            <Link
              href="/auth/signin"
              className="text-sm text-black hover:underline"
            >
              Back to log in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ResetPasswordForm
      email={passwordResetToken.email}
      token={token}
    />
  );
}
