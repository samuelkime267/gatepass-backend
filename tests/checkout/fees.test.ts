import { computeFees } from "@/services/checkout";

describe("computeFees", () => {
  it("computes 5% + 100 NGN per ticket unit (kobo)", () => {
    // 2 units at 500000 kobo (₦5000) each => subtotal 1,000,000
    // percentage 5% = 50,000; flat 100 NGN per unit = 10,000 kobo * 2 = 20,000
    const fees = computeFees([{ unitPrice: 500000, quantity: 2 }]);
    expect(fees.subtotal).toBe(1000000);
    expect(fees.platformFee).toBe(70000);
    expect(fees.totalAmount).toBe(1070000);
    expect(fees.totalUnits).toBe(2);
  });
});
