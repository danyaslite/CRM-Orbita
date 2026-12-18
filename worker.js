import { protect } from "./protect.js";
import { dataCenter } from "./data-center.js";
import { legal,gate } from "./legal.js";
import { active, emailRoute } from "./email.js";
import { entry } from "./entry.js";
import { intake } from "./intake.js";
import { radar } from "./radar-api.js";
export default {
  fetch(req,env){return protect(req,env,route,allowedScripts)}
};
async function route(req, env) {
    const url = new URL(req.url),
      path = url.pathname;
    const primary = env.PRIMARY_OWNER || "";
    const visitor = null;
    const reply = (obj, status = 200) =>
      Response.json(obj, { status, headers: { "cache-control": "no-store" } });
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
    if(path==="/rights" && req.method==="POST" && !primary) return new Response("Администратор не настроен",{status:503});
    const doc=await legal(req,env.DB,primary);
    if(doc) return doc;
    if(path==="/demo" && req.method==="GET")return guestPage();
    let owner = await active(req,env.DB);
    if(path==="/my-data" || path.startsWith("/my-data/"))
      return dataCenter(req,env.DB,owner);
    if(owner && !["/apply","/email/logout","/email/login","/email/register"].includes(path)){
      const notice=await gate(req,env.DB,owner,visitor?"platform":"email");
      if(notice)return notice;
    }
    if (path === "/email/ready" && visitor)
      return entry("/",false,"","",true);
    if (["/email/setup","/email/login","/email/logout","/email/register"].includes(path))
      return emailRoute(req,env.DB,owner,visitor);
    if(path==="/apply"){
      owner=primary || null;
      if(url.searchParams.has("form")){
        owner=(await env.DB.prepare("SELECT owner FROM forms WHERE code=?").bind(url.searchParams.get("form")).first())?.owner;
        if(!owner) return new Response("Форма не найдена",{status:404});
      }
    }
    if(path==="/apply" && !owner) return new Response("Форма пока недоступна",{status:503});
    if (!owner) {
      if(path==="/" && req.method==="GET")
        return guestPage();
      if (path.startsWith("/api/")) return reply({error: visitor ? "Нет доступа" : "Войдите в CRM"}, visitor ? 403 : 401);
      return entry(path, !!visitor);
    }
    if(path==="/api/radar/tick" && (!primary || owner!==primary)) return reply({},403);
    let page=html;
    if(owner!==primary && !path.startsWith("/api/") && path!=="/apply"){
      let form=await env.DB.prepare("SELECT code FROM forms WHERE owner=?").bind(owner).first();
      if(!form){
        await env.DB.prepare("INSERT OR IGNORE INTO forms(owner,code) VALUES(?,?)").bind(owner,crypto.randomUUID()).run();
        form=await env.DB.prepare("SELECT code FROM forms WHERE owner=?").bind(owner).first();
      }
      page=html.replace("<head>",'<head><meta name="form-code" content="'+form.code+'">');
    }
    if (path === "/orbita-crm.html")
      return new Response(page, {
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
      return new Response(path === "/apply" ? applyHtml : page, {
        headers: {
          "content-type": "text/html;charset=utf-8",
          "cache-control": "no-store",
          "referrer-policy": "same-origin",
        },
      });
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
}
function guestPage(){
  return new Response(html.replace("<head>",'<head><meta name="guest" content="1">'),{headers:{"content-type":"text/html;charset=utf-8","cache-control":"private, no-store"}});
}
