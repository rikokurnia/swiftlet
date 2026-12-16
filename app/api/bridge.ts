import { createHmac, randomUUID } from "node:crypto";
import { cookies } from "next/headers";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
export async function session(req: Request) {
  const secret = process.env.FIBER_VPS_SECRET;
  const url = process.env.FIBER_VPS_URL;
  if (!secret || !url?.startsWith("https://"))
    throw new ApiError("Bridge unavailable", 503);
  const jar = await cookies();
  let id = req.headers.get("x-swiftlet-session") || jar.get("swiftlet")?.value;
  if (!id || !/^[-\w]{32,80}$/.test(id)) {
    id = randomUUID();
    jar.set("swiftlet", id, {
      httpOnly: true,
      sameSite: "lax",
      secure: new URL(req.url).protocol === "https:",
      maxAge: 2592000,
      path: "/",
    });
  }
  const owner = createHmac("sha256", secret).update(id).digest("hex");
  return async function bridge<T>(
    path: string,
    body?: unknown,
    method = body ? "POST" : "GET",
  ): Promise<T> {
    const res = await fetch(url + path, {
      method,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(90000),
      headers: {
        Authorization: "Bearer " + secret,
        "Content-Type": "application/json",
        "X-Session": owner,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    if (!res.ok)
      throw new ApiError(data.error || "Bridge unavailable", res.status);
    return data;
  };
}
export type Bridge = Awaited<ReturnType<typeof session>>;
