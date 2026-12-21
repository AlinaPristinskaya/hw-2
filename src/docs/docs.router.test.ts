import { readFileSync } from "node:fs";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { OPENAPI_FILE } from "./docs.router.ts";

describe("GET /docs", () => {
  it.each(["/docs", "/docs/"])(
    "returns the Swagger UI page at %s without a session",
    async (path) => {
      const res = await request(app).get(path);

      expect(res.status).toBe(200);
      expect(res.type).toBe("text/html");
      expect(res.text).toContain('<div id="swagger-ui">');
      expect(res.text).toContain('<base href="/docs/">');
    },
  );

  it.each([
    ["/docs/swagger-ui.css", "text/css"],
    ["/docs/swagger-ui-bundle.js", "text/javascript"],
    ["/docs/swagger-ui-standalone-preset.js", "text/javascript"],
    ["/docs/favicon-32x32.png", "image/png"],
  ])("serves the page file %s", async (path, type) => {
    const res = await request(app).get(path);

    expect(res.status).toBe(200);
    expect(res.type).toBe(type);
  });

  it("serves an init script that loads the OpenAPI description", async () => {
    const res = await request(app).get("/docs/swagger-ui-init.js");

    expect(res.status).toBe(200);
    expect(res.text).toContain('"swaggerUrl": "/docs/openapi.yaml"');
  });

  it.each(["/docs/index.html", "/docs/package.json", "/docs/unknown"])(
    "answers 404 for %s",
    async (path) => {
      const res = await request(app).get(path);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: "Route not found" });
    },
  );
});

describe("GET /docs/openapi.yaml", () => {
  it("returns docs/openapi.yaml without a session", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    expect(res.type).toBe("application/yaml");
    expect(res.text).toBe(readFileSync(OPENAPI_FILE, "utf8"));
  });
});
