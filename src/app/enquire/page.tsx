"use client";

import React, {useEffect, useState} from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/contexts/CartContext";
import type { EnquiryFormInput } from "@/lib/validation/orderSchema";
import { COUNTIES } from "@/features/orders/constants";
import PhoneInput from "@/features/orders/components/PhoneInput";
import Button from "@/components/shared/Button";

const ENQUIRY_SUBMITTED_KEY = "enquirySubmitted";

/**
 * UI-only form state: number inputs expose their value as a string, and an
 * empty field is represented by "". The value is converted to an integer only
 * when the payload is built for the API (see `handleSubmit`).
 */
type EnquiryFormState = Omit<EnquiryFormInput, "quantity" | "county"> & {
  quantity: string;
  /** Empty until the user picks a county from the dropdown. */
  county: EnquiryFormInput["county"] | "";
};

const EMPTY_ENQUIRY_FORM: EnquiryFormState = {
  firstName: "",
  lastName: "",
  county: "",
  country: "",
  email: "",
  phoneCountryCode: "+353",
  phoneNumber: "",
  organisation: "",
  quantity: "",
  message: "",
};

export default function EnquirePage() {
  const router = useRouter();
  const { items, clearCart } = useCart();

  useEffect(() => {
    if (sessionStorage.getItem(ENQUIRY_SUBMITTED_KEY) === "true") {
      router.replace("/enquire/success");
    }
  }, [router]);

  const [form, setForm] = useState<EnquiryFormState>(EMPTY_ENQUIRY_FORM);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const quantity = Number(form.quantity);

    if (!Number.isInteger(quantity) || quantity < 12) {
      alert("Please enter a valid quantity (minimum 12).");
      return;
    }

    try {
      const response = await fetch("/api/order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          form: { ...form, quantity },
          items: items.map((item) => ({
            quantity,
            productConfig: item.config,
          })),
        }),
      });

      if (!response.ok) {
          console.error("API error:", response.status, response.statusText);
          alert("Failed to submit enquiry. Please try again.");
          return;
      }

      const data = await response.json();
      console.log("Response:", data);

      const order = data.data;
      sessionStorage.setItem(ENQUIRY_SUBMITTED_KEY, "true");
      sessionStorage.setItem(
        "enquirySuccess",
        JSON.stringify({
          firstName: order.firstName,
          lastName: order.lastName,
          orderNumber: order.orderNumber,
        }),
      );
      clearCart();
      router.replace("/enquire/success");
    } catch (error) {
      console.error("Enquiry submission failed:", error);
      alert("Failed to submit enquiry. Please try again.");
    }
  };

  const inputClass =
    "mt-1 block w-full rounded-md border text-black border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

  const labelClass = "block text-sm font-medium text-black";

  return (

    <main className="min-h-screen bg-slate-100 px-4 py-6 md:px-8 md:py-10">
      <div className="mx-auto max-w-2xl rounded-lg bg-white p-6 shadow-sm md:p-8">
        <h1 className="text-2xl text-black font-bold tracking-tight text-center">
          Please complete the form for a successful enquiry
        </h1>

        <div className="mt-8 grid place-items-center">
          <section className="w-full">

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* First name + Last name */}
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="firstName" className={labelClass}>
                    First name<span className="text-red-500"> *</span>

                  </label>
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    required
                    lang="en"
                    value={form.firstName}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="lastName" className={labelClass}>
                    Last name<span className="text-red-500"> *</span>

                  </label>
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    lang="en"
                    required
                    value={form.lastName}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>

              {/* County + Country */}
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="flex-1">
                  <label htmlFor="county" className={labelClass}>
                    County<span className="text-red-500"> *</span>

                  </label>
                  <select
                    id="county"
                    name="county"
                    required
                    lang="en"
                    value={form.county}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="" disabled>
                      Please select from list...
                    </option>
                    {COUNTIES.map((county) => (
                      <option key={county} value={county}>
                        {county}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label htmlFor="country" className={labelClass}>
                    Country
                  </label>
                  <input
                    id="country"
                    name="country"
                    type="text"
                    placeholder="Optional"
                    value={form.country}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Country code + Phone number */}
              <div>
                <label htmlFor="phoneNumber" className={labelClass}>
                  Phone number<span className="text-red-500"> *</span>

                </label>
                <PhoneInput
                  id="phoneNumber"
                  countryCode={form.phoneCountryCode}
                  phoneNumber={form.phoneNumber}
                  required
                  onChangeAction={({ phoneCountryCode, phoneNumber }) =>
                    setForm((prev) => ({
                      ...prev,
                      phoneCountryCode,
                      phoneNumber,
                    }))
                  }
                />
              </div>

              {/* Email address */}
              <div>
                <label htmlFor="email" className={labelClass}>
                  Email address<span className="text-red-500"> *</span>

                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  lang="en"
                  value={form.email}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              {/* Organisation (optional) */}
              <div>
                <label htmlFor="organisation" className={labelClass}>
                  Your club, School or Institution name
                </label>
                <input
                  id="organisation"
                  name="organisation"
                  type="text"
                  value={form.organisation}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              {/* Quantity required */}
              <div>
                <label htmlFor="quantity" className={labelClass}>
                  Estimate quantity required<span className="text-red-500"> *</span>

                </label>
                <input
                  id="quantity"
                  name="quantity"
                  type="number"
                  placeholder="Minimum 12 quantity or €250 worth of order value"
                  min={12}
                  step={1}
                  required
                  value={form.quantity}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              {/* Additional information (optional) */}
              <div>
                <label htmlFor="message" className={labelClass}>
                  Additional information
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={5}
                  value={form.message}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Any extra information about sizes, colours, specific requirements, etc."
                />
              </div>

              <div className="flex justify-center pt-2">
                <Button>
                  Submit
                </Button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
