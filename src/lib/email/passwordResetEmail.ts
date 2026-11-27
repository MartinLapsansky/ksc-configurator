import { Resend } from "resend";
import { getEmailConfig, logMissingEmailConfig } from "@/lib/email/emailConfig";

type PasswordResetEmailInput = {
  email: string;
  link: string;
  expiresInMinutes: number;
};

function renderPasswordResetEmailHtml({
  link,
  expiresInMinutes,
  logoUrl,
}: {
  link: string;
  expiresInMinutes: number;
  logoUrl: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset your Customizeit password</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f4f4f5; padding: 40px 0;">
        <tr>
            <td align="center">
                <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 520px; background-color: #ffffff; border-radius: 6px; overflow: hidden; border: 1px solid #e4e4e7;">
                    <tr>
                        <td align="center" style="padding: 32px 40px 24px 40px; border-bottom: 1px solid #f0f0f2;">
                            <img src="${logoUrl}" alt="KCS SINCE 1996" width="130" style="display: block; width: 130px; max-width: 100%; height: auto; border: 0;" />
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 40px 40px 32px 40px;">
                            <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                                <tr>
                                    <td style="font-size: 15px; font-weight: 600; color: #111113; padding-bottom: 20px;">
                                        Reset your password
                                    </td>
                                </tr>
                                <tr>
                                    <td style="font-size: 14px; line-height: 1.6; color: #52525b; padding-bottom: 16px;">
                                        We received a request to reset the password for your Customizeit account. Use the button below to choose a new password.
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center" style="padding: 16px 0 24px 0;">
                                        <a href="${link}" style="display: inline-block; padding: 12px 24px; background-color: #008DD2; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 14px; font-weight: 600;">
                                            Reset password
                                        </a>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="font-size: 14px; line-height: 1.6; color: #52525b; padding-bottom: 16px;">
                                        This link is valid for <strong>${expiresInMinutes} minutes</strong> and can only be used once.
                                    </td>
                                </tr>
                                <tr>
                                    <td style="font-size: 13px; line-height: 1.6; color: #a1a1aa; padding-top: 8px; border-top: 1px solid #f0f0f2;">
                                        If the button does not work, copy and paste this link into your browser:<br>
                                        <a href="${link}" style="color: #008DD2; word-break: break-all;">${link}</a>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="font-size: 13px; line-height: 1.6; color: #a1a1aa; padding-top: 16px;">
                                        If you did not request a password reset, you can safely ignore this email; your password will stay unchanged.
                                    </td>
                                </tr>
                                <tr>
                                    <td style="font-size: 14px; line-height: 1.6; color: #52525b; padding-top: 24px;">
                                        Kind Regards,<br>
                                        <strong style="color: #111113;">The KCS Sales Team</strong>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
}

/**
 * Sends the password reset link through Resend.
 *
 * All configuration is read from environment variables; when something is
 * missing the email is skipped and the problem is logged instead of silently
 * failing. Returns `true` only when Resend accepted the message.
 */
export async function sendPasswordResetEmail({
  email,
  link,
  expiresInMinutes,
}: PasswordResetEmailInput): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.error(
      "RESEND_API_KEY is not configured; skipping password reset email.",
    );
    return false;
  }

  const { from, logoUrl } = getEmailConfig();
  const missingConfig = [
    from === null ? "EMAIL_FROM" : null,
    logoUrl === null ? "EMAIL_LOGO_URL" : null,
  ].filter((key): key is string => key !== null);

  if (!from || !logoUrl) {
    logMissingEmailConfig(missingConfig);
    return false;
  }

  const resend = new Resend(apiKey);

  try {
    const result = await resend.emails.send({
      from,
      to: [email],
      subject: "Reset your Customizeit password",
      html: renderPasswordResetEmailHtml({ link, expiresInMinutes, logoUrl }),
      text: [
        "We received a request to reset the password for your Customizeit account.",
        `Open this link to choose a new password: ${link}`,
        `The link is valid for ${expiresInMinutes} minutes and can only be used once.`,
        "If you did not request a password reset, you can safely ignore this email.",
      ].join("\n"),
    });

    if (result.error) {
      console.error("Failed to send password reset email:", result.error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error sending password reset email:", error);
    return false;
  }
}
