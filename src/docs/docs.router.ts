import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Router } from "express";
import swaggerUi from "swagger-ui-express";

export const OPENAPI_FILE = join(
  import.meta.dirname,
  "../../docs/openapi.yaml",
);

const openapiYaml = readFileSync(OPENAPI_FILE, "utf8");

const swaggerUiOptions = {
  customSiteTitle: "mediateka-api docs",
  swaggerUrl: "/docs/openapi.yaml",
};

// The generated page links its files as "./swagger-ui.css" and so on. The base
// makes them resolve under /docs/ also when the page is opened as /docs.
const pageHtml = swaggerUi
  .generateHTML(undefined, swaggerUiOptions)
  .replace("<head>", '<head>\n  <base href="/docs/">');

// Only the files the page loads. Other files of swagger-ui-dist, such as its
// demo index.html, answer 404.
const SWAGGER_UI_FILES = [
  "/swagger-ui.css",
  "/swagger-ui-bundle.js",
  "/swagger-ui-standalone-preset.js",
  "/swagger-ui-init.js",
  "/favicon-32x32.png",
  "/favicon-16x16.png",
];

export const docsRouter = Router();

docsRouter.get("/", (_req, res) => {
  res.type("html").send(pageHtml);
});

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.type("application/yaml").send(openapiYaml);
});

docsRouter.get(
  SWAGGER_UI_FILES,
  ...swaggerUi.serveFiles(undefined, swaggerUiOptions),
);
