import { safeObjectKey, userRpc } from './uploads.mjs';
import { allowedOrigin } from './origins.mjs';
export async function serveFile(req, env, fetcher = fetch) {
  const headers = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    Vary: "Origin",
  };
  const origin = req.headers.get("origin");
  if (origin && !allowedOrigin(origin, env))
    return new Response("Origin not allowed", { status: 403, headers });
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  if (req.method === "OPTIONS")
    return new Response(null, {
      status: 204,
      headers: {
        ...headers,
        "Access-Control-Allow-Methods": "GET, HEAD",
        "Access-Control-Allow-Headers": "Authorization",
      },
    });
  if (!["GET", "HEAD"].includes(req.method))
    return new Response("Method not allowed", { status: 405, headers });
  const m = new URL(req.url).pathname.match(
    /^\/files\/(field\/)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i,
  );
  if (!m) return new Response("Not found", { status: 404, headers });
  const jwt = req.headers.get("authorization");
  if (!jwt?.startsWith("Bearer "))
    return new Response("Sign in first", { status: 401, headers });
  try {
    const kind = m[1] ? 'field' : 'document';
    const response = await userRpc(env, jwt, 'file_descriptor', { p_id: m[2], p_kind: kind }, fetcher);
    if (!response.ok)
      return new Response("Not allowed", { status: 403, headers });
    const descriptor = await response.json();
    if (!descriptor || !safeObjectKey(descriptor.key, kind))
      return new Response("Not allowed", { status: 403, headers });
    const object = req.method === 'HEAD' ? await env.DOCS.head(descriptor.key) : await env.DOCS.get(descriptor.key);
    if (!object)
      return new Response("File unavailable", { status: 404, headers });
    if (descriptor.verified && (object.size !== descriptor.size || object.customMetadata?.sha256 !== descriptor.sha256))
      return new Response('Stored file verification failed.', { status: 503, headers });
    return new Response(req.method === "HEAD" ? null : object.body, {
      headers: {
        ...headers,
        "Content-Type":
          descriptor.type || "application/octet-stream",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(String(descriptor.name || `xelra-${m[2]}`).replace(/[\\/\x00-\x1f\x7f]/g, '_').slice(0, 200)).replace(/'/g, '%27')}`,
        "Access-Control-Expose-Headers": "Content-Disposition",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("File service unavailable. Try again.", {
      status: 503,
      headers,
    });
  }
}
