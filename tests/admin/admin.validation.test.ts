import request from "supertest";
import { app } from "@/app";

describe("Admin API", () => {
  it("GET /api/v1/admin/organizations requires auth", async () => {
    const res = await request(app).get("/api/v1/admin/organizations");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("GET /api/v1/admin/audit-logs requires auth", async () => {
    const res = await request(app).get("/api/v1/admin/audit-logs");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
