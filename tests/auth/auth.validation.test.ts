import request from "supertest";
import { app } from "@/app";

describe("Auth validation", () => {
  it("POST /auth/register rejects missing body", async () => {
    const res = await request(app).post("/auth/register").send({});

    expect(res.status).toBe(400);
    expect(res.body.status).toBe("error");
    expect(res.body.data).toBeNull();
  });

  it("POST /auth/register rejects invalid email", async () => {
    const res = await request(app).post("/auth/register").send({
      email: "not-an-email",
      password: "password123",
    });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe("error");
  });

  it("POST /auth/register rejects short password", async () => {
    const res = await request(app).post("/auth/register").send({
      email: "user@example.com",
      password: "short",
    });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe("error");
  });

  it("POST /auth/login rejects missing password", async () => {
    const res = await request(app).post("/auth/login").send({ email: "a@b.com" });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe("error");
  });

  it("POST /auth/verify-email rejects invalid otp format", async () => {
    const res = await request(app).post("/auth/verify-email").send({
      email: "a@b.com",
      otp: "12",
    });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe("error");
  });

  it("POST /auth/reset-password rejects short password", async () => {
    const res = await request(app).post("/auth/reset-password").send({
      email: "a@b.com",
      token: "sometoken",
      newPassword: "short",
    });

    expect(res.status).toBe(400);
    expect(res.body.status).toBe("error");
  });

  it("POST /auth/refresh rejects missing token", async () => {
    const res = await request(app).post("/auth/refresh").send({});

    expect(res.status).toBe(400);
    expect(res.body.status).toBe("error");
  });
});
