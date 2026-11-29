// Publica a especificação OpenAPI junto com o site (/api-docs/openapi.json) para o Swagger UI.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/api-docs", { recursive: true });
copyFileSync("docs/api/openapi.json", "public/api-docs/openapi.json");
