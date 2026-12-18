import { SalesPulse, ForecastPanel, AttentionPanel, SavedViews } from "./sales-insights.jsx";
import { Requests, useRequests, formOrigin } from "./requests.jsx";
import QRCode from "qrcode";
function FormCode(){
  const [image,setImage]=state("");
  effect(()=>{QRCode.toDataURL(formOrigin,{width:640,margin:4}).then(setImage)},[]);
  return <div className="qr-card"><h2>QR-код формы</h2><p>Клиент может отправить заявку без входа.</p>
    {image && <><img width={264} height={264} src={image} alt="QR-код формы"/>
    <a className="primary" href={image} download="orbita-qr.png"><Download/>Скачать PNG</a></>}</div>;
}
import { activityIndex, overdue, updateActivity } from "./activity.js";
import { QuickFilters, NextTask, Rules, Timeline } from "./activity.jsx";
import { Social, useRadar } from "./social.jsx";
import { Radar, ExternalLink } from "lucide-react";
import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Users,
  SquareCheckBig,
  CalendarDays,
  ChartNoAxesCombined,
  Settings,
  CircleHelp,
  PanelLeft,
  Search,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Columns3,
  List,
  SlidersHorizontal,
  Ellipsis,
  Check,
  X,
  Upload,
  Download,
  Star,
  Trash2,
  Zap,
  History,
  Menu,
  CheckCheck,
  UserRound,
  Clock3,
  Archive,
  Bookmark,
  Inbox,
  ChevronRight as Next,
  Mail,
  Phone,
  Building2,
  SquarePen,
  ClipboardList,
  Copy,
} from "lucide-react";
import { parseFile } from "./import.js";
import {
  stages as defaults,
  tone,
  tags,
  uid,
  seed,
  day,
  date,
  asDate,
  sum,
  rub,
  display,
  totals,
} from "./data";
import {
  Orbit,
  Brand,
  Avatar,
  Stage,
  Stats,
  Metric,
  metrics,
} from "./visual";
const pages = [
  "Обзор",
  "Сделки",
  "Клиенты",
  "Задачи",
  "Календарь",
  "Аналитика",
  "Поиск клиентов",
  "Заявки",
];
const nav = [
  LayoutDashboard,
  BriefcaseBusiness,
  Users,
  SquareCheckBig,
  CalendarDays,
  ChartNoAxesCombined,
  Radar,
  ClipboardList,
];
const types = { deal: "Сделка", task: "Задача", client: "Клиент" };
const add = {
  deal: "Новая сделка",
  task: "Новая задача",
  client: "Новый клиент",
};
const base = {
  quick: "",
  user: "",
  stage: "",
  tag: "",
  min: "",
  q: "",
  sort: "",
  period: "",
};
const get = async () => {
  const r = await fetch("/api/data", { cache: "no-store" });
  if (!r.ok) throw Error();
  return r.json();
};
const staticPreview=!!document.querySelector('meta[name="static-preview"]');
const guest=!!document.querySelector('meta[name="guest"]');
function App() {
  const radar = useRadar();
  const route = () =>
    guest ? (staticPreview && window.location.hash==="#social"?6:staticPreview && window.location.hash==="#requests"?7:1) : window.location.pathname === "/requests" ? 7 : socialPage() ? 6 : 1;
  const socialPage = () =>
    window.location.pathname === "/social" ||
    window.location.hash === "#social";

  const [db, set] = state(null),
    [error, fail] = state(""),
    [page, P] = state(route()),
    [list, L] = state(false),
    [modal, M] = state(null),
    [toast, T] = state(""),
    [filter, F] = state(base),
    [side, S] = state(false),
    [mobile, Mobile] = state(false),
    [busy, B] = state(false),
    [drag, D] = state(null),
    [over, O] = state(null),
    [done, H] = state(false),
    [term, Q] = state(""),
    [cal, C] = state(date()),
    [month, Month] = state(date()),
    [log, G] = state(false),
    [historyMode, showHistory] = state(false),
    [, tick] = state(0);
  effect(() => {
    const timer = setInterval(() => tick((x) => x + 1), 30000);
    return () => clearInterval(timer);
  }, []);
  const inbox = useRequests(page);
  const rev = useRef(0),
    time = useRef(),
    lock = useRef(false),
    dialog = useRef(),
    board = useRef();
  const msg = (s) => {
    T(s);
    clearTimeout(time.current);
    time.current = setTimeout(() => T(""), 3200);
  };
  function open(m) {
    showHistory(!!m?.history);
    M(m);
    fail("");
    Mobile(false);
  }
  effect(() => {
    const navigate = () => {
      P(window.history.state?.page ?? route());
      open(null);
    };
    window.addEventListener("popstate", navigate);
    return () => window.removeEventListener("popstate", navigate);
  }, []);
  function go(n) {
    Mobile(false);
    if(guest) window.history.replaceState({page:n},"",staticPreview ? window.location.pathname+(n===6?"#social":n===7?"#requests":"") : window.location.href);
    else if (n !== page && (n >= 6 || page >= 6))
      window.history.pushState(
        { page: n },
        "",
        n === 6 ? "/social" : n === 7 ? "/requests" : "/",
      );
    else if (n !== 6)
      window.history.replaceState({ page: n }, "", window.location.href);
    P(n);
    open(null);
    Q("");
    window.scrollTo?.(0, 0);
  }
  function edit(type, item, fields = {}) {
    open({ type, item, fields });
  }
  const load = () =>
    get()
      .then(({ data, rev: r }) => {
        rev.current = r;
        if(!data && document.querySelector('meta[name="form-code"]')){
          set({...seed(),clients:[],deals:[],tasks:[],users:[{name:"Мой профиль",photo:12}],demo:false});
        }else set(data ? { ...data, trash: data.trash || [] } : seed());
        fail("");
      })
      .catch(() =>
        fail(
          "Не удалось загрузить данные. Проверьте соединение и повторите попытку.",
        ),
      );
  effect(() => {
    if(guest) set(seed());
    else load();
    const hot = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open({ type: "search" });
      }
      if (e.key === "Escape") Mobile(false);
    };
    window.addEventListener("keydown", hot);
    return () => window.removeEventListener("keydown", hot);
  }, []);
  effect(() => {
    if (modal) {
      dialog.current.showModal();
      dialog.current.scrollTop = 0;
      if (!modal.history) dialog.current.querySelector("[data-focus]")?.focus();
    }
  }, [modal]);
  async function change(changes, message, close = true, requestId = null) {
    if (lock.current) return false;
    lock.current = true;
    B(true);
    fail("");
    const { patch, generated } = updateActivity(db, changes);
    if (generated) message += " · Автозадач создано — " + generated;
    const next = {
      ...db,
      ...patch,
      events:
        changes.events ||
        [{ text: message, at: Date.now() }, ...db.events].slice(0, 100),
    };
    try {
      if(guest){
        set(next);
        if(close) open(null);
        msg(message);
        return true;
      }
      let r = await fetch(requestId ? "/api/intake" : "/api/data", {
        method: requestId ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestId
          ? { action: "accept", id: requestId, rev: rev.current, workspace: next }
          : { rev: rev.current, data: next }),
      });
      if (r.status === 409) {
        await load();
        throw Error(
          "Данные изменились в другой вкладке. Проверьте обновления и повторите действие.",
        );
      }
      if (r.status === 413)
        throw Error(
          "Недостаточно места. Экспортируйте записи и освободите место.",
        );
      if (!r.ok) throw Error();
      rev.current = (await r.json()).rev;
      set(next);
      if (close) open(null);
      msg(message);
      return true;
    } catch (e) {
      fail(
        e.message.startsWith("Данные") || e.message.startsWith("Недостаточно")
          ? e.message
          : "Изменения не сохранены. Проверьте соединение и повторите попытку.",
      );
      return false;
    } finally {
      B(false);
      lock.current = false;
    }
  }
  if (!db)
    return (
      <div className="loading">
        <Orbit />
        {error ? (
          <>
            <p>{error}</p>
            <button className="primary" onClick={load}>
              Повторить
            </button>
          </>
        ) : (
          <span>Орбита</span>
        )}
      </div>
    );
  const { clients, deals, tasks, users, stages = defaults } = db;
  const client = (id) => clients.find((c) => c.id === id),
    deal = (id) => deals.find((d) => d.id === id);
  const pending = tasks
    .filter((t) => !t.done)
    .sort((a, b) => (a.due + a.time).localeCompare(b.due + b.time));
  const urgent = pending.filter((t) => t.due <= date());
  const follow = activityIndex(pending);
  const matching = deals.filter(
    (d) =>
      (filter.user === "" || d.user == filter.user) &&
      (filter.stage === "" ? d.stage !== 4 : d.stage == filter.stage) &&
      (!filter.tag || d.tag === filter.tag) &&
      (!filter.min || d.amount >= +filter.min) &&
      (!filter.period || d.created >= date(1 - filter.period)) &&
      match(filter.q, d.name, client(d.client)?.name, d.lossReason),
  );
  const fits = (d, mode) =>
    d.stage < 3 &&
    (mode === "empty" ? !follow.has(d.id) : !!follow.get(d.id)?.[mode]);
  const counts = Object.fromEntries(
    ["late", "today", "empty"].map((k) => [
      k,
      matching.filter((d) => fits(d, k)).length,
    ]),
  );
  const filtered = filter.quick
    ? matching.filter((d) => fits(d, filter.quick))
    : matching;
  const detailed = Object.keys(filter).filter(
    (k) => k !== "quick" && filter[k],
  ).length;
  if (filter.sort)
    filtered.sort((a, b) =>
      filter.sort === "date"
        ? a.due.localeCompare(b.due)
        : filter.sort === "high"
          ? b.amount - a.amount
          : a.amount - b.amount,
    );
  const active = Object.values(filter).filter(Boolean).length;
  const current =
    page === 2 ? "client" : page === 3 || page === 4 ? "task" : "deal";
  function match(q, ...vals) {
    return vals.join(" ").toLowerCase().includes(q.trim().toLowerCase());
  }
  function nextTask(d) {
    return (
      <NextTask
        task={follow.get(d.id)?.first}
        deal={d}
        edit={edit}
        finish={toggle}
      />
    );
  }
  function move(d, stage) {
    D(null);
    O(null);
    if (d && stage === 4) {
      edit("deal", { ...d, stage: 4 });
      return;
    }
    if (d && d.stage !== stage)
      change(
        {
          deals: deals.map((x) =>
            x.id === d.id ? { ...d, stage, demo: false } : x,
          ),
        },
        d.name + " · " + stages[stage],
      );
  }
  function toggle(t) {
    change(
      {
        tasks: tasks.map((x) => (x.id === t.id ? { ...t, done: !t.done } : x)),
      },
      t.done ? "Задача возобновлена" : "Задача выполнена",
      false,
    );
  }
  function favorite(c) {
    change(
      {
        clients: clients.map((x) =>
          x.id === c.id ? { ...x, fav: !x.fav } : x,
        ),
      },
      c.fav ? "Убрано из избранного" : "Добавлено в избранное",
      false,
    );
  }
  function save(e) {
    e.preventDefault();
    let { item, type } = modal,
      fields = Object.fromEntries(new FormData(e.target));
    for (const k in fields) fields[k] = fields[k].trim();
    if (!fields.name) return fail("Заполните название.");
    if (type === "settings") {
      const list = users.map((u, i) => ({
        ...u,
        name: fields["u" + i] || u.name,
      }));
      if (fields.extra) list.push({ name: fields.extra });
      const steps = stages.map((s, i) => fields["stage" + i] || s);
      if (new Set(steps.map((s) => s.toLowerCase())).size !== 5)
        return fail("Названия этапов должны отличаться.");
      return change(
        { users: list, pipeline: fields.name, stages: steps },
        "Настройки сохранены",
      );
    }
    const key = type + "s",
      patch = {};
    const fresh = item && db[key].find((x) => x.id === item.id);
    if (item && !fresh) return fail("Запись удалена в другой вкладке.");
    let obj = { id: uid(), ...fresh, ...fields, demo: false };
    if (type === "client" && modal.fields?.socialId) {
      if (
        clients.some(
          (c) =>
            c.socialId === modal.fields.socialId ||
            (modal.fields.socialUrl && c.socialUrl === modal.fields.socialUrl),
        )
      )
        return fail("Этот источник уже добавлен в CRM.");
      obj.socialId = modal.fields.socialId;
      obj.socialUrl = modal.fields.socialUrl;
    }
    if (type !== "client") obj.user = +obj.user;
    if (type === "deal") {
      obj.amount = +obj.amount;
      obj.stage = +obj.stage;
      if (obj.stage === 4 && !fields.lossReason)
        return fail("Выберите причину отказа.");
      if (obj.stage === 4) obj.lossReason = fields.lossReason;
      else delete obj.lossReason;
      obj.created = obj.created || date();
      let c = clients.find(
        (c) => c.name.toLowerCase() === fields.company.toLowerCase(),
      );
      if (!fields.company) return fail("Укажите клиента.");
      if (!c) {
        c = { id: uid(), name: fields.company };
        patch.clients = [c, ...clients];
      }
      obj.client = c.id;
      delete obj.company;
    }
    if (
      type === "client" &&
      clients.some(
        (c) =>
          c.id !== obj.id && c.name.toLowerCase() === obj.name.toLowerCase(),
      )
    )
      return fail("Такой клиент уже есть.");
    patch[key] = item
      ? db[key].map((x) => (x.id === item.id ? obj : x))
      : [obj, ...db[key]];
    change(patch, (item ? "Сохранено" : "Добавлено") + " · " + obj.name).then(
      (ok) => {
        if (ok && !item) {
          if (type === "deal") {
            F({ ...base, stage: obj.stage === 4 ? "4" : "" });
            go(1);
            board.current?.scrollTo?.(0, 0);
          }
          if (type === "task") {
            H(false);
            C(obj.due);
            Month(obj.due);
          }
          Q("");
        }
      },
    );
  }
  function remove() {
    const { kind, item } = modal;
    if (kind === "examples") {
      const remaining = deals.filter(
        (d) => !d.demo || tasks.some((t) => !t.demo && t.deal === d.id),
      );
      return change(
        {
          clients: clients.filter(
            (c) => !c.demo || remaining.some((d) => d.client === c.id),
          ),
          tasks: tasks.filter((t) => !t.demo),
          deals: remaining,
          events: [],
          demo: false,
        },
        "Примеры удалены",
      );
    }
    if (kind === "client" && deals.some((d) => d.client === item.id))
      return fail("Сначала перенесите сделки этого клиента или удалите их.");
    const key = kind + "s",
      patch = {
        [key]: db[key].filter((x) => x.id !== item.id),
        trash: [...(db.trash || []), { id: uid(), kind, item, deletedAt: Date.now() }].slice(-200),
      };
    change(patch, "Удалено · " + item.name);
  }
  function exportFile(kind) {
    const rows =
      kind === "client"
        ? [
            ["Компания", "Контакт", "Телефон", "Почта", "Заметки"],
            ...clients.map((c) => [c.name, c.person, c.phone, c.email, c.note]),
          ]
        : [
            [
              "Сделка",
              "Клиент",
              "Сумма",
              "Этап",
              "Ответственный",
              "Срок",
              "Категория",
              "Заметки",
            ],
            ...filtered.map((d) => [
              d.name,
              client(d.client)?.name,
              d.amount,
              stages[d.stage],
              users[d.user].name,
              d.due,
              d.tag,
              d.note,
            ]),
          ];
    const csv = rows
      .map((row) =>
        row
          .map(
            (val) =>
              '"' +
              String(val ?? "")
                .replace(/^[\s]*[=@+\-]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(";"),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download =
      (kind === "client" ? "Клиенты" : "Сделки") + " " + date() + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    open(null);
  }
  const ava = (i, size) => <Avatar user={users[i]} size={size} />;
  function card(d) {
    const c = client(d.client);
    return (
      <article
        key={d.id}
        className={"card " + (drag === d ? "moving" : "")}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", d.id);
          e.dataTransfer.effectAllowed = "move";
          D(d);
        }}
        onDragEnd={() => {
          O(null);
          D(null);
        }}
      >
        <button
          className="cover"
          aria-label={"Открыть " + d.name}
          onClick={() => edit("deal", d)}
        />
        <div className="cardtop">
          <Brand name={c.name} />
          <div className="grow">
            <h3 title={d.name}>{d.name}</h3>
            <span>{c.name}</span>
          </div>
          <button
            className="icon dots"
            title="Действия со сделкой"
            onClick={() => open({ type: "actions", item: d })}
          >
            <Ellipsis />
          </button>
        </div>
        <div className="price">
          <strong title={"Срок сделки · " + day(d.due, false)}>
            {rub(d.amount)}
          </strong>
          {d.tag && (
            <span className={"tag t" + tags.indexOf(d.tag)}>{d.tag}</span>
          )}
        </div>
        <div className="cardbottom">
          {ava(d.user, 25)}
          {d.stage < 3 || follow.has(d.id) ? (
            nextTask(d)
          ) : (
            <span className={d.stage === 3 ? "green" : "muted"}>
              {d.stage === 3 && <CheckCheck size={16} />}
              {day(d.due)}
            </span>
          )}
          <button
            className="icon history-link"
            aria-label={"История сделки «" + d.name + "»"}
            title="История и контакты"
            onClick={() => open({ type: "deal", item: d, history: true })}
          >
            <History size={17} />
          </button>
        </div>
      </article>
    );
  }
  function table(ds) {
    return ds.length ? (
      <div className="tablebox">
        <table>
          <thead>
            <tr>
              {[
                "Сделка",
                "Клиент",
                "Сумма",
                "Этап",
                "Ответственный",
                "Ближайшая задача",
                "Срок сделки",
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ds.map((d) => (
              <tr key={d.id} onClick={() => edit("deal", d)}>
                <td>
                  <button>{d.name}</button>
                </td>
                <td>
                  <span className="inline">
                    <Brand small name={client(d.client)?.name} />
                    {client(d.client)?.name}
                  </span>
                </td>
                <td>{rub(d.amount)}</td>
                <td>
                  <span className="inline">
                    <Stage n={d.stage} />
                    {stages[d.stage]}
                  </span>
                </td>
                <td>
                  <span className="inline">
                    {ava(d.user, 23)}
                    {users[d.user].name}
                  </span>
                </td>
                <td className="next-cell">{nextTask(d)}</td>
                <td>{day(d.due)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      empty("Сделок нет")
    );
  }
  function empty(s) {
    return (
      <div className="empty">
        <Inbox />
        {s}
      </div>
    );
  }
  function taskrow(t) {
    return (
      <div className={"line task " + (t.done ? "complete" : "")} key={t.id}>
        <button
          className="box"
          title={t.done ? "Возобновить" : "Завершить"}
          onClick={() => toggle(t)}
        >
          {t.done && <Check size={15} />}
        </button>
        <button className="grow" onClick={() => edit("task", t)}>
          <div className="grow">
            <h3>{t.name}</h3>
            <small>{deal(t.deal)?.name || users[t.user].name}</small>
          </div>
          <span className={overdue(t) ? "late" : "muted"}>
            {day(t.due)} {t.time}
          </span>
          {ava(t.user, 25)}
        </button>
      </div>
    );
  }
  function tasklist(ts) {
    return ts.length ? ts.map(taskrow) : empty("Нет задач");
  }
  function clientrow(c) {
    return (
      <div className="line" key={c.id}>
        <button className="grow" onClick={() => edit("client", c)}>
          <Brand name={c.name} />
          <div className="grow">
            <h3>{c.name}</h3>
            <small>{c.person || c.email || "Нет контактного лица"}</small>
          </div>
          <span className="contact">{c.email}</span>
          <span className="contact">{c.phone}</span>
          <strong>{rub(sum(deals.filter((d) => d.client === c.id)))}</strong>
        </button>
        <button
          className={"icon " + (c.fav ? "gold" : "")}
          title="Избранное"
          onClick={() => favorite(c)}
        >
          <Star fill={c.fav ? "currentColor" : "none"} />
        </button>
      </div>
    );
  }
  function dealrow(d) {
    return (
      <button key={d.id} className="line" onClick={() => edit("deal", d)}>
        <Brand name={client(d.client)?.name} />
        <div className="grow">
          <h3>{d.name}</h3>
          <small>
            {client(d.client)?.name} · {stages[d.stage]}
          </small>
        </div>
        {rub(d.amount)}
      </button>
    );
  }
  function pulse() {
    return <SalesPulse deals={deals} tasks={tasks} weights={db.forecastWeights} today={date()}
      onForecast={()=>open({type:"forecast"})} onAttention={()=>open({type:"attention"})}/>;
  }
  function pipeline() {
    return (
      <>
        {pulse()}
        <Stats ds={filtered} demo={db.demo && !active} open={open} />
        <div className="toolbar">
          <div className="switch">
            <button className={!list ? "sel" : ""} onClick={() => L(false)}>
              <Columns3 />
              Доска
            </button>
            <button className={list ? "sel" : ""} onClick={() => L(true)}>
              <List />
              Список
            </button>
          </div>
          <div className="spacer" />
          {!(filter.stage !== "" && Number(filter.stage) >= 3) && (
            <QuickFilters
              counts={counts}
              active={filter.quick}
              choose={(quick) => F({ ...filter, quick })}
            />
          )}
          <div className="spacer" />
          {detailed > 0 && (
            <button className="link reset" onClick={() => F(base)}>
              Сбросить
            </button>
          )}
          <button
            className="outline period"
            onClick={() => open({ type: "period" })}
          >
            <CalendarDays />
            {filter.period ? "За " + filter.period + " дней" : "Всё время"}
            <ChevronDown size={15} />
          </button>
          <button
            aria-label="Фильтры"
            className={"outline " + (detailed ? "blue" : "")}
            onClick={() => open({ type: "filters" })}
          >
            <SlidersHorizontal />
            <span className="optional">Фильтры</span>
            {detailed || ""}
          </button>
          <button className="outline saved-trigger" title="Сохранённые представления"
            onClick={()=>open({type:"views"})}><Bookmark/><span className="optional">Виды</span></button>
          <button
            className="outline more"
            title="Другие действия"
            onClick={() => open({ type: "more" })}
          >
            <Ellipsis />
          </button>
        </div>
        {filter.quick && filtered.length === 0 ? (
          <div className="nothing">
            {empty("Нет открытых сделок по этому фильтру")}
            <button className="link" onClick={() => F(base)}>
              Показать все сделки
            </button>
          </div>
        ) : list ? (
          table(filtered)
        ) : (
          <section
            className={"board " + (filter.stage !== "" ? "single" : "")}
            ref={board}
          >
            {stages.map((s, i) => {
              if (filter.stage === "" ? i === 4 : filter.stage != i)
                return null;
              const ds = filtered.filter((d) => d.stage === i);
              return (
                <div
                  key={s}
                  className={"lane " + (over === i ? "over" : "")}
                  onDragOver={(e) => {
                    if (drag) {
                      e.preventDefault();
                      O(i);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    move(drag, i);
                  }}
                >
                  <div
                    className="lanehead"
                    style={{
                      "--tone-bg": tone[i] + "20",
                      "--tone-ink": [
                        "#3e6770",
                        "#89642e",
                        "#336b5d",
                        "#23684d",
                        "#973f48",
                      ][i],
                    }}
                  >
                    <div>
                      <Stage n={i} />
                      <b>{s}</b>
                      <span className="counter">{ds.length}</span>
                      <button
                        className="icon"
                        title={"Добавить · " + s}
                        onClick={() => edit("deal", null, { stage: i })}
                      >
                        <Plus />
                      </button>
                    </div>
                    <span>{rub(sum(ds))}</span>
                  </div>
                  {ds.map(card)}
                  <button
                    className="addcard"
                    onClick={() => edit("deal", null, { stage: i })}
                  >
                    <Plus size={17} />
                    Добавить сделку
                  </button>
                </div>
              );
            })}
          </section>
        )}
      </>
    );
  }
  function calendar() {
    const d = asDate(month);
    d.setDate(1);
    const start = (d.getDay() + 6) % 7;
    const shift = (i) => {
      const target = date(0, new Date(d.getFullYear(), d.getMonth() + i, 1));
      Month(target);
      C(target);
    };
    return (
      <div className="calGrid">
        <div className="panel">
          <div className="row">
            <h2 className="capital">
              {d.toLocaleString("ru", { month: "long", year: "numeric" })}
            </h2>
            <div className="spacer" />
            <button className="icon" onClick={() => shift(-1)}>
              <ChevronLeft />
            </button>
            <button
              className="link"
              onClick={() => {
                Month(date());
                C(date());
              }}
            >
              Сегодня
            </button>
            <button className="icon" onClick={() => shift(1)}>
              <ChevronRight />
            </button>
          </div>
          <div className="calendar">
            {"Пн Вт Ср Чт Пт Сб Вс".split(" ").map((x) => (
              <span key={x}>{x}</span>
            ))}
            {Array.from({ length: 42 }, (_, i) => {
              const s = date(i - start, d),
                n = pending.filter((t) => t.due === s).length;
              return (
                <button
                  key={s}
                  className={
                    (s === cal ? "chosen " : s === date() ? "now " : "") +
                    (s.slice(5, 7) !== month.slice(5, 7) ? "outside" : "")
                  }
                  onClick={() => C(s)}
                >
                  {+s.slice(-2)}
                  {n > 0 && <em>{n}</em>}
                </button>
              );
            })}
          </div>
        </div>
        <div className="panel">
          <h2>{day(cal, false)}</h2>
          {tasklist(tasks.filter((t) => t.due === cal))}
          <button
            className="link"
            onClick={() => edit("task", null, { due: cal })}
          >
            <Plus />
            Задача на этот день
          </button>
        </div>
      </div>
    );
  }
  function reports() {
    return (
      <>
        <Stats ds={deals} demo={db.demo} open={open} />
        <div className="reports">
          {["Сделки по этапам", "Продажи по менеджерам"].map((s, i) => (
            <div className="panel" key={i}>
              <h2>{s}</h2>
              {(i ? users.map((u) => u.name) : stages).map((name, k) => {
                const ds = deals.filter((d) =>
                  i ? d.user === k && d.stage === 3 : d.stage === k,
                );
                return (
                  <button
                    key={k}
                    className="bar"
                    onClick={() => {
                      F({
                        ...base,
                        stage: i ? "3" : String(k),
                        user: i ? String(k) : "",
                      });
                      go(1);
                    }}
                  >
                    <span>
                      {i ? ava(k, 23) : <Stage n={k} />}
                      {name} · {ds.length}
                      <b>{rub(sum(ds))}</b>
                    </span>
                    <i>
                      <em
                        style={{
                          background: i ? "#398374" : tone[k],
                          width:
                            (100 * sum(ds)) /
                              Math.max(
                                sum(
                                  i
                                    ? deals.filter((d) => d.stage === 3)
                                    : deals,
                                ),
                                1,
                              ) +
                            "%",
                        }}
                      />
                    </i>
                  </button>
                );
              })}
            </div>
          ))}
          <div className="panel">
            <h2>Причины отказа</h2>
            {Object.entries(deals.filter((d) => d.stage === 4 && d.lossReason).reduce((out, d) => {
              out[d.lossReason] = (out[d.lossReason] || 0) + 1;
              return out;
            }, {})).map(([reason, count]) => <button className="bar" key={reason} onClick={() => {
              F({ ...base, stage: "4", q: reason });
              go(1);
            }}><span>{reason} · {count}</span></button>)}
            {!deals.some((d) => d.stage === 4 && d.lossReason) && <p>Причины появятся после фиксации отказов.</p>}
          </div>
        </div>
      </>
    );
  }
  function content() {
    if (page === 7) return <Requests {...{ inbox, db, change, open, msg }} />;
    if (page === 6) return <Social {...{ radar, clients, open, msg }} />;
    if (page === 1) return pipeline();
    if (page === 4) return calendar();
    if (page === 5) return reports();
    if (page === 0)
      return (
        <>
          {pulse()}
          <Stats ds={deals} demo={db.demo} open={open} />
          <div className="reports">
            <div className="panel">
              <h2>Мой день</h2>
              <p>{urgent.length} задач просрочено или на сегодня · {counts.empty} сделок без следующего шага</p>
              {tasklist(urgent.slice(0, 5))}
              {deals.filter((d) => fits(d, "empty")).slice(0, 4).map(dealrow)}
              <button className="link" onClick={() => go(3)}>Все задачи и сделки</button>
            </div>
            <div className="panel">
              <h2>Последние сделки</h2>
              {deals.slice(0, 5).map(dealrow)}
              <button className="link" onClick={() => go(1)}>
                Все сделки
              </button>
            </div>
          </div>
        </>
      );
    const cs = clients.filter((c) =>
      match(term, c.name, c.person, c.email, c.phone),
    );
    return (
      <div className="panel">
        <div className="row wrap">
          {page === 3 ? (
            <div className="switch">
              {["В работе", "Завершены"].map((s, i) => (
                <button
                  key={i}
                  className={+done === i ? "sel" : ""}
                  onClick={() => H(!!i)}
                >
                  {s}
                </button>
              ))}
            </div>
          ) : (
            <>
              <button
                className="outline"
                onClick={() => open({ type: "import", kind: "client" })}
              >
                <Upload />
                Импорт CSV
              </button>
              <button className="outline" onClick={() => exportFile("client")}>
                <Download />
                Экспорт CSV
              </button>
            </>
          )}
          <div className="spacer" />
          <input
            type="search"
            value={term}
            onChange={(e) => Q(e.target.value)}
            placeholder={page === 3 ? "Найти задачу" : "Найти клиента"}
          />
        </div>
        {page === 3
          ? tasklist(
              (done ? tasks.filter((t) => t.done) : pending).filter((t) =>
                match(term, t.name, deal(t.deal)?.name, users[t.user].name),
              ),
            )
          : cs.length
            ? cs.map(clientrow)
            : empty("Клиенты не найдены")}
      </div>
    );
  }
  function body() {
    const { type, item, fields = {} } = modal;
    const v = item || fields;
    const input = (key, label, attrs = {}) => (
      <label>
        {label}
        <input
          name={key}
          maxLength={100}
          defaultValue={v[key] ?? ""}
          {...attrs}
        />
      </label>
    );
    const selectField = (key, label, options, def, all) => (
      <label>
        {label}
        <select name={key} defaultValue={def}>
          {all && <option value="">{all}</option>}
          {options.map((o, i) => (
            <option key={i} value={o.id ?? i}>
              {o.name || o}
            </option>
          ))}
        </select>
      </label>
    );
    const manager = (val, all) =>
      selectField("user", "Ответственный", users, val, all);
    const tag = (val, all) =>
      selectField(
        "tag",
        "Категория",
        tags.map((name) => ({ name, id: name })),
        val,
        all,
      );
    const action = (I, s, f, cls = "") => (
      <button type="button" className={"menuitem " + cls} onClick={f}>
        <I size={18} />
        {s}
      </button>
    );
    const submit = (s = "Сохранить") => (
      <button type="submit" className="primary" disabled={busy}>
        {busy ? "Сохранение…" : s}
      </button>
    );
    if (type === "views") return <SavedViews views={db.savedViews || []} filter={filter} busy={busy}
      save={async (name,done)=>{
        const views=db.savedViews || [];
        if(views.length>=30) return fail("Можно сохранить до 30 представлений.");
        if(await change({savedViews:[...views,{id:uid(),name,filter:{...filter}}]},"Представление сохранено",false)) done();
      }}
      apply={value=>{F({...base,...Object.fromEntries(Object.keys(base).map(k=>[k,typeof value?.[k]==="string"?value[k]:""]))});go(1);msg("Представление открыто")}}
      remove={id=>change({savedViews:(db.savedViews || []).filter(v=>v.id!==id)},"Представление удалено",false)}/>;
    if (type === "forecast") return <ForecastPanel deals={deals} weights={db.forecastWeights}
      stages={stages} busy={busy} save={forecastWeights=>change({forecastWeights},"Вероятности прогноза сохранены")}
      onStage={stage=>{F({...base,stage:String(stage)});go(1)}}/>;
    if (type === "attention") return <AttentionPanel deals={deals} tasks={tasks} today={date()}
      client={client} onDeal={item=>open({type:"deal",item})}/>;
    if (type === "rules")
      return (
        <Rules
          stages={stages}
          rules={db.rules}
          busy={busy}
          save={(rules) => change({ rules }, "Правила сохранены")}
        />
      );
    if((type==="login" || type==="register") && staticPreview) return <><h2>{type==="login"?"Вход":"Регистрация"}</h2><p>Это публичная демонстрация. Для личных аккаунтов и сохранения данных подключите сервер из репозитория.</p><button className="outline" onClick={()=>open(null)}>Продолжить демо</button></>;
    if(type==="login" || type==="register") return <iframe className="account-frame" title="Вход и регистрация" src={type==="register"?"/register?panel=1":"/login?panel=1"}/>;
    if (type === "qr")
      if(document.querySelector('meta[name="form-code"]')) return <FormCode/>;
    if (type === "qr")
      return (
        <div className="qr-card">
          <h2>QR-код формы</h2>
          <p>Клиент может отправить заявку без входа.</p>
          <img
            width={264}
            height={264}
            src="/request-code.png?v=3"
            alt="QR-код страницы подачи заявки"
          />
          <a
            className="primary"
            href="/request-code.png?v=3"
            download="orbita-qr.png"
          >
            <Download />
            Скачать PNG
          </a>
        </div>
      );
    if (type === "metric") return <Metric m={modal} />;
    if (type === "help")
      return (
        <>
          <h2>Как работать с CRM</h2>
          <h3>Сделки</h3>
          <p>
            Перетаскивайте карточки между этапами или нажмите на три точки в
            карточке. Для отказов выберите этап «Отказ» в фильтрах.
          </p>
          <h3>Клиенты и задачи</h3>
          <p>
            Введите новое название компании при создании сделки или выберите
            существующую. Откройте сохранённую сделку, чтобы добавить задачу.
          </p>
          <h3>Следующий шаг</h3>
          <p>
            На доске видна ближайшая задача. Нажмите на её название для правки
            или на квадрат для завершения. Быстрые фильтры учитывают открытые
            сделки. Список «Сегодня» включает и задачи, срок которых истёк
            сегодня.
          </p>
          <p>
            В истории сделки можно записать итоги разговора. Сохраняются
            последние 60 событий. Чтобы автоматически назначать задачи по
            этапам, откройте «Автозадачи» в меню доски.
          </p>
          <h3>Поиск и данные</h3>
          <p>
            Ctrl / ⌘ + K открывает поиск. Записи хранятся в вашем приватном
            пространстве. Имена менеджеров нужны для распределения записей и не
            предоставляют доступ к сайту.
          </p>
          {db.demo && (
            <p>
              Сейчас включены демонстрационные записи. Удалить примеры можно в
              настройках.
            </p>
          )}
        </>
      );
    if (type === "search")
      return (
        <SearchPanel
          {...{
            clients,
            deals,
            tasks,
            match,
            dealrow,
            clientrow,
            taskrow,
            client,
          }}
        />
      );
    if (type === "import")
      return (
        <ImportPanel
          kind={modal.kind}
          db={db}
          stages={stages}
          busy={busy}
          apply={async (result) => {
            const ok = await change(
              {
                clients: [...result.clients, ...clients],
                deals: [...result.deals, ...deals],
                users: result.users,
              },
              "Импорт завершён",
            );
            if (ok) {
              F(base);
              Q("");
            }
          }}
        />
      );
    if (type === "more" || type === "pipeline")
      return (
        <>
          <h2>{type === "more" ? "Действия" : "Воронка продаж"}</h2>
          {type === "pipeline" &&
            action(
              Check,
              db.pipeline,
              () => {
                F(base);
                open(null);
              },
              "blue",
            )}
          {action(Zap, "Автозадачи", () => open({ type: "rules" }))}
          {action(Archive, "Отказы", () => {
            F({ ...base, stage: "4" });
            open(null);
          })}
          {action(Upload, "Импорт сделок из CSV", () =>
            open({ type: "import", kind: "deal" }),
          )}
          {action(Download, "Экспорт сделок в CSV", () => exportFile("deal"))}
          {action(Settings, "Настройки воронки", () =>
            open({ type: "settings" }),
          )}
        </>
      );
    if (type === "period")
      return (
        <>
          <h2>Дата создания сделки</h2>
          {["", "7", "30", "90"].map((p) => (
            <button
              className="menuitem"
              key={p}
              onClick={() => {
                F({ ...filter, period: p });
                open(null);
              }}
            >
              {p ? "За " + p + " дней" : "Всё время"}
              {filter.period === p && <Check className="blue" />}
            </button>
          ))}
        </>
      );
    if (type === "filters")
      return (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const updated = {
              ...filter,
              ...Object.fromEntries(new FormData(e.target)),
            };
            if (Number(updated.stage) >= 3) updated.quick = "";
            F(updated);
            open(null);
          }}
        >
          <h2>Фильтры</h2>
          <label>
            Сделка или компания
            <input
              name="q"
              defaultValue={filter.q}
              placeholder="Поиск по названию"
              data-focus
            />
          </label>
          {manager(filter.user, "Все менеджеры")}
          <div className="two">
            {selectField(
              "stage",
              "Этап",
              stages,
              filter.stage,
              "Все без отказов",
            )}
            {tag(filter.tag, "Все категории")}
          </div>
          <div className="two">
            {selectField(
              "period",
              "Период",
              ["7", "30", "90"].map((id) => ({
                id,
                name: "За " + id + " дней",
              })),
              filter.period,
              "Всё время",
            )}
            <label>
              Сумма от, ₽
              <input
                type="number"
                min={0}
                step="any"
                name="min"
                defaultValue={filter.min}
              />
            </label>
          </div>
          {selectField(
            "sort",
            "Сортировка",
            [
              { id: "date", name: "Сначала ближайшие сроки" },
              { id: "high", name: "Сначала дорогие" },
              { id: "low", name: "Сначала недорогие" },
            ],
            filter.sort,
            "По умолчанию",
          )}
          <footer>
            <button
              type="button"
              className="link"
              onClick={() => {
                F(base);
                open(null);
              }}
            >
              Сбросить
            </button>
            {submit("Применить")}
          </footer>
        </form>
      );
    if (type === "settings")
      return (
        <form onSubmit={save}>
          <h2>Настройки</h2>
          {!guest && <a className="outline" href="/my-data" target="_top">Мои данные и удаление аккаунта</a>}
          <p><a href="/privacy" target="_blank" rel="noopener">Политика обработки данных</a> · <a href="/rights" target="_blank" rel="noopener">Отозвать согласие или запросить удаление</a></p>
          {input("name", "Название воронки", {
            required: true,
            defaultValue: db.pipeline,
            maxLength: 32,
          })}
          <h3>Этапы продаж</h3>
          {stages.slice(0, 3).map((s, i) => (
            <div className="row" key={i}>
              <Stage n={i} />
              <input
                aria-label={"Этап " + (i + 1)}
                name={"stage" + i}
                required
                maxLength={16}
                defaultValue={s}
              />
            </div>
          ))}
          <small>Закрытые сделки попадают в «Успешные» или «Отказ».</small>
          {action(
            Zap,
            "Автозадачи по этапам",
            () => open({ type: "rules" }),
            "blue",
          )}
          <h3>Менеджеры</h3>
          {users.map((u, i) => (
            <div className="row" key={i}>
              {ava(i, 32)}
              <input
                name={"u" + i}
                aria-label={"Менеджер " + (i + 1)}
                required
                maxLength={40}
                defaultValue={u.name}
              />
            </div>
          ))}
          {input("extra", "Добавить менеджера", {
            placeholder: "Имя и фамилия",
            maxLength: 40,
          })}
          <small>
            Имена для назначения сделок и задач. Доступ к CRM остаётся только у
            вас.
          </small>
          {db.demo &&
            action(
              Trash2,
              "Удалить примеры",
              () => open({ type: "delete", kind: "examples" }),
              "late",
            )}
          <button type="button" className="outline" onClick={() => open({ type: "trash" })}>Корзина · {db.trash?.length || 0}</button>
          <footer>{submit()}</footer>
        </form>
      );
    if (type === "delete")
      return (
        <>
          <h2>Подтвердите удаление</h2>
          <p>
            {modal.kind === "examples"
              ? "Из CRM исчезнут примеры сделок, клиентов и задач, а также журнал изменений. Новые и отредактированные записи, а также связанные с ними данные сохранятся."
              : "Удалить «" +
                item.name +
                "»? " +
                (modal.kind === "deal"
                  ? "Связанные задачи сохранят связь, сделку можно будет восстановить из корзины."
                  : "")}
          </p>
          <footer>
            <button className="outline" onClick={() => open(null)}>
              Отмена
            </button>
            <button className="primary danger" disabled={busy} onClick={remove}>
              Удалить
            </button>
          </footer>
        </>
      );
    if (type === "trash")
      return <>
        <h2>Корзина</h2>
        {!db.trash?.length && <p>Корзина пуста.</p>}
        {db.trash?.slice().reverse().map((entry) => <div className="line" key={entry.id}>
          <div className="grow"><b>{entry.item.name}</b><br/><small>{types[entry.kind]} · {new Date(entry.deletedAt).toLocaleDateString("ru")}</small></div>
          <button className="outline" onClick={() => {
            const key = entry.kind + "s";
            change({ [key]: [entry.item, ...db[key]], trash: db.trash.filter((x) => x.id !== entry.id) }, "Восстановлено · " + entry.item.name, false);
          }}>Восстановить</button>
          <button className="icon" title="Удалить навсегда" onClick={() => change({ trash: db.trash.filter((x) => x.id !== entry.id) }, "Удалено навсегда", false)}><Trash2 size={16}/></button>
        </div>)}
      </>;
    if (type === "alerts")
      return (
        <>
          <h2>Уведомления</h2>
          <div className="switch">
            <button className={!log ? "sel" : ""} onClick={() => G(false)}>
              Сроки
            </button>
            <button className={log ? "sel" : ""} onClick={() => G(true)}>
              История
            </button>
          </div>
          {log
            ? db.events.length
              ? db.events.map((x, i) => (
                  <div key={i} className="line">
                    <div>
                      {x.text}
                      <br />
                      <small>{new Date(x.at).toLocaleString("ru")}</small>
                    </div>
                  </div>
                ))
              : empty("История изменений пока пуста")
            : tasklist(urgent)}
        </>
      );
    if (type === "actions")
      return (
        <>
          <h2>{item.name}</h2>
          {action(History, "История и контакты", () =>
            open({ type: "deal", item, history: true }),
          )}
          {action(SquarePen, "Редактировать", () => edit("deal", item))}
          {action(SquareCheckBig, "Добавить задачу", () =>
            edit("task", null, { deal: item.id, user: item.user }),
          )}
          {action(Building2, "Открыть клиента", () =>
            edit("client", client(item.client)),
          )}
          <h4>Этап сделки</h4>
          {stages.map((s, i) => (
            <button
              key={i}
              className="menuitem"
              onClick={() => (item.stage === i ? open(null) : move(item, i))}
            >
              <Stage n={i} />
              {s}
              {item.stage === i && <Check className="blue" />}
            </button>
          ))}
          {action(
            Trash2,
            "Удалить сделку",
            () => open({ type: "delete", kind: "deal", item }),
            "late",
          )}
        </>
      );
    const showTabs = item && type === "deal";
    const live = showTabs ? deal(item.id) : null;
    if (showTabs && !live)
      return <p>Сделка удалена. Закройте карточку, чтобы обновить список.</p>;
    return (
      <>
        {showTabs && (
          <>
            <h2 className="dealname">{live.name}</h2>
            <div className="switch deal-switch">
              <button
                className={!historyMode ? "sel" : ""}
                onClick={() => showHistory(false)}
              >
                Карточка
              </button>
              <button
                className={historyMode ? "sel" : ""}
                onClick={() => showHistory(true)}
              >
                <History />
                История
              </button>
            </div>
            <div hidden={!historyMode}>
              <Timeline
                deal={live}
                client={client(live.client)}
                busy={busy}
                tasks={pending.filter((t) => t.deal === live.id)}
                taskrow={taskrow}
                newTask={() =>
                  edit("task", null, { deal: live.id, user: live.user })
                }
                save={(entry) =>
                  change(
                    {
                      deals: deals.map((d) =>
                        d.id === live.id
                          ? {
                              ...d,
                              demo: false,
                              history: [entry, ...(d.history || [])].slice(
                                0,
                                60,
                              ),
                            }
                          : d,
                      ),
                    },
                    "Запись добавлена · " + live.name,
                    false,
                  )
                }
              />
            </div>
          </>
        )}
        <div hidden={!!showTabs && historyMode}>
          <form onSubmit={save}>
            {!showTabs && <h2>{item ? types[type] : add[type]}</h2>}
            {input(
              "name",
              type === "client" ? "Компания или имя клиента" : "Название",
              {
                required: true,
                "data-focus": true,
                placeholder:
                  type === "deal"
                    ? "Например, разработка сайта"
                    : type === "task"
                      ? "Что нужно сделать?"
                      : "Название компании",
              },
            )}
            {type === "deal" && (
              <>
                {input("company", "Клиент", {
                  list: "clients",
                  defaultValue: client(v.client)?.name || "",
                  placeholder: "Выберите или введите нового",
                  required: true,
                })}
                <datalist id="clients">
                  {clients.map((c) => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
                <div className="two">
                  {input("amount", "Сумма, ₽", {
                    type: "number",
                    step: 0.01,
                    min: 0,
                    max: 999999999999,
                    required: true,
                    placeholder: "0",
                  })}
                  <label>Этап<select name="stage" defaultValue={v.stage ?? 0} onChange={(e) => {
                    const reason = e.target.form.querySelector("[data-loss-reason]");
                    reason.hidden = e.target.value !== "4";
                    reason.querySelector("select").required = e.target.value === "4";
                  }}>{stages.map((s, i) => <option key={i} value={i}>{s}</option>)}</select></label>
                </div>
                <label data-loss-reason hidden={String(v.stage) !== "4"}>Причина отказа
                  <select name="lossReason" defaultValue={v.lossReason || ""} required={String(v.stage) === "4"}>
                    <option value="">Выберите причину</option>
                    {["Цена", "Сроки", "Нет потребности", "Выбран конкурент", "Не вышли на связь", "Другое"].map((r) => <option key={r}>{r}</option>)}
                  </select>
                </label>
                {tag(v.tag || "", "Без категории")}
              </>
            )}
            {type === "task" &&
              selectField(
                "deal",
                "Сделка",
                deals.map((d) => ({
                  ...d,
                  name: d.name + " · " + client(d.client)?.name,
                })),
                v.deal || "",
                "Без сделки",
              )}
            {type === "client" ? (
              <>
                <p>Вносите только необходимые данные при наличии законного основания. <a href="/privacy" target="_blank" rel="noopener">Политика обработки данных</a></p>
                {v.socialUrl && (
                  <a
                    href={v.socialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="outline blue"
                  >
                    Открыть источник <ExternalLink size={16} />
                  </a>
                )}
                {input("person", "Контактное лицо")}
                {input("phone", "Телефон", { type: "tel" })}
                {input("email", "Электронная почта", { type: "email" })}
                <div className="row">
                  {item?.phone && (
                    <a href={"tel:" + item.phone}>
                      <Phone size={16} />
                      Позвонить
                    </a>
                  )}
                  {item?.email && (
                    <a href={"mailto:" + item.email}>
                      <Mail size={16} />
                      Написать
                    </a>
                  )}
                </div>
              </>
            ) : (
              <>
                {manager(v.user ?? 0)}
                <div className="two">
                  {input("due", "Срок", {
                    type: "date",
                    defaultValue: v.due || date(type === "deal" ? 7 : 0),
                    required: true,
                  })}
                  {type === "task" &&
                    input("time", "Время", {
                      type: "time",
                      defaultValue: v.time || "10:00",
                      required: true,
                    })}
                </div>
              </>
            )}
            <label>
              Заметки
              <textarea
                name="note"
                maxLength={5000}
                rows="3"
                placeholder="Добавьте детали"
                defaultValue={v.note}
              />
            </label>
            <footer>
              {item && (
                <button
                  type="button"
                  title="Удалить"
                  className="icon late"
                  onClick={() => open({ type: "delete", kind: type, item })}
                >
                  <Trash2 />
                </button>
              )}
              <div className="spacer" />
              <button
                type="button"
                className="outline"
                onClick={() => open(null)}
              >
                Отмена
              </button>
              {submit(item ? "Сохранить" : "Создать")}
            </footer>
          </form>
          {item && type === "deal" && (
            <div className="related">
              <h3>Задачи</h3>
              {tasks.filter((t) => t.deal === item.id).map(taskrow)}
              {action(
                Plus,
                "Добавить задачу",
                () => edit("task", null, { user: item.user, deal: item.id }),
                "blue",
              )}
            </div>
          )}
        </div>
        {item && type === "client" && (
          <div className="related">
            <h3>Сделки</h3>
            {deals.filter((d) => d.client === item.id).map(dealrow)}
            {action(
              Plus,
              "Добавить сделку",
              () => edit("deal", null, { client: item.id }),
              "blue",
            )}
          </div>
        )}
      </>
    );
  }
  return (
    <div
      className={"app " + (side ? "narrow " : "") + (mobile ? "mobile" : "")}
    >
      {mobile && <div className="shade" onClick={() => Mobile(false)} />}
      <aside>
        <button className="logo" onClick={() => go(0)}>
          <Orbit />
          <b>Орбита</b>
        </button>
        <nav>
          {pages.map((s, i) => {
            const Icon = nav[i];
            return (
              <React.Fragment key={s}>
              {i === 0 && <div className="nav-caption">Рабочая область</div>}
              {i === 6 && <div className="nav-caption secondary-caption">Развитие</div>}
              <button
                title={s}
                onClick={() => go(i)}
                className={
                  (page === i ? "selected " : "") + (i === 6 ? "radar-nav" : "")
                }
              >
                <Icon />
                <span>{s}</span>
                {i === 6 &&
                  radar.store.leads.some(
                    (x) => !clients.some((c) => c.socialId === x.id),
                  ) && (
                    <i className="radar-dot" title="Есть записи во входящих" />
                  )}
                {i === 7 && inbox.total > 0 && <em>{inbox.total}</em>}
                {i === 3 && !!pending.length && <em>{pending.length}</em>}
              </button>
              </React.Fragment>
            );
          })}
        </nav>
        <div className="fav">
          <h4>Избранное</h4>
          {clients
            .filter((c) => c.fav)
            .map((c) => (
              <button
                key={c.id}
                onClick={() => edit("client", c)}
                title={c.name}
              >
                <Brand name={c.name} small />
                <span>{c.name}</span>
              </button>
            ))}
          {!clients.some((c) => c.fav) && (
            <button onClick={() => go(2)}>
              <Star />
              Выбрать клиента
            </button>
          )}
        </div>
        <nav className="lower">
          {guest?<button onClick={()=>{Mobile(false);open({type:"login"})}}>Мой профиль</button>:<>
          <a className="signout" href="/email/setup" target="_top">Пароль для входа</a>
          <form action="/email/logout" method="post" target="_top"><button type="submit">Выйти из CRM</button></form>
          </>}
          <button title="Настройки" onClick={() => open({ type: "settings" })}>
            <Settings />
            <span>Настройки</span>
          </button>
          <button title="Помощь" onClick={() => open({ type: "help" })}>
            <CircleHelp />
            <span>Помощь</span>
          </button>
        </nav>
      </aside>
      <main>
        <header className={guest?"guest-head":""}>
          <button
            className="icon desktop"
            title="Изменить ширину меню"
            onClick={() => S(!side)}
          >
            <PanelLeft />
          </button>
          <button
            className="icon hamburger"
            title="Меню"
            onClick={() => Mobile(true)}
          >
            <Menu />
          </button>
          <i />
          <button className="search" onClick={() => open({ type: "search" })}>
            <Search />
            <span>Поиск по CRM</span>
            <kbd>⌘ K</kbd>
          </button>
          <div className="spacer" />
          <button
            className="icon bell"
            title="Уведомления"
            onClick={() => {
              G(false);
              open({ type: "alerts" });
            }}
          >
            <Bell />
            {!!urgent.length && <em />}
          </button>
          <i />
          <button
            className="profile"
            aria-label={guest?"Профиль гостя":"Профиль"}
            onClick={() => open({ type: guest?"login":"settings" })}
          >
            {ava(0, 35)}
            <div>
              <b>{guest?"Гость":users[0].name}</b>
              <small>{guest?"Деморежим":"Администратор"}</small>
            </div>
            <ChevronDown size={16} />
          </button>
          {guest&&<div className="auth-actions"><button onClick={()=>open({type:"login"})}>Вход</button><button className="primary" onClick={()=>open({type:"register"})}>Регистрация</button></div>}
        </header>
        {guest&&<section className="demo-caption" aria-label="Демонстрация Орбиты">
          <div><b>Демо Орбиты</b><span>Изменения видны до перезагрузки</span></div>
          <button onClick={()=>go(7)}>Разобрать заявку</button>
          <a href="/apply?offer=crm" target="_blank" rel="noopener">Узнать стоимость</a>
        </section>}
        <div className="workspace" key={page}>
          {page < 6 && <div className="workspace-crumb"><span>Рабочая область</span><ChevronRight size={14}/><b>{pages[page]}</b></div>}
          {page < 6 && (
            <div className="title">
              <h1>{pages[page]}</h1>
              {page === 1 && (
                <button
                  className="pipeline"
                  onClick={() => open({ type: "pipeline" })}
                >
                  <span>{db.pipeline}</span>
                  <ChevronDown size={16} />
                </button>
              )}
              <div className="spacer" />
              {page === 1 && (
                <button
                  className="people"
                  title="Фильтр по менеджеру"
                  onClick={() => open({ type: "filters" })}
                >
                  {users.slice(1, 5).map((u, i) => (
                    <Avatar key={i} user={u} size={31} />
                  ))}
                  {users.length > 5 && <em>+{users.length - 5}</em>}
                </button>
              )}
              <button
                className="primary"
                onClick={() =>
                  edit(current, null, page === 4 ? { due: cal } : {})
                }
              >
                <Plus />
                {add[current]}
              </button>
            </div>
          )}
          {error && !modal && <p role="alert">{error}</p>}
          {content()}
          <div className="legal-links" style={{padding:"24px 0",fontSize:14,lineHeight:2}}>
            {!guest && <><a href="/my-data" target="_top">Мои данные</a> · </>}
            <a target="_blank" rel="noopener" href="/privacy">Конфиденциальность</a> · <a target="_blank" rel="noopener" href="/terms">Условия</a> · <a target="_blank" rel="noopener" href="/cookies">Cookie</a> · <a target="_blank" rel="noopener" href="/rights">Обращение</a>
          </div>
        </div>
      </main>
      {!mobile && !modal && <nav className="dock" aria-label="Быстрый доступ">
        {[1,2,3,7,-1].map(n => {
          const Icon = n < 0 ? Menu : nav[n];
          return <button key={n} aria-current={page === n ? "page" : undefined}
            onClick={() => n < 0 ? Mobile(true) : go(n)}>
            <Icon />{n < 0 ? "Ещё" : pages[n]}
            {n === 7 && inbox.total > 0 && <em>{inbox.total}</em>}
          </button>
        })}
      </nav>}
      {modal && (
        <dialog
          key={modal.type + (modal.item?.id || "")}
          ref={dialog}
          onCancel={() => open(null)}
          onClick={(e) => {
            if (e.target === dialog.current) open(null);
          }}
          className={
            ["deal", "client", "task", "settings", "rules"].includes(modal.type)
              ? "drawer"
              : ""
          }
        >
          <div className="inside">
            <button
              className="icon close"
              title="Закрыть"
              onClick={() => open(null)}
            >
              <X />
            </button>
            {body()}
            {error && <p role="alert">{error}</p>}
          </div>
        </dialog>
      )}
      {toast && (
        <div role="status" className="toast">
          <Check size={18} />
          {toast}
        </div>
      )}
    </div>
  );
}
function SearchPanel({
  clients,
  deals,
  tasks,
  match,
  dealrow,
  clientrow,
  taskrow,
  client,
}) {
  const [q, set] = state("");
  const results = [
    ...deals
      .filter((d) => match(q, d.name, client(d.client)?.name, d.note))
      .map(dealrow),
    ...clients
      .filter((c) => match(q, c.name, c.person, c.email, c.phone))
      .map(clientrow),
    ...tasks.filter((t) => match(q, t.name, t.note)).map(taskrow),
  ];
  return (
    <>
      <h2>Поиск по CRM</h2>
      <input
        placeholder="Сделки, клиенты, задачи"
        data-focus
        type="search"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {q ? (
        results.length ? (
          results
        ) : (
          <p>Ничего не найдено</p>
        )
      ) : (
        <>
          <h4>Последние сделки</h4>
          {results.slice(0, 5)}
        </>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
function ImportPanel({ kind, db, stages, apply, busy }) {
  const [result, R] = state(),
    [problem, E] = state(""),
    reader = useRef(0);
  const client = kind === "client";
  async function parse(e) {
    const file = e.target.files[0],
      id = ++reader.current;
    R(null);
    E("");
    if (!file) return;
    try {
      if (file.size > 1800000)
        throw Error("Файл больше 1,8 МБ. Разделите его на части.");
      const data = await file.text();
      if (id === reader.current) R(parseFile(data, kind, db, stages));
    } catch (err) {
      if (id === reader.current) E(err.message);
    }
  }
  return (
    <>
      <h2>Импорт {client ? "клиентов" : "сделок"}</h2>
      <p>Загружайте только записи, которые вправе обрабатывать. Проверьте состав файла и исключите лишние данные.</p>
      <p>
        {client
          ? "В первой строке укажите «Компания». Можно добавить столбцы «Контакт», «Телефон», «Почта» и «Заметки»."
          : "В первой строке укажите «Сделка», «Клиент» и «Сумма». Остальные столбцы можно взять из экспорта CSV."}
      </p>
      <label>
        Файл CSV в кодировке UTF-8
        <input type="file" accept=".csv,text/csv" onChange={parse} />
      </label>
      {problem && <p role="alert">{problem}</p>}
      {result && (
        <div className="related">
          <h3>Предпросмотр</h3>
          <p>
            Новых клиентов — {result.clients.length}.{" "}
            {!client &&
              "Новых сделок — " +
                result.deals.length +
                ". Новых менеджеров — " +
                (result.users.length - db.users.length) +
                ". "}
            Пропущено повторов — {result.skipped}.
          </p>
          {(client ? result.clients : result.deals).slice(0, 4).map((x) => (
            <div key={x.id} className="line">
              {x.name}
              {!client && " · " + rub(x.amount)}
            </div>
          ))}
          <footer>
            <button
              className="primary"
              disabled={busy || !(result.clients.length + result.deals.length)}
              onClick={() => apply(result)}
            >
              Импортировать
            </button>
          </footer>
        </div>
      )}
    </>
  );
}
