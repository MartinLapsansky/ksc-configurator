import { z } from "zod";

/**
 * Email notification configuration read from environment variables.
 *
 * No fallback values are applied: when a variable is missing or invalid the
 * value is returned as `null` (or an empty list) so callers can report the
 * misconfiguration instead of silently emailing the wrong address.
 */
const emailSchema = z.email();
const urlSchema = z.url();

export type EmailConfig = {
  from: string | null;
  salesRecipients: string[];
  logoUrl: string | null;
};

/**
 * Normalises a list of email addresses: trims, lowercases and drops empty,
 * invalid or duplicate entries.
 */
export function normaliseEmailList(values: readonly string[]): string[] {
  const addresses = new Set<string>();

  for (const rawAddress of values) {
    const address = rawAddress.trim().toLowerCase();

    if (!address || !emailSchema.safeParse(address).success) {
      continue;
    }

    addresses.add(address);
  }

  return [...addresses];
}

/**
 * Parses a comma-separated list of email addresses into a deduplicated list.
 * Empty and invalid entries are dropped.
 */
export function parseEmailList(value: string | undefined): string[] {
  if (!value) {
    return [];
  }

  return normaliseEmailList(value.split(","));
}

function parseEmail(value: string | undefined): string | null {
  const address = value?.trim();

  if (!address || !emailSchema.safeParse(address).success) {
    return null;
  }

  return address;
}

function parseUrl(value: string | undefined): string | null {
  const url = value?.trim();

  if (!url || !urlSchema.safeParse(url).success) {
    return null;
  }

  return url;
}

export function logMissingEmailConfig(missingKeys: string[]): void {
  console.error(
    `Email configuration is incomplete (${missingKeys.join(", ")}); skipping email. ` +
      "Set the environment variables in .env / Vercel and redeploy.",
  );
}

export function getEmailConfig(): EmailConfig {
  return {
    from: parseEmail(process.env.EMAIL_FROM),
    salesRecipients: parseEmailList(process.env.EMAIL_SALES_RECIPIENTS),
    logoUrl: parseUrl(process.env.EMAIL_LOGO_URL),
  };
}
