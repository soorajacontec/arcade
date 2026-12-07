import { auth } from "@/lib/auth";

/** Admin check plus a same-origin check for maintenance POSTs. Returns an error response or the session. */
export async function maintenanceSession(request: Request) {
  const session = await auth();
  if (session?.user.role !== "ADMIN") {
    return { response: Response.json({ error: "Not authorized" }, { status: 403 }) };
  }

  // Refuse requests started by another site.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || new URL(origin).host !== host) {
    return { response: Response.json({ error: "Request not allowed" }, { status: 403 }) };
  }
  return { session };
}
