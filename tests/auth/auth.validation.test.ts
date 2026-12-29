import request from "supertest";
import { app } from "@/app";

describe("Auth validation (v1)", () => {
  it("POST /api/v1/auth/register rejects missing body", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({});
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/auth/register rejects invalid email", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      email: "not-an-email",
      password: "password123",
    });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/auth/register rejects short password", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      email: "user@example.com",
      password: "short",
    });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/auth/login rejects missing password", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({ email: "a@b.com" });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/auth/verify-email rejects invalid otp format", async () => {
    const res = await request(app).post("/api/v1/auth/verify-email").send({
      email: "a@b.com",
      otp: "12",
    });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/auth/reset-password rejects short password", async () => {
    const res = await request(app).post("/api/v1/auth/reset-password").send({
      email: "a@b.com",
      token: "sometoken",
      newPassword: "short",
    });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/auth/refresh rejects missing token", async () => {
    const res = await request(app).post("/api/v1/auth/refresh").send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
