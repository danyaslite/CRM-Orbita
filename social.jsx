import { niches } from "./niches.js";
import React, { useEffect, useState, useRef } from "react";
import {
  Search,
  SlidersHorizontal,
  Radar,
  Inbox,
  Check,
  Plus,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Bookmark,
  Play,
  Pause,
  Trash2,
  RefreshCw,
  X,
  Clock3,
  LoaderCircle,
  Radio,
  UserRoundPlus,
  MessageSquareText,
  EyeOff,
  ShieldCheck,
  ArrowUpDown,
  ChevronRight,
  Crosshair,
  Sparkles,
  ListFilter,
} from "lucide-react";
import { Network } from "./social-art";
import { networks, defaultChannels, normalize } from "./sources";
const ids = Object.keys(networks);
const initial = {
  q: "дизайн",
  niche: "",
  exclude: "",
  sources: ids,
  channels: defaultChannels.join(", "),
  days: 0,
  intent: false,
};
const format = (ms) =>
  ms
    ? new Date(ms).toLocaleString("ru", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Ещё не запускался";
import {demo,demoRadar} from "./demo.js";
async function api(action, extra = {}) {
  if(demo)return demoRadar(action,extra);
  let response;
  try {
    response = await fetch(
      "/api/radar",
      action
        ? {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ action, ...extra }),
          }
        : { cache: "no-store" },
    );
  } catch {
    throw Error("Нет связи с сервером. Повторите попытку.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok)
    throw Error(
      result.error || "Не удалось обновить поиск. Попробуйте ещё раз.",
    );
  return result;
}
export function useRadar() {
  const [store, set] = useState({
      leads: [],
      watches: [],
      last: 0,
      loaded: false,
    }),
    [problem, fail] = useState("");
  const lock = useRef(false);
  async function sync(action, extra = {}) {
    if (lock.current && action === "auto") return;
    try {
      if (action !== "auto") lock.current = true;
      const result = await api(action, extra);
      set((prev) =>
        result.rev >= prev.rev || !prev.loaded
          ? { ...result, loaded: true }
          : prev,
      );
      fail("");
      return result;
    } catch (e) {
      fail(e.message);
    } finally {
      if (action !== "auto") lock.current = false;
    }
  }
  useEffect(() => {
    sync();
    if(demo)return;
    const update = () => {
      if (!document.hidden && !lock.current) sync();
    };
    const timer = setInterval(update, 120000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return { store, sync, problem };
}
function Notices({ errors }) {
  return errors?.length ? (
    <div className="source-errors">
      Не удалось проверить {errors.join(", ")}. Можно повторить запрос позже.
    </div>
  ) : null;
}
function Lead({ item, client, add, dismiss, disabled }) {
  const [full, more] = useState(false);
  const excerpt = item.text.startsWith(item.title)
    ? item.text.slice(item.title.length).replace(/^[\s.!?·\-:]+/, "")
    : item.text;
  return (
    <article className="lead">
      <Network id={item.source} size={39} />
      <div className="lead-content">
        <div className="source-line">
          <b>{networks[item.source]}</b>
          <span>{item.author}</span>
          {item.at > 0 && (
            <time>
              {new Date(item.at).toLocaleDateString("ru", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </time>
          )}
          {item.intent && (
            <span className="demand">
              {item.source === "freelancer"
                ? "Проект"
                : item.source === "career"
                  ? "Вакансия"
                  : "Возможный спрос"}
            </span>
          )}
          {item.profile && <span className="type-label">Профиль</span>}
        </div>
        <a
          className="lead-name"
          href={item.url}
          rel="noreferrer"
          target="_blank"
        >
          {item.title}
          {!demo && <ExternalLink size={14} />}
        </a>
        {excerpt && <p className={full ? "expanded" : ""}>{excerpt}</p>}
        <div className="lead-extra">
          {excerpt.length > 120 && (
            <button onClick={() => more(!full)}>
              {full ? "Свернуть" : "Подробнее"}
              {full ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}
          {item.query && <span>Поиск «{item.query}»</span>}
          {item.matched && item.matched !== item.query && (
            <span className="matched-key">«{item.matched}»</span>
          )}
        </div>
      </div>
      <div className="lead-tools">
        <button
          className={"outline " + (client ? "existing" : "")}
          onClick={() => add(item, client)}
        >
          {client ? (
            <>
              <Check size={16} />В CRM
            </>
          ) : (
            <>
              <UserRoundPlus size={16} />В клиенты
            </>
          )}
        </button>
        {dismiss && (
          <button
            disabled={disabled}
            className="icon"
            title="Убрать из входящих"
            onClick={() => dismiss(item.id)}
          >
            <EyeOff size={16} />
          </button>
        )}
      </div>
    </article>
  );
}
export function Social({ radar, clients, open, msg }) {
  const { store, sync, problem } = radar;
  const [input, configure] = useState(initial),
    [tab, T] = useState("search"),
    [advanced, A] = useState(false),
    [busy, B] = useState(""),
    [run, R] = useState(null),
    [error, E] = useState(""),
    [source, S] = useState(""),
    [limit, L] = useState(12),
    [remove, ask] = useState(null),
    [group, groupBy] = useState(""),
    [sort, sortBy] = useState(false),
    [resultQuery, setResultQuery] = useState(""),
    [demandOnly, setDemandOnly] = useState(false);
  const queryField = useRef(null);
  const preset = niches.find(
    ([name, q]) => input.niche === name && input.q === q,
  );
  function chooseNiche(name) {
    const selected = niches.find((n) => n[0] === name);
    const next = {
      ...input,
      niche: name,
      q: selected?.[1] || "",
      exclude: "",
      ...(input.id
        ? { days: 0, intent: false, sources: ids, id: undefined }
        : {}),
    };
    configure(next);
    if (selected) search(next);
    else {
      switchTab("search");
      R(null);
      queryField.current.focus();
    }
  }

  const started = useRef(false);
  const update = (patch) => configure((prev) => ({ ...prev, ...patch }));
  const switchTab = (t) => {
    T(t);
    S("");
    groupBy("");
    setResultQuery("");
    setDemandOnly(false);
    L(12);
    E("");
    ask(null);
  };
  const inbox = store.leads.filter(
    (x) => !clients.some((c) => c.socialId === x.id),
  );
  async function search(settings = input, example = false) {
    if (busy) return;
    E("");
    try {
      const query = normalize(settings);
      switchTab("search");
      B("search");
      const result = await api("search", { input: query });
      R({ ...result, query, example });
    } catch (e) {
      E(e.message);
    } finally {
      B("");
    }
  }
  useEffect(() => {
    if (started.current || !store.loaded) return;
    started.current = true;
    if (store.watches.length) {
      const w = store.watches[0];
      configure({ ...w, channels: w.channels.join(", ") || initial.channels });
      switchTab("inbox");
    } else search(initial, true);
  }, [store.loaded]);
  async function apply(action, id) {
    if (busy) return;
    E("");
    B(action);
    try {
      const params = action === "save" ? { input: normalize(input) } : { id };
      const saved = await sync(action, params);
      if (saved) {
        if (action === "save") {
          switchTab("watches");
          msg(demo?"Пример добавлен во входящие":"Мониторинг включён");
        }
        if (action === "remove") ask(null);
        if (action === "refresh") msg("Проверка завершена");
      }
    } catch (e) {
      E(e.message);
    } finally {
      B("");
    }
  }
  const toggle = (id) =>
    update({
      ...(!input.sources.includes(id) && ["mastodon", "bsky"].includes(id)
        ? { intent: false }
        : {}),
      sources: input.sources.includes(id)
        ? input.sources.filter((x) => x !== id)
        : [...input.sources, id],
    });
  function add(item, client) {
    if (client) {
      open({ type: "client", item: client });
      return;
    }
    const name = (
      item.source === "tg" || !item.author
        ? item.title
        : ["vc", "career", "dtf"].includes(item.source)
          ? item.author
          : item.title
    ).slice(0, 100);
    const note = [
      networks[item.source] + " · " + item.author,
      item.title,
      item.text,
      item.url,
    ].join("\n");
    open({
      type: "client",
      fields: {
        name,
        person: item.profile ? item.author : "",
        note,
        socialId: item.id,
        socialUrl: item.url,
      },
    });
  }
  const groups = [...new Set(inbox.map((x) => x.query).filter(Boolean))];
  const safeGroup = groups.includes(group) ? group : "";
  const raw =
    tab === "inbox"
      ? inbox.filter((x) => !safeGroup || x.query === safeGroup)
      : run?.results || [];
  const rows = raw.filter((x) =>
    (!source || x.source === source) &&
    (!demandOnly || x.intent) &&
    (!resultQuery.trim() || [x.title,x.text,x.author,x.query].join(" ").toLowerCase().includes(resultQuery.trim().toLowerCase()))
  );
  if (sort) rows.sort((a, b) => b.at - a.at);
  const watching = store.watches.some((w) => {
    try {
      return (
        JSON.stringify(normalize(w)).toLowerCase() ===
        JSON.stringify(normalize(input)).toLowerCase()
      );
    } catch {
      return false;
    }
  });
  const running = store.watches.filter((w) => w.active).length;
  return (
    <div className="social">
      <section className="social-hero">
        <div className="radar-intro">
          <h1>Поиск клиентов</h1>
          <p>Находите сигналы спроса в публичных источниках и выбирайте, что перенести в CRM.</p>
          <div className="radar-status"><Radio size={15}/> {running} активных запросов</div>
        </div>
      </section>
      <section className="radar-console" aria-label="Настроить поиск">
        <div className="console-title"><span className="console-icon"><Crosshair size={19}/></span>
          <div><h2>Параметры поиска</h2><small>Запрос и публичные площадки</small></div>
          <div className="spacer"/>
          <div className="monitor-clock"><Clock3 size={15}/> {demo?"Демоданные":"По запросу"}</div>
        </div>
        <div className="console-fields">
          <div className="niche-row">
            <label htmlFor="niche">Ниша</label>
            <select id="niche" value={preset?.[0] || ""} disabled={!!busy}
              onChange={(e) => chooseNiche(e.target.value)}>
              <option value="">Своя ниша</option>
              {niches.map(([name]) => <option key={name}>{name}</option>)}
            </select>
          </div>
          <form onSubmit={e=>{e.preventDefault();search();}} className="discovery">
            <Search size={20}/>
            <input aria-label="Запрос для поиска клиентов" ref={queryField}
              placeholder="До трёх фраз через запятую" required maxLength={90} minLength={2}
              value={input.q} onChange={e=>update({q:e.target.value,niche:preset?"":input.niche})}/>
            <button className="primary" disabled={!!busy}>
              {busy==="search"?<LoaderCircle className="spin"/>:<><Search size={16}/> Найти</>}
            </button>
          </form>
        </div>
        <div className="source-heading"><b>Источники</b><span>Выбрано {input.sources.length} из {ids.length}</span>
          <button className="link" disabled={!!busy} onClick={()=>update({sources:input.sources.length===ids.length?[]:ids,intent:false})}>
            {input.sources.length===ids.length?"Снять выбор":"Выбрать все"}
          </button>
        </div>
        <div className="networks">
          {ids.map(id=><button key={id} aria-pressed={input.sources.includes(id)} onClick={()=>toggle(id)}>
            <Network id={id} size={22}/>{networks[id]}
            <span className="source-check">{input.sources.includes(id)&&<Check size={13}/>}</span>
          </button>)}
        </div>
        {!demo && <p className="radar-privacy"><ShieldCheck size={15}/> Не вводите личные данные. Публикация контакта не означает согласия на рекламу.</p>}
      </section>
      <div className="radar-controls">
        <button
          className={"outline " + (advanced ? "blue" : "")}
          aria-expanded={advanced}
          onClick={() => A(!advanced)}
        >
          <SlidersHorizontal size={17} />
          Параметры
          {advanced ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
        <div className="hints">
          <span>Ниши</span>
          {["Разработка сайтов", "Маркетинг", "Логистика"].map((name) => (
            <button
              key={name}
              disabled={!!busy}
              onClick={() => chooseNiche(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="spacer" />
        <button
          className="primary"
          title="Сохранить запрос и собрать совпадения"
          disabled={!!busy}
          onClick={() => (watching ? switchTab("watches") : apply("save"))}
        >
          {busy === "save" ? (
            <LoaderCircle className="spin" />
          ) : watching ? (
            <Check />
          ) : (
            <Radar />
          )}
          {watching ? "Сохранено" : "Отслеживать"}
        </button>
      </div>
      {advanced && (
        <div className="panel radar-options">
          <label>
            Название ниши
            <input
              maxLength={55}
              placeholder="Например, интерьерные услуги"
              value={input.niche || ""}
              onChange={(e) => update({ niche: e.target.value })}
            />
            <small>
              Это название появится во входящих. Для поиска используются фразы
              выше.
            </small>
          </label>
          <label>
            Исключить слова
            <input
              maxLength={120}
              placeholder="Например, курс, стажировка"
              value={input.exclude || ""}
              onChange={(e) => update({ exclude: e.target.value })}
            />
            <small>
              Укажите через запятую, что не должно встречаться в результатах.
            </small>
          </label>
          {input.sources.includes("tg") && (
            <label>
              Публичные каналы Telegram
              <input
                value={input.channels}
                onChange={(e) => update({ channels: e.target.value })}
                placeholder="@channel1, @channel2"
              />
              <small>
                До четырёх открытых каналов с веб-просмотром. Укажите имена
                через запятую.
              </small>
            </label>
          )}
          <label>
            Дата публикации
            <select
              value={input.days}
              onChange={(e) => update({ days: +e.target.value })}
            >
              <option value="0">За всё время</option>
              {[7, 30, 90].map((n) => (
                <option value={n} key={n}>
                  За {n} дней
                </option>
              ))}
            </select>
          </label>
          <label className="demand-filter">
            <input
              type="checkbox"
              checked={input.intent}
              onChange={(e) =>
                update({
                  intent: e.target.checked,
                  ...(e.target.checked
                    ? {
                        sources: input.sources.filter(
                          (id) => !["bsky", "mastodon"].includes(id),
                        ),
                      }
                    : {}),
                })
              }
            />
            Только публикации с признаками спроса
          </label>
          <small>
            Telegram, vc.ru, DTF и Хабр дают публикации, Хабр Карьера и
            Freelancer — вакансии и проекты, Bluesky и Mastodon — профили. Для
            Freelancer используйте английские фразы. Фильтр спроса оставляет
            вакансии, проекты и публикации с фразами вроде «ищу» или «нужен».
          </small>
        </div>
      )}
      {(error || problem) && (
        <div role="alert">
          {error || problem}{" "}
          {problem && (
            <button className="link" onClick={() => sync()}>
              Обновить
            </button>
          )}
        </div>
      )}
      <div className="radar-section-title">
        <div><span className="section-eyebrow"><Sparkles size={14}/> РАБОЧАЯ ЛЕНТА</span>
          <h2>Результаты и мониторинг</h2></div>
      </div>
      <div className="radar-tabs">
        {[
          ["search", Search, "Результаты", run?.results.length],
          ["inbox", Inbox, "Входящие", inbox.length],
          ["watches", Radio, "Мониторинг", store.watches.length],
        ].map(([k, I, title, count]) => (
          <button key={k} aria-pressed={tab === k} onClick={() => switchTab(k)}>
            <I size={17} />
            {title}
            <b>{count ?? "–"}</b>
          </button>
        ))}
        <div className="spacer" />
        {tab !== "search" && (
          <button
            className="refresh"
            aria-label="Проверить сейчас"
            title="Проверить сейчас"
            disabled={!!busy || !running}
            onClick={() => apply("refresh")}
          >
            <RefreshCw size={17} className={busy === "refresh" ? "spin" : ""} />
            <span>Проверить сейчас</span>
          </button>
        )}
      </div>
      {tab === "watches" ? (
        <div className="radar-list">
          <div className="watch-intro">
            <h2>Сохранённые запросы</h2>
            <p>
              Нажмите «Проверить сейчас», чтобы обновить активные запросы.
              Достаточно совпадения с одной из указанных
              фраз. Во «Входящих» хранятся 200 последних совпадений без
              повторов. В клиентскую базу попадают только выбранные вами записи.
            </p>
          </div>
          {store.watches.map((w) => (
            <article key={w.id} className="watch">
              <div className="watch-summary">
                <div className="row">
                  <h3>{w.niche || w.q}</h3>
                  <span className={w.active ? "demand" : "type-label"}>
                    {w.active ? "Активен" : "Пауза"}
                  </span>
                </div>
                {w.niche && <span className="watch-terms">{w.q}</span>}
                {w.exclude && <small>Исключены слова «{w.exclude}»</small>}
                <div className="row">
                  {w.sources.map((id) => (
                    <span title={networks[id]} key={id}>
                      <Network id={id} size={22} />
                    </span>
                  ))}
                  <small>
                    {w.days ? "За " + w.days + " дней" : "Всё время"}
                    {w.intent ? " · Только спрос" : ""}
                  </small>
                </div>
                <small>
                  {w.checked
                    ? format(w.checked) +
                      " · Новых совпадений за проверку — " +
                      w.added
                    : "Ожидает проверки"}
                </small>
                <Notices errors={w.errors} />
              </div>
              <div className="watch-btns">
                {remove === w.id ? (
                  <>
                    <button
                      disabled={!!busy}
                      className="outline late"
                      onClick={() => apply("remove", w.id)}
                    >
                      Удалить запрос
                    </button>
                    <button className="link" onClick={() => ask(null)}>
                      Отмена
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="outline"
                      disabled={!!busy}
                      onClick={() => {
                        configure({
                          ...w,
                          channels: w.channels.join(", ") || initial.channels,
                        });
                        search(w);
                      }}
                    >
                      Открыть
                    </button>
                    <button
                      className="icon"
                      disabled={!!busy}
                      title={w.active ? "Приостановить" : "Возобновить"}
                      onClick={() => apply("toggle", w.id)}
                    >
                      {w.active ? <Pause /> : <Play />}
                    </button>
                    <button
                      className="icon"
                      title="Удалить запрос"
                      onClick={() => ask(w.id)}
                    >
                      <Trash2 />
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
          {!store.watches.length && (
            <div className="empty">
              <Radar />
              Введите запрос выше и нажмите «Отслеживать».
            </div>
          )}
        </div>
      ) : (
        <div className="radar-list">
          {tab === "search" && busy === "search" ? (
            <div role="status" className="scanning">
              <Radar className="spin" />
              Проверяем выбранные площадки…
            </div>
          ) : (
            <>
              <div className="list-tools">
                <strong>
                  {tab === "inbox"
                    ? "Новые совпадения"
                    : run
                      ? (run.example ? "Пример поиска" : "Поиск") +
                        " «" +
                        (run.query.niche || run.query.q) +
                        "»"
                      : "Поиск по соцсетям"}
                </strong>
                <div className="spacer" />
                {tab === "inbox" && groups.length > 1 && (
                  <select
                    aria-label="Фильтр по нише"
                    value={safeGroup}
                    onChange={(e) => {
                      groupBy(e.target.value);
                      S("");
                      L(12);
                    }}
                  >
                    <option value="">Все ниши</option>
                    {groups.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                )}
                <select
                  value={source}
                  aria-label="Фильтр по площадке"
                  onChange={(e) => {
                    S(e.target.value);
                    L(12);
                  }}
                >
                  <option value="">Все площадки</option>
                  {ids.map((id) => (
                    <option key={id} value={id}>
                      {networks[id]} (
                      {raw.filter((x) => x.source === id).length})
                    </option>
                  ))}
                </select>
                <button
                  className={"icon " + (sort ? "blue" : "")}
                  title={sort ? "Исходный порядок" : "Сначала новые"}
                  aria-pressed={sort}
                  onClick={() => sortBy(!sort)}
                >
                  <ArrowUpDown />
                </button>
              </div>
              <div className="result-filters">
                <label><ListFilter size={16}/><input aria-label="Фильтр по тексту результатов" placeholder="Фильтр по тексту"
                  value={resultQuery} onChange={e=>{setResultQuery(e.target.value);L(12);}}/></label>
                <button aria-pressed={demandOnly} onClick={()=>{setDemandOnly(!demandOnly);L(12);}}>
                  <Check size={15}/> Только спрос
                </button>
              </div>
              {tab === "search" ? <Notices errors={run?.errors} /> : null}
              {rows.length > 0 && (
                <div className="result-summary">
                  <span>
                    Найдено <b>{rows.length}</b>
                  </span>
                  <span>
                    Возможный спрос <b>{rows.filter((x) => x.intent).length}</b>
                  </span>
                  <span>
                    Профили <b>{rows.filter((x) => x.profile).length}</b>
                  </span>
                </div>
              )}
              <div className="lead-grid">{rows.slice(0, limit).map((item) => (
                <Lead
                  key={item.id}
                  item={item}
                  client={clients.find(
                    (c) => c.socialId === item.id || (item.url && c.socialUrl === item.url),
                  )}
                  add={add}
                  dismiss={
                    tab === "inbox" ? (id) => apply("dismiss", id) : null
                  }
                  disabled={!!busy}
                />
              ))}</div>
              {rows.length > limit && (
                <button
                  className="outline loadmore"
                  onClick={() => L(limit + 12)}
                >
                  Показать ещё
                </button>
              )}
              {!rows.length && (
                <div className="empty">
                  <Inbox />
                  {resultQuery || demandOnly || source ? "По выбранным фильтрам ничего не найдено."
                    : tab === "inbox"
                    ? "Здесь появятся новые совпадения по сохранённым запросам."
                    : run?.ok === false
                      ? "Площадки не ответили. Повторите поиск позже."
                      : run
                        ? "Совпадений нет. Попробуйте другой запрос или измените параметры."
                        : "Введите запрос для поиска."}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
