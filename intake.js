export const formOrigin =
  "https://orbita-crm-s1l9qw.lastfrond512.chatgpt.site/apply";
export const topics = [
  "Консультация",
  "Стоимость и сроки",
  "Заказ услуги",
  "Покупка товара",
  "Сотрудничество",
  "Другой вопрос",
];
const states = ["new", "accepted", "archived"];
const fields = "id,created,name,contact,topic,message,source,state";
function validId(id) {
  return (
    typeof id === "string" &&
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)
  );
}
export async function intake(req, db, owner, reply, customer) {
  if (!owner)
    return reply({ error: "Для отправки заявки войдите на сайт." }, 401);
  if (
    req.method !== "POST" ||
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return reply({}, 403);
  const raw = await req.text();
  if (raw.length > 16000)
    return reply({ error: "Сократите текст заявки." }, 413);
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return reply({}, 400);
  }
  if (!data || typeof data !== "object") return reply({}, 400);
  const { action, id, state } = data;
  if (customer || action === "create") {
    const bad = (error) => reply({ error }, 400);
    if (!validId(id) || data.website)
      return bad("Не удалось проверить форму. Обновите страницу.");
    if (customer && data.consent !== true)
      return bad("Нужно согласие на обработку данных.");
    const [name, contact, topic, message] = [
      "name",
      "contact",
      "topic",
      "message",
    ].map((key) => (typeof data[key] === "string" ? data[key].trim() : ""));
    if (!name || name.length > 90) return bad("Укажите имя до 90 символов.");
    if (
      contact.length > 160 ||
      !(
        /^[^\s@?#]+@[^\s@?#]+\.[^\s@?#]{2,}$/.test(contact) ||
        /^@[a-zA-Z0-9_]{5,32}$/.test(contact) ||
        (/^\+?[\d ()-]+$/.test(contact) &&
          /^\d{7,15}$/.test(contact.replace(/\D/g, "")))
      )
    )
      return bad(
        "Укажите телефон с кодом города или страны, почту или @имя в Telegram.",
      );
    if (!topics.includes(topic)) return bad("Выберите тему заявки.");
    if (message.length > 2000 || (customer && message.length < 5))
      return bad("Опишите задачу в пределах 5–2000 символов.");
    const source = customer ? "form" : "crm";
    await db
      .prepare(
        "INSERT INTO requests(id,owner,created,name,contact,topic,message,source) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
      )
      .bind(id, owner, Date.now(), name, contact, topic, message, source)
      .run();
    const item = await db
      .prepare("SELECT " + fields + " FROM requests WHERE owner=? AND id=?")
      .bind(owner, id)
      .first();
    if (
      !item ||
      Object.entries({ name, contact, topic, message, source }).some(
        ([k, v]) => item[k] !== v,
      )
    )
      return reply(
        {
          error: "Заявка с этим номером уже сохранена. Проверьте список.",
          conflict: true,
        },
        409,
      );
    return reply({
      ok: true,
      ref: id.slice(0, 8).toUpperCase(),
      ...(!customer ? { item } : {}),
    });
  }
  if (action === "status" && validId(id) && states.includes(state)) {
    const r = await db
      .prepare("UPDATE requests SET state=? WHERE owner=? AND id=?")
      .bind(state, owner, id)
      .run();
    return r.meta.changes ? reply({ ok: true }) : reply({}, 404);
  }
  if (action === "list") {
    const filter = state ?? "new";
    if (!states.includes(filter)) return reply({}, 400);
    let sql = "SELECT " + fields + " FROM requests WHERE owner=? AND state=?";
    const params = [owner, filter];
    if (data.before) {
      if (
        !Number.isSafeInteger(data.before.created) ||
        !validId(data.before.id)
      )
        return reply({}, 400);
      sql += " AND (created,id)<(?,?)";
      params.push(data.before.created, data.before.id);
    }
    const { results } = await db
      .prepare(sql + " ORDER BY created DESC,id DESC LIMIT 51")
      .bind(...params)
      .all();
    const counts = { new: 0, accepted: 0, archived: 0 };
    const totals = await db
      .prepare(
        "SELECT state,count(*) AS n FROM requests WHERE owner=? GROUP BY state",
      )
      .bind(owner)
      .all();
    for (const row of totals.results) counts[row.state] = row.n;
    return reply({
      items: results.slice(0, 50),
      more: results.length > 50,
      counts,
      newCount: counts.new,
    });
  }
  return reply({}, 400);
}
