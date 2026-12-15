import React, { useState } from "react";
import {
  Clock3,
  CalendarDays,
  CircleAlert,
  CircleDashed,
  ListPlus,
  Zap,
  Phone,
  Mail,
  MessageSquare,
  History,
  CalendarCheck,
  Check,
  Plus,
  ClipboardList,
  Users,
} from "lucide-react";
import { day, date } from "./data";
import { overdue } from "./activity.js";
import { Stage } from "./visual";

const modes = [
  ["late", "Просрочено", CircleAlert],
  ["today", "Сегодня", CalendarDays],
  ["empty", "Без задач", CircleDashed],
];
export function QuickFilters({ counts, active, choose }) {
  return (
    <div className="quick" aria-label="Задачи по открытым сделкам">
      {modes.map(([key, label, Icon]) => (
        <button
          key={key}
          className={"quick-" + key}
          aria-pressed={key === active}
          onClick={() => choose(key === active ? "" : key)}
          title={"Открытые сделки · " + label.toLowerCase()}
        >
          <Icon size={16} />
          {label}
          <b>{counts[key]}</b>
        </button>
      ))}
    </div>
  );
}

export function NextTask({ task, edit, deal, finish }) {
  if (!task && deal.stage >= 3)
    return (
      <div className={"outcome " + (deal.stage === 3 ? "won" : "")}>
        <Check size={15} />
        {deal.stage === 3 ? "Сделка закрыта" : "Отказ"}
      </div>
    );
  if (!task)
    return (
      <button
        className="add-step"
        onClick={(e) => {
          e.stopPropagation();
          edit("task", null, { deal: deal.id, user: deal.user });
        }}
      >
        <ListPlus size={16} />
        Добавить задачу
      </button>
    );
  const late = overdue(task);
  return (
    <div
      className={
        "next-task " + (late ? "expired" : task.due === date() ? "current" : "")
      }
      onClick={(e) => e.stopPropagation()}
    >
      <button
        className="finish-step"
        aria-label={"Завершить задачу «" + task.name + "»"}
        title="Завершить задачу"
        onClick={() => finish(task)}
      >
        <Check size={13} />
      </button>
      <button
        className="step-name"
        title={task.name + " · " + day(task.due) + " " + task.time}
        onClick={() => edit("task", task)}
      >
        <b>{task.name}</b>
        <small>
          {late ? "Просрочено · " : ""}
          {day(task.due)} {task.time}
        </small>
      </button>
    </div>
  );
}

export function Rules({ stages, rules = [], save, busy }) {
  const [active, set] = useState(
    stages.slice(0, 3).map((_, i) => !!rules[i]?.enabled),
  );
  const examples = [
    "Связаться с клиентом",
    "Подготовить предложение",
    "Уточнить решение клиента",
  ];
  return (
    <form
      className="rules"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        save(
          active.map((enabled, i) => ({
            enabled,
            name: f.get("title" + i).trim() || examples[i],
            delay: Number(f.get("delay" + i)),
            time: f.get("time" + i) || "10:00",
          })),
        );
      }}
    >
      <h2>Автозадачи</h2>
      <p>
        При создании или переходе сделки на выбранный этап CRM поставит задачу
        ответственному. Открытая автозадача этого этапа повторно не создаётся.
      </p>
      {active.map((on, i) => (
        <section key={i}>
          <label className="rule-title">
            <Stage n={i} />
            {stages[i]}
            <input
              type="checkbox"
              checked={on}
              onChange={() => set(active.map((v, k) => (k === i ? !v : v)))}
            />
          </label>
          <div className="rule-fields" hidden={!on}>
            <label>
              Название задачи
              <input
                name={"title" + i}
                defaultValue={rules[i]?.name || examples[i]}
                maxLength={100}
                required={on}
              />
            </label>
            <div className="two">
              <label>
                Срок
                <select name={"delay" + i} defaultValue={rules[i]?.delay ?? 1}>
                  {[0, 1, 2, 3, 7, 14].map((n) => (
                    <option key={n} value={n}>
                      {["Сегодня", "Завтра", "Через 2 дня", "Через 3 дня"][n] ||
                        "Через " + n + " дней"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Время
                <input
                  required={on}
                  type="time"
                  name={"time" + i}
                  defaultValue={rules[i]?.time || "10:00"}
                />
              </label>
            </div>
          </div>
        </section>
      ))}
      <small>
        Правила действуют и при импорте. Уже созданные задачи сохраняются при
        отключении правила.
      </small>
      <footer>
        <button disabled={busy} className="primary">
          <Zap size={17} />
          Сохранить правила
        </button>
      </footer>
    </form>
  );
}

const kinds = {
  Заметка: MessageSquare,
  Звонок: Phone,
  Встреча: Users,
  Письмо: Mail,
};
export function Timeline({
  deal,
  client,
  save,
  busy,
  taskrow,
  tasks,
  newTask,
}) {
  const [kind, pick] = useState("Заметка");
  const [text, write] = useState("");
  const entries = deal.history || [];
  return (
    <div className="timeline">
      <section className="person">
        <div>
          <strong>{client.name}</strong>
          {client.person && <small>{client.person}</small>}
        </div>
        {client.phone && (
          <a
            href={"tel:" + client.phone}
            title={client.phone}
            aria-label="Позвонить клиенту"
          >
            <Phone size={18} />
          </a>
        )}
        {client.email && (
          <a
            href={"mailto:" + client.email}
            title={client.email}
            aria-label="Написать клиенту"
          >
            <Mail size={18} />
          </a>
        )}
      </section>
      <div className="row">
        <h3>Следующие задачи</h3>
        <div className="spacer" />
        <button className="link" onClick={newTask}>
          <Plus size={16} />
          Задача
        </button>
      </div>
      {tasks.length ? tasks.map(taskrow) : <small>Открытых задач нет</small>}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            text.trim() &&
            (await save({ kind, text: text.trim(), at: Date.now() }))
          )
            write("");
        }}
      >
        <div className="kinds">
          {Object.entries(kinds).map(([v, Icon]) => (
            <button
              key={v}
              type="button"
              aria-pressed={v === kind}
              onClick={() => pick(v)}
            >
              <Icon size={15} />
              {v}
            </button>
          ))}
        </div>
        <textarea
          rows={3}
          placeholder={
            kind === "Заметка"
              ? "Что важно сохранить по сделке?"
              : "О чём договорились с клиентом?"
          }
          aria-label="Запись в истории"
          maxLength={1200}
          value={text}
          onChange={(e) => write(e.target.value)}
        />
        <button className="primary" disabled={busy || !text.trim()}>
          Добавить запись
        </button>
      </form>
      <h3>История сделки</h3>
      <ol>
        {entries.map(({ text, kind, at }, i) => {
          const Icon = kinds[kind] || History;
          return (
            <li key={at + "-" + i}>
              <i>
                <Icon size={16} />
              </i>
              <div>
                <small>
                  {kind} · {day(date(0, new Date(at)))} в{" "}
                  {new Date(at).toLocaleTimeString("ru", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </small>
                <p>{text}</p>
              </div>
            </li>
          );
        })}
        {!entries.some((e) => e.text.startsWith("Сделка создана ·")) && (
          <li>
            <i>
              <CalendarCheck size={16} />
            </i>
            <div>
              <small>{day(deal.created, false)}</small>
              <p>Сделка создана</p>
            </div>
          </li>
        )}
      </ol>
    </div>
  );
}
