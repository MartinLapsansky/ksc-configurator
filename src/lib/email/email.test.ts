import type { OrderNotificationRecipient } from "@/types/preview";
import { sendOrderNotifications } from "./email";

const mockEmailsSend = jest.fn();

jest.mock("resend", () => ({
  Resend: jest.fn(() => ({ emails: { send: mockEmailsSend } })),
}));

const originalEnv = { ...process.env };

const order: OrderNotificationRecipient = {
  id: "order-1",
  orderNumber: 12,
  firstName: "Jane",
  lastName: "Doe",
  email: "jane@example.ie",
  phoneCountryCode: "+353",
  phoneNumber: "871234567",
  county: "Cork",
  country: "Ireland",
  organisation: "Example GAA",
  quantity: 10,
  message: "Please send a quote.",
};

const countyManagers = ["cork-manager@example.ie", "second-manager@example.ie"];

beforeEach(() => {
  mockEmailsSend.mockReset();
  mockEmailsSend.mockResolvedValue({ data: { id: "email-1" }, error: null });

  jest.spyOn(console, "error").mockImplementation(() => {});

  process.env.RESEND_API_KEY = "test-api-key";
  process.env.EMAIL_FROM = "no-reply@example.ie";
  process.env.EMAIL_LOGO_URL = "https://example.ie/logo.png";
});

afterEach(() => {
  jest.restoreAllMocks();
  process.env = { ...originalEnv };
});

describe("sendOrderNotifications", () => {
  it("sends the enquiry to the customer and the resolved county managers", async () => {
    const result = await sendOrderNotifications(order, countyManagers);

    expect(result).toBe(true);
    expect(mockEmailsSend).toHaveBeenCalledTimes(2);

    expect(mockEmailsSend).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        from: "no-reply@example.ie",
        to: ["jane@example.ie"],
        subject: "Quote Request Received",
        html: expect.stringContaining("https://example.ie/logo.png"),
      }),
    );

    expect(mockEmailsSend).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        from: "no-reply@example.ie",
        to: countyManagers,
        subject: "New order created: Cust-enq-00012",
      }),
    );
  });

  it("normalises and deduplicates the sales recipients", async () => {
    await sendOrderNotifications(order, [
      " Cork-Manager@Example.ie ",
      "cork-manager@example.ie",
      "not-an-email",
    ]);

    expect(mockEmailsSend).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ to: ["cork-manager@example.ie"] }),
    );
  });

  it("sends only the customer confirmation when no sales recipient is resolved", async () => {
    const result = await sendOrderNotifications(order, []);

    expect(result).toBe(false);
    expect(mockEmailsSend).toHaveBeenCalledTimes(1);
    expect(mockEmailsSend).toHaveBeenCalledWith(
      expect.objectContaining({ to: ["jane@example.ie"] }),
    );
  });

  it("skips sending when the sender address is not configured", async () => {
    delete process.env.EMAIL_FROM;

    const result = await sendOrderNotifications(order, countyManagers);

    expect(result).toBe(false);
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });

  it("skips sending when the logo url is not configured", async () => {
    process.env.EMAIL_LOGO_URL = "not-a-url";

    const result = await sendOrderNotifications(order, countyManagers);

    expect(result).toBe(false);
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });

  it("skips sending when the resend api key is not configured", async () => {
    delete process.env.RESEND_API_KEY;

    const result = await sendOrderNotifications(order, countyManagers);

    expect(result).toBe(false);
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });
});
