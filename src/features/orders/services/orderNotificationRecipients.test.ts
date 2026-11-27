import { prisma } from "@/lib/prisma";
import { resolveSalesNotificationRecipients } from "@/features/orders/services/orderNotificationRecipients";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findMany: jest.fn(),
    },
  },
}));

const findMany = prisma.user.findMany as unknown as jest.Mock;

const originalEnv = { ...process.env };

beforeEach(() => {
  findMany.mockReset();
  process.env.EMAIL_SALES_RECIPIENTS =
    "sales@example.ie,chris@example.ie,niall@example.ie";
});

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("resolveSalesNotificationRecipients", () => {
  it("queries the users whose counties include the order county", async () => {
    findMany.mockResolvedValue([{ email: "cork-manager@example.ie" }]);

    const result = await resolveSalesNotificationRecipients("Cork");

    expect(findMany).toHaveBeenCalledWith({
      where: { counties: { has: "Cork" } },
      select: { email: true },
      orderBy: { email: "asc" },
    });
    expect(result).toEqual({
      recipients: ["cork-manager@example.ie"],
      matchedManagers: ["cork-manager@example.ie"],
      usedFallback: false,
    });
  });

  it("trims the county before querying", async () => {
    findMany.mockResolvedValue([{ email: "galway-manager@example.ie" }]);

    await resolveSalesNotificationRecipients("  Galway  ");

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { counties: { has: "Galway" } } }),
    );
  });

  it("returns every manager assigned to the county", async () => {
    findMany.mockResolvedValue([
      { email: "a@example.ie" },
      { email: "b@example.ie" },
    ]);

    const result = await resolveSalesNotificationRecipients("Dublin");

    expect(result.recipients).toEqual(["a@example.ie", "b@example.ie"]);
    expect(result.matchedManagers).toEqual(["a@example.ie", "b@example.ie"]);
    expect(result.usedFallback).toBe(false);
  });

  it("normalises and deduplicates the manager emails", async () => {
    findMany.mockResolvedValue([
      { email: " Manager@Example.IE " },
      { email: "manager@example.ie" },
      { email: "not-an-email" },
    ]);

    const result = await resolveSalesNotificationRecipients("Mayo");

    expect(result.recipients).toEqual(["manager@example.ie"]);
  });

  it("falls back to EMAIL_SALES_RECIPIENTS when no manager is assigned", async () => {
    findMany.mockResolvedValue([]);

    const result = await resolveSalesNotificationRecipients("Kerry");

    expect(result).toEqual({
      recipients: ["sales@example.ie", "chris@example.ie", "niall@example.ie"],
      matchedManagers: [],
      usedFallback: true,
    });
  });

  it("skips the database lookup for an empty county and uses the fallback", async () => {
    const result = await resolveSalesNotificationRecipients("   ");

    expect(findMany).not.toHaveBeenCalled();
    expect(result.usedFallback).toBe(true);
  });
});
