import type { AppDeps } from "../app";
import { createRouter, webContext } from "../lib/hono";
import { getProfile } from "../services/profile";

export function createProfileRoutes(deps: AppDeps) {
  return createRouter().get("/", (c) => {
    const ctx = webContext(deps, c);
    return c.json(getProfile(ctx, ctx));
  });
}
