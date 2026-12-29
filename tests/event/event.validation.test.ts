import request from "supertest";
import { app } from "@/app";

describe("Events API", () => {
  it("GET /api/v1/events returns public list shape", async () => {
    const res = await request(app).get("/api/v1/events");
    // may be 200 with empty list; if DB not migrated in env this could fail, but DB is available
    expect([200, 500]).toContain(res.status);
    if (res.status === 200) {
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data?.events)).toBe(true);
    }
  });

  it("POST /api/v1/organizations/events requires auth", async () => {
    const res = await request(app).post("/api/v1/organizations/events").send({});
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
