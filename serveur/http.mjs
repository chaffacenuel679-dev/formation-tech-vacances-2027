// Transforme une fonction de logique.mjs en point d'accès web (Request -> Response, standard du Web).
// Fonctionne sur Vercel et sur tout hébergeur qui accepte ce format (Netlify, Deno...).
import { HttpsError } from "./logique.mjs";

const STATUTS = { "invalid-argument": 400, "permission-denied": 403, "not-found": 404, "already-exists": 409,
  "failed-precondition": 412, unavailable: 503, internal: 500 };

// Origines autorisées à appeler le serveur depuis un navigateur (séparées par des virgules).
const origines = () => (process.env.ALLOWED_ORIGINS || "https://chaffacenuel679-dev.github.io")
  .split(",").map((o) => o.trim()).filter(Boolean);

function entetes(request) {
  const h = { "Content-Type": "application/json; charset=utf-8", Vary: "Origin" };
  const o = request.headers.get("origin");
  if (o && origines().includes(o)) {
    h["Access-Control-Allow-Origin"] = o;
    h["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    h["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
    h["Access-Control-Max-Age"] = "3600";
  }
  return h;
}

export function pointAcces(fonction) {
  return {
    async fetch(request) {
      const h = entetes(request);
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
      if (request.method !== "POST") return new Response(JSON.stringify({ error: { code: "invalid-argument", message: "POST uniquement" } }), { status: 405, headers: h });
      let data = {};
      try { data = await request.json(); } catch { data = {}; }
      const auth = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "") || null;
      try {
        const resultat = await fonction(data && data.data !== undefined ? data.data : data, auth);
        return new Response(JSON.stringify({ data: resultat }), { status: 200, headers: h });
      } catch (err) {
        const code = err instanceof HttpsError ? err.code : "internal";
        if (!(err instanceof HttpsError)) console.error(err);
        const message = err instanceof HttpsError ? err.message : "Erreur du serveur. Réessaie.";
        return new Response(JSON.stringify({ error: { code, message } }), { status: STATUTS[code] || 500, headers: h });
      }
    },
  };
}
