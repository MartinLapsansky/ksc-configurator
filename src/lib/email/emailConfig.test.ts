import {
  getEmailConfig,
  normaliseEmailList,
  parseEmailList,
} from "./emailConfig";

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("parseEmailList", () => {
  it("returns an empty list for missing or empty values", () => {
    expect(parseEmailList(undefined)).toEqual([]);
    expect(parseEmailList("")).toEqual([]);
    expect(parseEmailList("  ,  ")).toEqual([]);
  });

  it("splits a comma-separated list and trims the entries", () => {
    expect(
      parseEmailList("sales@example.ie, chris@example.ie ,niall@example.ie"),
    ).toEqual(["sales@example.ie", "chris@example.ie", "niall@example.ie"]);
  });

  it("lowercases the addresses", () => {
    expect(parseEmailList("Sales@Example.IE")).toEqual(["sales@example.ie"]);
  });

  it("drops invalid addresses", () => {
    expect(parseEmailList("sales@example.ie,not-an-email,chris@example.ie")).toEqual(
      ["sales@example.ie", "chris@example.ie"],
    );
  });

  it("removes duplicates", () => {
    expect(parseEmailList("sales@example.ie,Sales@example.ie")).toEqual([
      "sales@example.ie",
    ]);
  });
});

describe("normaliseEmailList", () => {
  it("trims, lowercases and deduplicates the addresses", () => {
    expect(
      normaliseEmailList([
        " Sales@Example.IE ",
        "sales@example.ie",
        "chris@example.ie",
      ]),
    ).toEqual(["sales@example.ie", "chris@example.ie"]);
  });

  it("drops empty and invalid entries", () => {
    expect(
      normaliseEmailList(["", "  ", "not-an-email", "a@example.ie"]),
    ).toEqual(["a@example.ie"]);
  });

  it("returns an empty list for an empty input", () => {
    expect(normaliseEmailList([])).toEqual([]);
  });
});

describe("getEmailConfig", () => {
  it("reads the values from the environment", () => {
    process.env.EMAIL_FROM = "no-reply@example.ie";
    process.env.EMAIL_SALES_RECIPIENTS = "sales@example.ie,chris@example.ie";
    process.env.EMAIL_LOGO_URL = "https://example.ie/logo.png";

    expect(getEmailConfig()).toEqual({
      from: "no-reply@example.ie",
      salesRecipients: ["sales@example.ie", "chris@example.ie"],
      logoUrl: "https://example.ie/logo.png",
    });
  });

  it("returns nulls and an empty list when the variables are missing", () => {
    delete process.env.EMAIL_FROM;
    delete process.env.EMAIL_SALES_RECIPIENTS;
    delete process.env.EMAIL_LOGO_URL;

    expect(getEmailConfig()).toEqual({
      from: null,
      salesRecipients: [],
      logoUrl: null,
    });
  });

  it("returns null for invalid values", () => {
    process.env.EMAIL_FROM = "not-an-email";
    process.env.EMAIL_SALES_RECIPIENTS = "also-not-an-email";
    process.env.EMAIL_LOGO_URL = "not-a-url";

    expect(getEmailConfig()).toEqual({
      from: null,
      salesRecipients: [],
      logoUrl: null,
    });
  });
});
