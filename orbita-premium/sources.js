export const networks = {
  tg: "Telegram",
  vc: "vc.ru",
  career: "Хабр Карьера",
  freelancer: "Freelancer",
  habr: "Хабр",
  dtf: "DTF",
  bsky: "Bluesky",
  mastodon: "Mastodon",
};
export const defaultChannels = ["freelancetaverna", "normremote"];
export function cleanChannels(raw) {
  return [
    ...new Set(
      raw
        .split(/[\s,;]+/)
        .filter(Boolean)
        .map((s) =>
          s
            .replace(/^(?:https?:\/\/)?t\.me\/(?:s\/)?|^@/i, "")
            .replace(/\/$/, "")
            .toLowerCase(),
        ),
    ),
  ];
}
export function phrases(s) {
  return [
    ...new Set(
      String(s || "")
        .split(/[,;]+/)
        .map((x) => x.trim().replace(/\s+/g, " "))
        .filter(Boolean),
    ),
  ];
}
export function normalize(input) {
  const terms = phrases(input.q);
  const q = terms.join(", ");
  const niche = String(input.niche || "")
    .trim()
    .slice(0, 55);
  const exclude = phrases(input.exclude).join(", ");
  if (
    terms.length > 3 ||
    terms.some((t) => t.length < 2 || !/[\p{L}\p{N}]/u.test(t))
  )
    throw Error(
      "Введите до трёх фраз через запятую, минимум два символа в каждой.",
    );
  if (exclude.length > 120)
    throw Error("Сократите список исключений до 120 символов.");
  const sources = Object.keys(networks).filter(
    (k) => Array.isArray(input.sources) && input.sources.includes(k),
  );
  const channels = cleanChannels(String(input.channels || ""));
  if (q.length < 2 || q.length > 90 || !/[\p{L}\p{N}]/u.test(q))
    throw Error("Введите от 2 до 90 символов для поиска.");
  if (input.intent && !sources.some((k) => !["bsky", "mastodon"].includes(k)))
    throw Error("Выберите хотя бы один источник публикаций или проектов.");
  if (!sources.length) throw Error("Выберите хотя бы одну площадку.");
  if (
    sources.includes("tg") &&
    (!channels.length ||
      channels.length > 4 ||
      channels.some((s) => !/^([a-z][a-z0-9_]{3,31})$/.test(s)))
  )
    throw Error("Укажите от 1 до 4 публичных каналов Telegram через запятую.");
  return {
    q,
    niche,
    exclude,
    sources,
    channels: sources.includes("tg") ? channels : [],
    days: [7, 30, 90].includes(+input.days) ? +input.days : 0,
    intent: !!input.intent,
  };
}
const decode = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export function plain(s) {
  return String(s || "")
    .replace(/<[^>]*>/g, " ")
    .replace(
      /&(amp|lt|gt|quot|apos|nbsp|#\d+|#x[0-9a-f]+);/gi,
      (_, code) =>
        decode[code] ||
        String.fromCodePoint(
          Math.min(1114111, Number(code.slice(1).replace(/^x/, "0x")) || 32),
        ),
    )
    .replace(/[\u200b-\u200f\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
const norm = (s) => s.toLowerCase().replaceAll("ё", "е");
const demand =
  /(?:^|[^\p{L}])(?:ищу|ищем|ищут|ищется|нужен|нужн[аыо]|требуется|требуются|подскажите|порекомендуйте|посоветуйте|закажу|закупаем|куплю|кто может|looking for|need a|seeking|hiring)(?:[^\p{L}]|$)/iu;
function entry(source, id, title, body, author, link, time, profile) {
  const url = new URL(link);
  if (url.protocol !== "https:" || url.username || url.password) return null;
  if (source === "vc" && url.hostname !== "vc.ru") return null;
  if (
    ["habr", "dtf", "career", "freelancer"].includes(source) &&
    url.hostname !==
      {
        habr: "habr.com",
        dtf: "dtf.ru",
        career: "career.habr.com",
        freelancer: "www.freelancer.com",
      }[source]
  )
    return null;
  if (source === "mastodon" && url.hostname !== "mastodon.social") return null;
  return {
    id: source + ":" + id,
    source,
    title: plain(title).slice(0, 115),
    text: plain(body),
    author: plain(author).slice(0, 75),
    url: url.href,
    at: time || 0,
    profile: !!profile,
  };
}
export function parseTelegram(s, channel) {
  if (!s.includes("tgme_channel_info"))
    throw Error("Канал @" + channel + " недоступен для просмотра.");
  const results = [];
  for (const part of s.split('data-post="').slice(1)) {
    const ref = part.match(/^([a-z0-9_]+)\/(\d+)"/i);
    const text = plain(
      part.match(
        /<div class="tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/,
      )?.[1],
    );
    const date = Date.parse(part.match(/<time datetime="([^"]+)"/)?.[1]);
    if (!ref || ref[1].toLowerCase() !== channel || !text) continue;
    const id = channel + "/" + ref[2];
    const title =
      text
        .replace(/^(?:#[\p{L}\d_]+\s+)+/u, "")
        .split(/Подробнее|[.!?]\s/)[0] || text;
    results.push(
      entry(
        "tg",
        id,
        title.slice(0, 92),
        text,
        "@" + channel,
        "https://t.me/" + id,
        date,
      ),
    );
  }
  return results;
}
export function parseResults(source, data) {
  if (source === "career" || source === "habr") {
    if (!data.includes("<rss")) throw Error("RSS");
    return data
      .split("<item>")
      .slice(1)
      .map((block) => {
        const tag = (k) =>
          (block.split("<" + k + ">")[1] || "")
            .split("</" + k + ">")[0]
            .replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, "")
            .trim();
        const link = tag("link").split("?")[0];
        if (!link || !tag("title")) return null;
        const item = entry(
          source,
          link,
          tag("title"),
          tag("description"),
          tag("author") || tag("dc:creator") || networks[source],
          link,
          Date.parse(tag("pubDate")),
        );
        if (item && source === "career") item.offer = true;
        return item;
      });
  }
  if (source === "freelancer")
    return data.result.projects
      .filter((x) => x.seo_url && x.title)
      .map((x) => {
        const item = entry(
          source,
          x.id,
          x.title,
          x.preview_description,
          "Проект № " + x.id,
          "https://www.freelancer.com/projects/" + x.seo_url,
          x.time_submitted * 1000,
        );
        if (item) item.offer = true;
        return item;
      });
  if (source === "vc" || source === "dtf")
    return data.result.contents.flatMap(({ data: d, type }) => {
      if (
        type !== "entry" ||
        !d?.url ||
        !d.isPublished ||
        d.isRemovedByUserRequest ||
        d.isBlur
      )
        return [];
      const text = (d.blocks || [])
        .filter((x) => x.type === "text" && !x.hidden)
        .map((x) => x.data?.text)
        .join(" ");
      return [
        entry(
          source,
          d.id,
          d.title || plain(text).slice(0, 85),
          text,
          d.author?.name,
          d.url,
          d.date * 1000,
        ),
      ];
    });
  if (source === "bsky")
    return data.actors
      .filter((a) => a.handle && a.did)
      .map((a) =>
        entry(
          source,
          a.did,
          a.displayName || a.handle,
          a.description,
          "@" + a.handle,
          "https://bsky.app/profile/" + encodeURIComponent(a.did),
          0,
          true,
        ),
      );
  return data.accounts
    .filter(
      (a) => !a.bot && !a.locked && /^[\w.\-]+(?:@[\w.\-]+)?$/u.test(a.acct),
    )
    .map((a) =>
      entry(
        source,
        a.id,
        a.display_name || a.acct,
        a.note,
        "@" + a.acct,
        "https://mastodon.social/@" + a.acct,
        0,
        true,
      ),
    );
}
export function rank(items, query) {
  const words = norm(query.q)
    .split(/[^\p{L}\d]+/u)
    .filter(Boolean);
  const blocked = phrases(query.exclude).map(norm);
  const unique = new Map();
  for (const x of items) {
    if (!x || !x.title || unique.has(x.id)) continue;
    if (
      query.days &&
      !x.profile &&
      (!x.at || x.at < Date.now() - query.days * 86400000)
    )
      continue;
    const full = norm([x.title, x.text, x.author].join(" "));
    if (blocked.some((w) => full.includes(w))) continue;
    if (!words.every((w) => full.includes(w))) continue;
    const pos = norm(x.text).indexOf(words[0]);
    const start = pos > 100 ? pos - 70 : 0;
    const excerpt =
      (start ? "…" : "") +
      x.text.slice(start, start + 360) +
      (x.text.length > start + 360 ? "…" : "");
    const intent =
      !x.profile &&
      (x.offer || demand.test(x.title + " " + excerpt.slice(0, 190)));
    if (query.intent && !intent) continue;
    unique.set(x.id, { ...x, text: excerpt, intent });
  }
  return [...unique.values()].sort(
    (a, b) => Number(b.intent) - Number(a.intent) || b.at - a.at,
  );
}
async function request(url, read, timeout = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, {
      headers: { Accept: read === "text" ? "text/html" : "application/json" },
      signal: controller.signal,
      redirect: "manual",
    });
    if (!res.ok) throw Error("HTTP " + res.status);
    return await res[read]();
  } finally {
    clearTimeout(timer);
  }
}
export async function searchSocial(input) {
  const query = normalize(input);
  const terms = phrases(query.q);
  const selected = query.intent
    ? query.sources.filter((id) => !["bsky", "mastodon"].includes(id))
    : query.sources;
  const candidates = selected.flatMap((k) =>
    k === "tg"
      ? query.channels.map((channel) => ({ source: k, channel }))
      : [{ source: k }],
  );
  const targets = terms.flatMap((term) =>
    candidates.map((t) => ({ ...t, term })),
  );
  const work = async ({ source, channel, term }) => {
    const q = encodeURIComponent(term);
    const name =
      (channel ? "@" + channel : networks[source]) +
      (terms.length > 1 ? " («" + term + "»)" : "");

    try {
      let rows;
      if (source === "tg") {
        const data = await request(
          "https://t.me/s/" + channel + "?q=" + q,
          "text",
        );
        rows = parseTelegram(data, channel);
      } else if (source === "career" || source === "habr") {
        const path =
          source === "career"
            ? "https://career.habr.com/vacancies/rss?q=" + q
            : "https://habr.com/ru/rss/search/?target_type=posts&order=date&q=" +
              q;
        rows = parseResults(source, await request(path, "text"));
      } else {
        const url = {
          dtf: "https://api.dtf.ru/v2.8/search?query=" + q,
          freelancer:
            "https://www.freelancer.com/api/projects/0.1/projects/active/?query=" +
            q +
            "&limit=12",
          vc: "https://api.vc.ru/v2.8/search?query=" + q,
          bsky:
            "https://public.api.bsky.app/xrpc/app.bsky.actor.searchActors?q=" +
            q +
            "&limit=18",
          mastodon:
            "https://mastodon.social/api/v2/search?type=accounts&limit=18&q=" +
            q,
        }[source];
        rows = parseResults(source, await request(url, "json"));
      }
      return {
        name,
        rows: rank(rows, { ...query, q: term }).map((x) => ({
          ...x,
          matched: term,
        })),
      };
    } catch (e) {
      return {
        name,
        rows: [],
        error: /^HTTP \d+$/.test(e.message) ? e.message : "нет ответа",
      };
    }
  };
  const batches = [];
  for (let i = 0; i < targets.length; i += 5)
    batches.push(...(await Promise.all(targets.slice(i, i + 5).map(work))));
  const count = new Map(),
    unique = new Map();
  for (const item of batches.flatMap((b) => b.rows))
    if (!unique.has(item.id) || (item.intent && !unique.get(item.id).intent))
      unique.set(item.id, item);
  const results = [...unique.values()]
    .sort((a, b) => Number(b.intent) - Number(a.intent) || b.at - a.at)
    .filter((row) => {
      const key = row.source === "tg" ? row.author : row.source;
      count.set(key, (count.get(key) || 0) + 1);
      return count.get(key) <= 14;
    });
  const errors = batches
    .filter((b) => b.error)
    .map((b) => b.name + " · " + b.error);
  return {
    results,
    errors,
    ok: batches.length > errors.length,
    checked: Date.now(),
  };
}
