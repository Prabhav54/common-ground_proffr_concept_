import { ZodError } from "zod";
import { NoSessionError } from "./session";

export function jsonError(message: string, status: number, extra: Record<string, unknown> = {}) {
  return Response.json({ error: message, ...extra }, { status });
}

/** Maps known error types to status codes so route handlers stay short. */
export function handleRouteError(err: unknown) {
  if (err instanceof ZodError) {
    return jsonError("Invalid request.", 400, { issues: err.issues.map((i) => `${i.path.join(".")}: ${i.message}`) });
  }
  if (err instanceof NoSessionError) return jsonError(err.message, 401);
  console.error(err);
  return jsonError("Something went wrong on the server.", 500);
}
