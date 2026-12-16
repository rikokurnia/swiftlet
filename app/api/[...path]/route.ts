import { session, ApiError } from "../bridge";
import { chat } from "../agent";
import { ZodError } from "zod";

export const maxDuration = 120;
const origins =
  /^(https:\/\/swiftlet\.vercel\.app|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?|chrome-extension:\/\/[a-p]{32})$/;
const allowed =
  /^\/(wallet\/status|contacts(\/[\w-]+)?|payments\/direct|claims\/[\w-]+(\/(claim|cancel))?|agent\/chat)$/;

async function handle(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && !origins.test(origin))
    return new Response(null, { status: 403 });
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    Vary: "Origin",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Swiftlet-Session",
  });
  if (origin) headers.set("Access-Control-Allow-Origin", origin);
  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  try {
    const url = new URL(req.url);
    const path = url.pathname.slice(4);
    if (!allowed.test(path)) throw new ApiError("Unknown route", 404);
    const text = await req.text();
    if (text.length > 50000) throw new ApiError("Request too large", 413);
    if (
      text &&
      !req.headers.get("content-type")?.startsWith("application/json")
    )
      throw new ApiError("Expected JSON", 415);
    const body = text ? JSON.parse(text) : undefined;
    const bridge = await session(req);
    const result =
      path === "/agent/chat" && req.method === "POST"
        ? await chat(body, bridge)
        : await bridge(path + url.search, body, req.method);
    return Response.json(result, { headers });
  } catch (e) {
    const error =
      e instanceof ApiError
        ? e
        : e instanceof SyntaxError || e instanceof ZodError
          ? new ApiError("Invalid request")
          : new ApiError("Upstream service unavailable", 502);
    if (error.status === 502)
      console.warn(
        "Swiftlet upstream",
        e instanceof Error ? e.name : "unknown",
        (e as { statusCode?: number })?.statusCode,
      );
    return Response.json(
      { error: error.message },
      { status: error.status, headers },
    );
  }
}
export { handle as GET, handle as POST, handle as DELETE, handle as OPTIONS };
