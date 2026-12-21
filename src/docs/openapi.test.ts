import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { app } from "../app.ts";
import { OPENAPI_FILE } from "./docs.router.ts";

// Routes that are not part of the API: the documentation itself.
const IGNORED_PREFIXES = ["/docs"];

// Express keeps routes in an internal stack: `route` for a route, `handle`
// with its own `stack` for a mounted router, `rawPath` for the mount path.
function collectRoutes(stack: unknown, prefix: string): string[] {
  if (!Array.isArray(stack)) {
    return [];
  }
  return stack.flatMap((layer: unknown): string[] => {
    if (typeof layer !== "object" || layer === null) {
      return [];
    }
    if ("route" in layer && layer.route !== undefined) {
      return routeEntries(layer.route, prefix);
    }
    if (
      "handle" in layer &&
      typeof layer.handle === "function" &&
      "stack" in layer.handle &&
      "rawPath" in layer &&
      typeof layer.rawPath === "string"
    ) {
      return collectRoutes(layer.handle.stack, prefix + layer.rawPath);
    }
    return [];
  });
}

function routeEntries(route: unknown, prefix: string): string[] {
  if (
    typeof route !== "object" ||
    route === null ||
    !("path" in route) ||
    typeof route.path !== "string" ||
    !("methods" in route) ||
    typeof route.methods !== "object" ||
    route.methods === null
  ) {
    return [];
  }
  const fullPath = (prefix + route.path).replace(/\/$/, "") || "/";
  const openapiPath = fullPath.replace(/:(\w+)/g, "{$1}");
  return Object.keys(route.methods).map(
    (method) => `${method.toUpperCase()} ${openapiPath}`,
  );
}

const HTTP_METHODS = new Set([
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
]);

function documentedRoutes(): string[] {
  const document: unknown = parse(readFileSync(OPENAPI_FILE, "utf8"));
  if (
    typeof document !== "object" ||
    document === null ||
    !("paths" in document) ||
    typeof document.paths !== "object" ||
    document.paths === null
  ) {
    throw new Error(`${OPENAPI_FILE} has no paths`);
  }
  const paths: object = document.paths;
  return Object.entries(paths).flatMap(([path, item]: [string, unknown]) =>
    typeof item === "object" && item !== null
      ? Object.keys(item)
          .filter((key) => HTTP_METHODS.has(key))
          .map((method) => `${method.toUpperCase()} ${path}`)
      : [],
  );
}

describe("docs/openapi.yaml", () => {
  it("describes exactly the endpoints that exist in the code", () => {
    const codeRoutes = collectRoutes(app.router.stack, "").filter(
      (route) =>
        !IGNORED_PREFIXES.some((prefix) =>
          route.split(" ")[1]?.startsWith(prefix),
        ),
    );

    expect(codeRoutes.length).toBeGreaterThan(0);
    expect(documentedRoutes().sort()).toEqual(codeRoutes.sort());
  });
});
