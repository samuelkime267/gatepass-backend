import request from "supertest";
import { app } from "@/app";

describe("Docs", () => {
  it("GET /docs/openapi.json returns OpenAPI spec", async () => {
    const res = await request(app).get("/docs/openapi.json");

    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.1.0");
    expect(res.body.info?.title).toBe("GatePass API");
    expect(res.body.paths?.["/auth/login"]).toBeDefined();
  });

  it("GET /docs serves Scalar API reference", async () => {
    const res = await request(app).get("/docs/");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/html");
    expect(res.text).toContain("Scalar");
  });
});
