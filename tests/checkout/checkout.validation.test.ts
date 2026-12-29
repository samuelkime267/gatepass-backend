import request from "supertest";
import { app } from "@/app";

describe("Checkout validation", () => {
  it("POST /api/v1/checkout/otp/request rejects invalid email", async () => {
    const res = await request(app).post("/api/v1/checkout/otp/request").send({ email: "bad" });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/checkout/otp/verify rejects missing otp", async () => {
    const res = await request(app).post("/api/v1/checkout/otp/verify").send({ email: "a@b.com" });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/checkout/reserve requires Idempotency-Key", async () => {
    const res = await request(app)
      .post("/api/v1/checkout/reserve")
      .send({
        eventId: 1,
        buyerName: "Test",
        buyerEmail: "test@example.com",
        buyerPhone: "08000000000",
        items: [{ ticketTypeId: 1, quantity: 1 }],
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/checkout/payment/initialize requires Idempotency-Key", async () => {
    const res = await request(app).post("/api/v1/checkout/payment/initialize").send({ orderId: 1 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
