import request from "supertest";
import { app } from "@/app";

describe("Health", () => {
  it("GET /health returns ok", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(typeof res.body.data?.uptime).toBe("number");
    expect(res.body.data.uptime).toBeGreaterThanOrEqual(0);
  });
});
