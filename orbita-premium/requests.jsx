import React, { useEffect, useState, useRef } from "react";
import {
  QrCode,
  Copy,
  RefreshCw,
  Inbox,
  Check,
  Plus,
  Archive,
  ExternalLink,
  AtSign,
  Mail,
  Phone,
  RotateCcw,
  FileText,
  Clock3,
} from "lucide-react";
import { formOrigin as original, topics } from "./intake.js";
const code=document.querySelector('meta[name="form-code"]')?.content;
export const formOrigin=code?window.location.origin+"/apply?form="+encodeURIComponent(code):original;
import { uid, date } from "./data.js";
import {demo,demoInbox} from "./demo.js";
async function request(data) {
  if(demo)return demoInbox(data);
  const res = await fetch("/api/intake", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const answer = await res.json();
  if (!res.ok) throw Error(answer.error || "Не удалось загрузить заявки.");
  return answer;
}
export function useRequests(page) {
  const [rows, set] = useState([]),
    [error, E] = useState(""),
    [loaded, L] = useState(false),
    [busy, B] = useState(false),
    [more, M] = useState(false),
    [counts, C] = useState({ new: 0, accepted: 0, archived: 0 }),
    [tab, select] = useState("new");
  const seq = useRef(0),
    pages = useRef(1),
    active = useRef("new");
  async function load(append = false) {
    const token = ++seq.current;
    const state = active.current;
    const last = rows.at(-1);
    B(true);
    try {
      const next = await request({
        action: "list",
        state,
        before:
          append && last ? { created: last.created, id: last.id } : undefined,
      });
      if (seq.current !== token) return;
      set((old) => (append ? [...old, ...next.items] : next.items));
      pages.current = append ? pages.current + 1 : 1;
      E("");
      M(next.more);
      C(next.counts);
    } catch (e) {
      if (token === seq.current) E(e.message);
    } finally {
      if (token === seq.current) {
        L(true);
        B(false);
      }
    }
  }
  function choose(state) {
    if (active.current !== state) {
      active.current = state;
      select(state);
      set([]);
      M(false);
      L(false);
    }
    return load();
  }
  useEffect(() => {
    load();
    if(demo)return;
    const handle = setInterval(
      () => {
        if (!document.hidden && pages.current === 1) load();
      },
      page === 7 ? 60000 : 300000,
    );
    return () => clearInterval(handle);
  }, [page === 7]);
  async function status(row, state) {
    try {
      await request({ action: "status", id: row.id, state });
      await choose(state === "accepted" ? state : active.current);
    } catch {
      E("Не удалось изменить статус заявки. Обновите список.");
    }
  }
  return {
    rows,
    load,
    status,
    error,
    loaded,
    busy,
    more,
    total: counts.new,
    tab,
    counts,
    choose,
  };
}
function RequestForm({ inbox, msg, clear }) {
  const [saving, S] = useState(false),
    [error, E] = useState("");
  const id = useRef(null);
  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    const form = e.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    S(true);
    E("");
    try {
      id.current ??= crypto.randomUUID();
      const saved = await request({
        ...fields,
        action: "create",
        id: id.current,
      });
      id.current = null;
      form.reset();
      clear();
      msg("Заявка № " + saved.ref + " добавлена");
      await inbox.choose("new");
      if (window.matchMedia?.("(max-width: 960px)").matches)
        document
          .querySelector(".request-queue")
          ?.scrollIntoView?.({ block: "start" });
    } catch (e) {
      E(e.message);
    } finally {
      S(false);
    }
  }
  return (
    <form className="request-form" onSubmit={submit} autoComplete="off">
      <h2>
        <span>
          <Plus size={19} />
        </span>
        Новая заявка
      </h2>
      <label>
        Имя клиента
        <input
          disabled={saving}
          name="name"
          required
          maxLength={90}
          placeholder="Например, Анна Смирнова"
        />
      </label>
      <label>
        Контакт
        <input
          disabled={saving}
          name="contact"
          required
          maxLength={160}
          placeholder="Телефон, почта или @telegram"
        />
      </label>
      <label>
        Тема
        <select disabled={saving} name="topic" required>
          {topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label>
        Комментарий
        <textarea
          disabled={saving}
          name="message"
          rows={4}
          maxLength={2000}
          placeholder="Что нужно клиенту? Уточните сроки и бюджет, если они известны."
        />
      </label>
      {error && <div role="alert">{error}</div>}
      <label style={{display:"flex",gap:10,alignItems:"start"}}><input type="checkbox" style={{width:18,height:18,flexShrink:0}} required name="basis" value="confirmed"/>У меня есть законное основание для внесения данных клиента</label>
      <button type="submit" className="primary" disabled={saving}>
        <Plus size={18} />
        {saving ? "Сохраняем…" : "Добавить заявку"}
      </button>
    </form>
  );
}
const normalize = (s) =>
  s
    ?.trim()
    .toLowerCase()
    .replace(/[ ()-]/g, "");
export function Requests({ inbox, db, change, open, msg }) {
  const { tab, choose } = inbox,
    [confirm, ask] = useState(""),
    [manual, show] = useState(false),
    [busy, B] = useState(false);
  const { clients, deals } = db;
  const existing = (row) => deals.find((d) => d.requestId === row.id);
  const visible = inbox.rows.filter(
    (r) => (existing(r) ? "accepted" : r.state) === tab,
  );
  async function accept(r) {
    if (existing(r) || busy) return;
    B(true);
    try {
      const mail = r.contact.includes("@") && !r.contact.startsWith("@");
      const phone = !r.contact.includes("@");
      const found = clients.find((c) =>
        [c.email, c.phone, c.telegram].some(
          (v) => v && normalize(v) === normalize(r.contact),
        ),
      );
      const taken = clients.some(
        (c) => c.name.toLowerCase() === r.name.toLowerCase(),
      );
      const c = found || {
        id: uid(),
        name: taken ? r.name + " · " + r.id.slice(0, 6) : r.name,
        person: r.name,
        email: mail ? r.contact : "",
        phone: phone ? r.contact : "",
        telegram: r.contact.startsWith("@") ? r.contact : "",
        note: "Заявка № " + r.id.slice(0, 8).toUpperCase() + " · " + r.contact,
      };
      const deal = {
        id: uid(),
        requestId: r.id,
        name: r.topic,
        client: c.id,
        amount: 0,
        tag: "",
        created: date(),
        stage: 0,
        due: date(1),
        user: 0,
        note: r.name + " · " + r.contact + "\n" + r.message,
      };
      if (
        await change(
          {
            deals: [deal, ...deals],
            ...(!found ? { clients: [c, ...clients] } : {}),
          },
          "Создана сделка · " + r.topic,
          true,
          r.id,
        )
      ) {
        await inbox.choose("accepted");
        ask("");
      }
    } finally {
      B(false);
    }
  }
  async function share() {
    try {
      await navigator.clipboard.writeText(formOrigin);
      msg("Ссылка на форму скопирована");
    } catch {
      show(true);
    }
  }
  return (
    <div className="requests">
      <div className="intake-head">
        <div className="intake-mark">
          <FileText size={28} />
        </div>
        <div className="grow">
          <h1>Заявки</h1>
          <p>
            {demo?"Откройте пример заявки и создайте из неё сделку. В деморежиме используйте вымышленные контакты.":"По ссылке и QR-коду клиенты могут оставить заявку без входа."}
          </p>
        </div>
        {!demo && <div className="intake-actions">
          <a className="outline" href={formOrigin} target="_blank" rel="noreferrer">
            Вид для клиента <ExternalLink size={16} />
          </a>
          <button
            className="outline code-btn"
            aria-label="QR-код формы"
            title="QR-код формы"
            onClick={() => open({ type: "qr" })}
          >
            <QrCode size={18} />
          </button>
          <button onClick={share} className="primary">
            <Copy size={17} />
            Копировать ссылку
          </button>
        </div>}
      </div>
      {manual && (
        <input
          aria-label="Ссылка на форму"
          value={formOrigin}
          readOnly
          onFocus={(e) => e.target.select()}
        />
      )}
      <div className="requests-layout">
        <RequestForm inbox={inbox} msg={msg} clear={() => ask("")} />
        <section className="request-queue" aria-label="Список заявок">
          <div className="radar-tabs">
            {[
              ["new", "Новые"],
              ["accepted", "В работе"],
              ["archived", "Архив"],
            ].map(([key, title]) => (
              <button
                key={key}
                aria-pressed={tab === key}
                onClick={() => {
                  choose(key);
                  ask("");
                }}
              >
                {title}
                <b>{inbox.counts[key]}</b>
              </button>
            ))}
            <div className="spacer" />
            <button
              className="refresh"
              title="Обновить заявки"
              disabled={inbox.busy}
              onClick={() => inbox.load()}
            >
              <RefreshCw className={inbox.busy ? "spin" : ""} size={16} />
              <span>Обновить</span>
            </button>
          </div>
          {inbox.error && <p role="alert">{inbox.error}</p>}
          <div className="radar-list">
            {visible.map((r) => {
              const target = r.contact.startsWith("@")
                ? "https://t.me/" + r.contact.slice(1)
                : r.contact.includes("@")
                  ? "mailto:" + r.contact
                  : "tel:" + r.contact;
              const d = existing(r);
              return (
                <article className="incoming" key={r.id}>
                  <div className="request-date">
                    <Clock3 size={15} />
                    {new Date(r.created).toLocaleString("ru")} · №{" "}
                    {r.id.slice(0, 8).toUpperCase()}{" "}
                    <span className="request-source">
                      {r.source === "privacy" ? "Персональные данные" : r.source === "form" ? "Форма клиента" : "Вручную"}
                    </span>
                  </div>
                  <h2>{r.topic}</h2>
                  <strong>{r.name}</strong>{" "}
                  <a
                    className="link"
                    href={demo?undefined:target}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {r.contact}
                  </a>
                  {r.message && <p>{r.message}</p>}
                  <div className="intake-actions">
                    {r.source === "privacy" ? (
                      <button className="outline" onClick={()=>inbox.status(r,tab==="archived"?"new":"archived")}>
                        {tab==="archived"?"Вернуть в новые":"В архив после обработки"}
                      </button>
                    ) : d ? (
                      <button
                        className="outline"
                        onClick={() => open({ type: "deal", item: d })}
                      >
                        Открыть сделку
                      </button>
                    ) : tab === "new" ? (
                      confirm === r.id ? (
                        <>
                          <button
                            className="primary"
                            disabled={busy}
                            onClick={() => accept(r)}
                          >
                            <Check size={17} />
                            Подтвердить создание
                          </button>
                          <button className="link" onClick={() => ask("")}>
                            Отмена
                          </button>
                        </>
                      ) : (
                        <>
                          <button className="primary" onClick={() => ask(r.id)}>
                            <Plus />
                            Создать сделку
                          </button>
                          <button
                            className="outline"
                            onClick={() => inbox.status(r, "archived")}
                          >
                            <Archive size={16} />В архив
                          </button>
                        </>
                      )
                    ) : (
                      <button
                        className="outline"
                        onClick={() => inbox.status(r, "new")}
                      >
                        <RotateCcw size={16} />
                        Вернуть в новые
                      </button>
                    )}
                  </div>
                  {confirm === r.id && (
                    <small>
                      Сделка появится на первом этапе. Если в базе нет клиента с
                      этим контактом, CRM создаст его.
                    </small>
                  )}
                </article>
              );
            })}
            {!visible.length && !inbox.error && (
              <div className="empty">
                <Inbox />
                {inbox.loaded
                  ? tab === "new"
                    ? "Новых заявок пока нет. Заполните форму «Новая заявка», чтобы добавить первую."
                    : "Здесь пока нет заявок."
                  : "Загрузка заявок…"}
              </div>
            )}
            {inbox.more && (
              <button
                className="outline loadmore"
                disabled={inbox.busy}
                onClick={() => inbox.load(true)}
              >
                Загрузить ещё
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
