import { intake } from "./intake.js";
import { radar } from "./radar-api.js";
export default {
  async fetch(req, env) {
    const url = new URL(req.url),
      path = url.pathname;
    if (Object.hasOwn(assets, path)) {
      const [type, data] = assets[path];
      return new Response(
        Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
        {
          headers: {
            "content-type": type,
            "cache-control": "private, max-age=86400",
          },
        },
      );
    }
    if (path === "/orbita-crm.html")
      return new Response(html, {
        headers: {
          "content-type": "text/html;charset=utf-8",
          "content-disposition": "attachment; filename=orbita-crm.html",
          "cache-control": "no-store",
        },
      });
    if (
      path !== "/api/intake" &&
      !(path === "/apply" && req.method !== "GET") &&
      path != "/api/data" &&
      path !== "/api/radar" &&
      path !== "/api/radar/tick"
    )
      return new Response(path === "/apply" ? applyHtml : html, {
        headers: {
          "content-type": "text/html;charset=utf-8",
          "cache-control": "no-store",
          "referrer-policy": "same-origin",
        },
      });
    const owner = "a25b53a5-fca0-572b-91ce-76eb7441d2b9";
    const reply = (obj, status = 200) =>
      Response.json(obj, { status, headers: { "cache-control": "no-store" } });
    if (path === "/api/intake" || path === "/apply")
      return intake(req, env.DB, owner, reply, path === "/apply");
    if (path.startsWith("/api/radar"))
      return radar(req, env.DB, owner, path, reply);
    if (!owner) return reply({}, 401);
    const db = env.DB;
    if (req.method === "GET") {
      const row = await db
        .prepare("SELECT rev,records FROM workspaces WHERE owner=?")
        .bind(owner)
        .first();
      return reply(
        row ? { rev: row.rev, data: JSON.parse(row.records) } : { rev: 0 },
      );
    }
    if (
      req.method !== "PUT" ||
      !req.headers.get("content-type")?.startsWith("application/json") ||
      req.headers.get("sec-fetch-site") === "cross-site"
    )
      return reply({}, 403);
    const { rev, data } = await req.json();
    if (
      !Number.isSafeInteger(rev) ||
      rev < 0 ||
      !data ||
      !["tasks", "deals", "clients", "users", "events"].every((k) =>
        Array.isArray(data[k]),
      )
    )
      return reply({}, 400);
    const records = JSON.stringify(data);
    if (new TextEncoder().encode(records).length > 1800000)
      return reply({}, 413);
    const save =
      rev === 0
        ? db
            .prepare(
              "INSERT OR IGNORE INTO workspaces(owner,records,rev) VALUES(?,?,1)",
            )
            .bind(owner, records)
        : db
            .prepare(
              "UPDATE workspaces SET records=?,rev=rev+1 WHERE owner=? AND rev=?",
            )
            .bind(records, owner, rev);
    const r = await save.run();
    return r.meta.changes ? reply({ rev: rev + 1 }) : reply({}, 409);
  },
};
