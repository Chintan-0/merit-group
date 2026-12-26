export async function GET() {
  const backend = process.env.BACKEND_URL || "http://127.0.0.1:4000";
  try {
    const response = await fetch(backend + "/api/health", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    const body = await response.json();
    return Response.json({ backend: response.ok ? "ok" : "error", database: body.status === "ok" ? "connected" : "error",
      checkedAt: new Date().toISOString() }, { status: response.ok ? 200 : 503 });
  } catch {
    return Response.json({ backend: "unavailable", database: "unavailable", checkedAt: new Date().toISOString() }, { status: 503 });
  }
}
