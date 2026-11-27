import { prisma } from "@/lib/prisma";
import { getEmailConfig, normaliseEmailList } from "@/lib/email/emailConfig";

export type SalesRecipientResolution = {
  /** Addresses the sales notification should be sent to. */
  recipients: string[];
  /** Managers (sales reps) who have the order's county assigned. */
  matchedManagers: string[];
  /** True when no manager matched and the env fallback list was used. */
  usedFallback: boolean;
};

/**
 * Resolves who should receive the sales notification for an enquiry.
 *
 * Every user with the order's county in their `counties` assignment receives
 * the email, regardless of role: an explicit county assignment wins. When no
 * user has the county assigned, the notification falls back to the shared
 * `EMAIL_SALES_RECIPIENTS` list so no enquiry goes unnoticed.
 */
export async function resolveSalesNotificationRecipients(
  county: string,
): Promise<SalesRecipientResolution> {
  const trimmedCounty = county.trim();

  const managers = trimmedCounty
    ? await prisma.user.findMany({
        where: { counties: { has: trimmedCounty } },
        select: { email: true },
        orderBy: { email: "asc" },
      })
    : [];

  const matchedManagers = normaliseEmailList(
    managers.map((manager) => manager.email),
  );

  if (matchedManagers.length > 0) {
    return {
      recipients: matchedManagers,
      matchedManagers,
      usedFallback: false,
    };
  }

  return {
    recipients: getEmailConfig().salesRecipients,
    matchedManagers: [],
    usedFallback: true,
  };
}
