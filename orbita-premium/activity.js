import { date, uid, stages as defaultStages } from "./data.js";

export function overdue(t, now = new Date()) {
  return !t.done && new Date(t.due + "T" + (t.time || "23:59")) < now;
}
export function activityIndex(pending, now = new Date()) {
  const index = new Map(),
    today = date(0, now);
  for (const t of pending) {
    if (!t.deal || t.done) continue;
    if (!index.has(t.deal)) index.set(t.deal, { first: t });
    const info = index.get(t.deal);
    if (overdue(t, now)) info.late = true;
    if (t.due === today) info.today = true;
  }
  return index;
}

// Stage changes, generated tasks and their history are persisted in the same revision.
export function updateActivity(db, changes, now = new Date()) {
  const stages = db.stages || defaultStages,
    at = now.getTime();
  const items = new Map();
  const add = (id, text, kind = "Событие") => {
    if (!id) return;
    const lines = items.get(id) || [];
    lines.unshift({ kind, text, at });
    items.set(id, lines);
  };
  let generated = 0;
  const patch = { ...changes };
  const tasks = changes.tasks || db.tasks;
  const additions = [];
  if (changes.deals) {
    const before = new Map(db.deals.map((d) => [d.id, d]));
    const assigned = new Set(
      tasks
        .filter((t) => !t.done && t.rule != null)
        .map((t) => t.deal + ":" + t.rule),
    );
    for (const d of changes.deals) {
      const was = before.get(d.id);
      if (was === d) continue;
      if (!was) add(d.id, "Сделка создана · " + stages[d.stage]);
      else if (was.stage !== d.stage)
        add(
          d.id,
          "Переход с этапа «" +
            stages[was.stage] +
            "» на «" +
            stages[d.stage] +
            "»",
        );
      else if (was.history === d.history) add(d.id, "Карточка обновлена");
      const rule = db.rules?.[d.stage];
      if (
        !rule?.enabled ||
        was?.stage === d.stage ||
        assigned.has(d.id + ":" + d.stage)
      )
        continue;
      additions.push({
        id: uid(),
        deal: d.id,
        user: d.user,
        name: rule.name,
        due: date(rule.delay, now),
        time: rule.time,
        rule: d.stage,
      });
      generated++;
    }
  }
  if (generated) patch.tasks = [...additions, ...tasks];
  if (patch.tasks) {
    const old = new Map(db.tasks.map((t) => [t.id, t]));
    for (const t of patch.tasks) {
      const prev = old.get(t.id);
      old.delete(t.id);
      if (t === prev) continue;
      if (prev?.deal && prev.deal !== t.deal)
        add(prev.deal, "Задача отвязана · " + prev.name);
      const label = !prev
        ? t.rule != null
          ? "Автозадача"
          : "Новая задача"
        : prev.deal !== t.deal
          ? "Задача привязана"
          : !!t.done !== !!prev.done
            ? t.done
              ? "Задача выполнена"
              : "Задача возобновлена"
            : "Задача обновлена";
      add(t.deal, label + " · " + t.name);
    }
    for (const t of old.values()) add(t.deal, "Задача удалена · " + t.name);
  }
  if (items.size)
    patch.deals = (patch.deals || db.deals).map((d) =>
      items.has(d.id)
        ? {
            ...d,
            history: [...items.get(d.id), ...(d.history || [])].slice(0, 60),
          }
        : d,
    );
  return { patch, generated };
}
