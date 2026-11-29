import { extendZodWithOpenApi } from "@hono/zod-openapi";
import { z } from "zod";

/**
 * Zod copies a schema's methods onto it when it is created, so `.openapi()`
 * exists only on schemas made after this runs. Shared models in src/lib
 * build their schemas at import time, and the production bundle can load
 * them before @hono/zod-openapi does, so the Worker entry imports this
 * first.
 */
extendZodWithOpenApi(z);
