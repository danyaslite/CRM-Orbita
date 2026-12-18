import Papa from "papaparse";
import { uid, tags, date, asDate } from "./data.js";
export function parseFile(text, kind, db, stages) {
  const { data, errors, meta } = Papa.parse(text.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim().toLowerCase(),
    transform: (v) => v.trim().replace(/^'(?=[=+@-])/, ""),
  });
  if (
    errors.some((e) => e.code !== "UndetectableDelimiter") ||
    (meta.renamedHeaders && Object.keys(meta.renamedHeaders).length)
  )
    throw Error("Проверьте разделители и заголовки столбцов.");
  const required =
    kind === "client" ? ["компания"] : ["сделка", "клиент", "сумма"];
  if (!required.every((k) => meta.fields.includes(k)))
    throw Error("Нужны столбцы «" + required.join("», «") + "».");
  if (!data.length) throw Error("В таблице нет записей.");
  const clients = [],
    deals = [],
    users = [...db.users];
  const known = new Map(db.clients.map((c) => [c.name.toLowerCase(), c]));
  const keys = new Set(
    db.deals.map((d) =>
      JSON.stringify([d.name.toLowerCase(), d.client, d.amount, d.due]),
    ),
  );
  let skipped = 0;
  data.forEach((v, i) => {
    const check = (test, why) => {
      if (!test) throw Error("Запись " + (i + 1) + " — " + why);
    };
    const name = kind === "client" ? v.компания : v.клиент;
    check(name && name.length <= 100, "проверьте имя клиента");
    check((v.заметки || "").length <= 5000, "заметка длиннее 5000 символов");
    let c = known.get(name.toLowerCase());
    if (!c) {
      c = { name, id: uid() };
      if (kind === "client")
        Object.assign(c, {
          person: v.контакт,
          phone: v.телефон,
          email: v.почта,
          note: v.заметки,
        });
      clients.push(c);
      known.set(name.toLowerCase(), c);
    } else if (kind === "client") skipped++;
    if (kind === "client") return;
    const amount = Number(v.сумма.replace(/[\s₽]/g, "").replace(",", "."));
    check(v.сделка && v.сделка.length <= 100, "проверьте название сделки");
    check(
      v.сумма &&
        Number.isFinite(amount) &&
        amount >= 0 &&
        amount <= 999999999999,
      "проверьте сумму",
    );
    const stage = v.этап
      ? stages.findIndex((s) => s.toLowerCase() === v.этап.toLowerCase())
      : 0;
    check(stage !== -1, "неизвестный этап «" + v.этап + "»");
    const due = (v.срок || date(7)).replace(
      /^(\d\d)\.(\d\d)\.(\d{4})$/,
      "$3-$2-$1",
    );
    check(date(0, asDate(due)) === due, "укажите срок в формате ДД.ММ.ГГГГ");
    const key = JSON.stringify([v.сделка.toLowerCase(), c.id, amount, due]);
    if (keys.has(key)) {
      skipped++;
      return;
    }
    keys.add(key);
    let user = v.ответственный
      ? users.findIndex((u) => u.name === v.ответственный)
      : 0;
    if (user < 0) {
      check(v.ответственный.length <= 40, "слишком длинное имя менеджера");
      user = users.push({ name: v.ответственный }) - 1;
    }
    deals.push({
      id: uid(),
      name: v.сделка,
      client: c.id,
      amount,
      stage,
      due,
      user,
      created: date(),
      note: v.заметки,
      tag: tags.includes(v.категория) ? v.категория : "",
    });
  });
  return { clients, deals, users, skipped };
}
