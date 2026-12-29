import request from "supertest";
import { app } from "@/app";

describe("Paystack webhook", () => {
  it("rejects missing signature", async () => {
    const res = await request(app)
      .post("/api/webhooks/paystack")
      .set("Content-Type", "application/json")
      .send({ event: "charge.success", data: { id: 1, reference: "ref" } });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("rejects invalid signature", async () => {
    const res = await request(app)
      .post("/api/webhooks/paystack")
      .set("Content-Type", "application/json")
      .set("x-paystack-signature", "bad")
      .send({ event: "charge.success", data: { id: 1, reference: "ref" } });
    // 400 when secret is configured (signature mismatch), 500 when PAYSTACK_SECRET_KEY is not configured in test env
    expect([400, 500]).toContain(res.status);
    expect(res.body.success).toBe(false);
  });
});
