import { defaultNiche } from "./niches.js";
import { normalize, searchSocial, defaultChannels } from "./sources.js";
const empty = () => ({ watches: [], leads: [], seen: [], last: 0 });
const get = async (db, id) => {
  const row = await db
    .prepare("SELECT rev,state FROM radar WHERE owner=?")
    .bind(id)
    .first();
  return { rev: row?.rev || 0, ...(row ? JSON.parse(row.state) : empty()) };
};
async function put(db, id, { rev, ...data }) {
  const json = JSON.stringify(data);
  if (new TextEncoder().encode(json).length > 1600000) throw Error("capacity");
  const saved = rev
    ? await db
        .prepare("UPDATE radar SET rev=rev+1,state=? WHERE owner=? AND rev=?")
        .bind(json, id, rev)
        .run()
    : await db
        .prepare("INSERT OR IGNORE INTO radar(owner,rev,state) VALUES(?,1,?)")
        .bind(id, json)
        .run();
  return !!saved.meta.changes;
}
export function collect(state, watch, run) {
  const known = new Set([...state.seen, ...state.leads.map((x) => x.id)]);
  const added = run.results
    .filter((x) => !known.has(x.id))
    .map((x) => ({ ...x, query: watch.niche || watch.q, found: run.checked }));
  state.leads = [...added, ...state.leads].slice(0, 200);
  state.seen = [...added.map((x) => x.id), ...state.seen].slice(0, 2500);
  watch.errors = run.errors;
  watch.checked = run.checked;
  watch.added = added.length;
  state.last = run.checked;
  return added.length;
}
async function refresh(db, owner, force) {
  const state = await get(db, owner);
  const due = state.watches.filter(
    (w) =>
      w.active &&
      (force ||
        !w.checked ||
        Math.floor(Date.now() / 3600000) > Math.floor(w.checked / 3600000)),
  );
  let added = 0,
    failed = 0;
  if (due.length) {
    const runs = await Promise.all(due.map(searchSocial));
    for (const [i, w] of due.entries()) {
      if (!runs[i].ok) failed++;
      added += collect(state, w, runs[i]);
    }
    if (!(await put(db, owner, state))) return { conflict: true };
  }
  return { checked: due.length, added, failed };
}
// Only the private Site service runs scheduled scans. The response has counters only.
async function service(req, db, reply) {
  const key = "@service";
  const log = await get(db, key);
  if (req.method === "GET") return reply(log.summary || {});
  if (
    req.method !== "POST" ||
    req.headers.get("sec-fetch-site") === "cross-site" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply({}, 403);
  const request = await req.json();
  if (request.probe === true) {
    const check = await searchSocial({
      q: "дизайн, design",
      sources: [
        "tg",
        "vc",
        "bsky",
        "mastodon",
        "dtf",
        "career",
        "habr",
        "freelancer",
      ],
      channels: defaultChannels,
    });
    return reply({
      found: check.results.reduce(
        (n, r) => ({ ...n, [r.source]: (n[r.source] || 0) + 1 }),
        {},
      ),
      errors: check.errors,
    });
  }
  const users = await db
    .prepare("SELECT owner FROM radar WHERE owner <> ? AND owner NOT LIKE 'mail:%' AND owner NOT LIKE 'site:%' LIMIT 2")
    .bind(key)
    .all();
  // Private workspace starter. Only initial setup can create it. Never recreate a removed search.
  if (
    request.initialize === true &&
    users.results.length === 0 &&
    !log.initialized
  ) {
    const starter = {
      ...normalize({ ...defaultNiche, channels: defaultChannels }),
      id: crypto.randomUUID(),
      active: true,
      checked: 0,
    };
    const initial = { ...empty(), watches: [starter] };
    if (!(await put(db, "@starter", { ...initial, rev: 0 })))
      return reply({ retry: true }, 409);
    users.results.push({ owner: "@starter" });
  }
  const summary = { at: Date.now(), checked: 0, added: 0, failed: 0 };
  for (const row of users.results) {
    const r = await refresh(db, row.owner, false);
    if (r.conflict) return reply({ retry: true }, 409);
    for (const k of ["checked", "added", "failed"]) summary[k] += r[k];
  }
  if (
    !(await put(db, key, {
      rev: log.rev,
      summary,
      initialized: !!log.initialized || request.initialize === true,
    }))
  )
    return reply({ retry: true }, 409);
  return reply(summary);
}
export async function radar(req, db, owner, path, reply) {
  if (path === "/api/radar/tick") return service(req, db, reply);
  if (!owner || owner === "@service") return reply({}, 401);
  if (req.method === "GET") {
    let data = await get(db, owner);
    if (data.rev === 0 && owner !== "@starter" && !owner.includes(":")) {
      // Claim only the public example, never any other visitor's saved data.
      const claimed = await db
        .prepare("UPDATE OR IGNORE radar SET owner=? WHERE owner=?")
        .bind(owner, "@starter")
        .run();
      if (claimed.meta.changes) data = await get(db, owner);
    }
    return reply(data);
  }
  if (
    req.method !== "POST" ||
    req.headers.get("sec-fetch-site") === "cross-site" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply({}, 403);
  const { action, id, input } = await req.json();
  let query;
  if (["search", "save"].includes(action)) {
    try {
      query = normalize(input);
    } catch (e) {
      return reply({ error: e.message }, 400);
    }
    if (action === "search") return reply(await searchSocial(query));
  }
  const conflict = () =>
    reply(
      { error: "Данные изменились. Обновите список и повторите действие." },
      409,
    );
  if (action === "refresh" || action === "auto") {
    const result = await refresh(db, owner, action === "refresh");
    return result.conflict ? conflict() : reply(await get(db, owner));
  }
  const state = await get(db, owner);
  if (action === "save") {
    if (state.watches.length >= 5)
      return reply(
        {
          error: "Можно отслеживать до пяти запросов. Удалите один из старых.",
        },
        400,
      );
    if (
      state.watches.some(
        (w) =>
          JSON.stringify(normalize(w)).toLowerCase() ===
          JSON.stringify(query).toLowerCase(),
      )
    )
      return reply({ error: "Этот поиск уже сохранён." }, 400);
    const watch = { ...query, id: crypto.randomUUID(), active: true };
    state.watches.unshift(watch);
    collect(state, watch, await searchSocial(query));
  } else if (action === "dismiss") {
    state.leads = state.leads.filter((x) => x.id !== id);
  } else if (action === "toggle") {
    const w = state.watches.find((w) => w.id === id);
    if (!w) return conflict();
    w.active = !w.active;
    if (w.active) w.checked = 0;
  } else if (action === "remove") {
    state.watches = state.watches.filter((w) => w.id !== id);
  } else return reply({}, 400);
  if (!(await put(db, owner, state))) return conflict();
  return reply({ ...state, rev: state.rev + 1 });
}
