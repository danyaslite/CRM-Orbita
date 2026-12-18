import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import worker from "./dist/server/index.js";
const db = new DatabaseSync(":memory:");
for (const f of readdirSync("drizzle").filter((f) => f.endsWith(".sql")))
  db.exec(readFileSync("drizzle/" + f, "utf8"));
const env = {
  PRIMARY_OWNER_ID: "test-owner",
  DB: {
    batch(statements){
      db.exec("BEGIN");
      try{
        const values=statements.map(s=>s.execute());
        db.exec("COMMIT");
        return values;
      }catch(error){db.exec("ROLLBACK");throw error;}
    },
    prepare(q) {
      const stmt = db.prepare(q);
      return {
        bind(...params) {
          return {
            execute:()=>stmt.columns().length?{results:stmt.all(...params)}:{meta:stmt.run(...params)},
            first: () => stmt.get(...params),
            all: () => ({ results: stmt.all(...params) }),
            run: () => ({ meta: stmt.run(...params) }),
          };
        },
      };
    },
  },
};
const call = (path, init = {}, owner = "test-owner") =>
  worker.fetch(
    new Request("https://test.local" + path, {
      ...init,
      headers: {
        ...init.headers,
        ...(owner ? { "oai-authenticated-user-id": owner } : {}),
      },
    }),
    env,
  );
for(const path of ["/api/data","/api/intake","/api/radar","/api/radar/tick"]){
  for(const method of ["GET","POST","PUT"]){
    assert.equal((await call(path,{method},null)).status,401);
    if(path.endsWith("tick")) assert.equal((await call(path,{method},"other")).status,403);
  }
}
assert.match(await (await call("/social",{},null)).text(), /signin-with-chatgpt\?return_to=%2Fsocial/);
const emailPost=(path,fields,who=null,cookie="")=>call("/email/"+path,{
  method:"POST",body:new URLSearchParams(fields),
  headers:{origin:"https://test.local","oai-authenticated-user-email":"owner@example.org",cookie}
},who);
const ownerId="test-owner";
const agree={terms:"2026-12-16.1",consent:"2026-12-16.1"};
for(const path of ["privacy","consent","request-consent","terms","cookies","rights"]){
  assert.equal((await call("/"+path,{},null)).status,200);
}
const accept=(who,fields)=>call("/accept",{method:"POST",headers:{origin:"https://test.local"},body:new URLSearchParams(fields)},who);
assert.equal((await call("/api/data")).status,403);
assert.notEqual((await accept(ownerId,{terms:agree.terms})).status,303);
for(const who of [ownerId,"someone"])assert.equal((await accept(who,agree)).status,303);
const password=crypto.randomUUID();
const login={email:"owner@example.org",password};
assert.match(await (await emailPost("setup",{password,confirm:password})).text(),/Подтвердить аккаунт/);
assert.equal((await emailPost("setup",{password,confirm:password},ownerId)).status,303);
assert.equal((await emailPost("login",{...login,password:crypto.randomUUID()})).headers.get("set-cookie"),null);
const signed=await emailPost("login?next=%2Fsocial",login);
assert.equal(signed.headers.get("location"),"/social");
const cookie=signed.headers.get("set-cookie").split(";")[0];
const check=()=>call("/api/data",{headers:{cookie}},null);
assert.equal((await check()).status,200);
await emailPost("logout",{},null,cookie);
assert.equal((await check()).status,401);
assert.equal((await call("/email/setup",{method:"POST"},ownerId)).headers.get("set-cookie"),null);
assert.equal((await call("/api/data", { method: "PUT" })).status, 403);
const exportResponse = await call("/orbita-crm.html");
assert.match(exportResponse.headers.get("content-disposition"), /attachment/);
const html = await (await call("/")).text();
assert.equal(await exportResponse.text(), html);
const { window: w } = new JSDOM(html, {
  url: "https://test.local",
  runScripts: "outside-only",
});
const errors = [];
w.addEventListener("error", (e) => errors.push(e.message));
w.fetch = call;
w.scrollTo = () => {};
w.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
const doc = w.document;
w.eval(doc.querySelector("script").textContent);
const wait = () => new Promise((r) => setTimeout(r, 220));
const all = (s) => [...doc.querySelectorAll(s)];
const pick = (s, text = "") => {
  let b = all(s).find((x) => x.textContent.trim().includes(text));
  assert.ok(
    b,
    s +
      " " +
      text +
      " not found " +
      doc.body.innerText?.slice(0, 100) +
      " " +
      errors,
  );
  return b;
};
const click = async (s, text) => {
  pick(s, text).click();
  await wait();
};
const press = (t) => click("dialog button", t);
await wait();
await wait();
assert.equal(all(".card").length, 18);
await click(".title button", "Новая сделка");
for (const [k, v] of Object.entries({
  name: "Новый заказ",
  company: "Компания",
  amount: 15700,
}))
  pick("[name=" + k + "]").value = v;
await press("Создать");
assert.equal(
  all(".card").length,
  19,
  JSON.stringify([errors, doc.querySelector("dialog")?.textContent]),
);
const before = await (await call("/api/data")).json();
assert.equal(before.data.deals[0].name, "Новый заказ");
assert.equal(before.data.clients[0].name, "Компания");
assert.deepEqual(await (await call("/api/data", {}, "someone")).json(),{rev:0});
assert.match(await (await call("/register",{},null)).text(),/Создать аккаунт/);
const reg={email:"new@example.org",password,confirm:password,...agree};
assert.notEqual((await emailPost("register",{...reg,consent:""})).status,303);
const created=await emailPost("register",reg);
assert.equal(created.status,303);
assert.equal((await emailPost("register",reg)).headers.get("set-cookie"),null);
const userCookie=created.headers.get("set-cookie").split(";")[0];
const userCall=(path,init={})=>call(path,{...init,headers:{...init.headers,cookie:userCookie}},null);
assert.deepEqual(await (await userCall("/api/data")).json(),{rev:0});
const userPage=await (await userCall("/")).text();
const code=userPage.match(/name="form-code" content="([a-f0-9-]+)"/)[1];
assert.equal((await userCall("/api/radar/tick")).status,403);
assert.equal((await userCall("/api/data",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({rev:0,data:{clients:[],deals:[],events:[],tasks:[],users:[]}})})).status,200);
assert.deepEqual(await (await call("/api/data")).json(),before);
assert.deepEqual(await (await call("/api/data",{},"someone")).json(),{rev:0});
assert.equal(
  (
    await call("/api/data", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...before, rev: 0 }),
    })
  ).status,
  409,
);
await click(".dots");
await press("Переговоры");
assert.equal((await (await call("/api/data")).json()).data.deals[0].stage, 2);
await click(".toolbar button", "Список");
assert.equal(
  all("tbody tr").length,
  19,
  JSON.stringify([errors, doc.querySelector("dialog")?.textContent]),
);
await click(".toolbar button", "Фильтры");
pick("[name=stage]").value = "2";
await press("Применить");
assert.equal(all("tbody tr").length, 5);
await click(".reset");
await click("nav button", "Клиенты");
await click(".line .grow", "Компания");
pick("[name=phone]").value = "+7 999 000 00 00";
await press("Сохранить");
assert.equal(
  (await (await call("/api/data")).json()).data.clients[0].phone,
  "+7 999 000 00 00",
);
await click("nav button", "Задачи");
const n = all(".task").length;
await click(".box");
assert.equal(all(".task").length, n - 1);
await click("nav button", "Календарь");
assert.equal(all(".calendar button").length, 42);
await click(".title button", "Новая задача");
pick("[name=name]").value = "Перезвонить";
await press("Создать");
await click("nav button", "Аналитика");
assert.equal(all(".bar").length, 10);
await click("nav button", "Обзор");
await click(".stat");
await click(".close");
await click("nav button", "Сделки");
await click(".profile");
await press("Удалить примеры");
await press("Удалить");
assert.equal(all("tbody tr").length, 1);
assert.equal((await (await call("/api/data")).json()).data.tasks.length, 1);
// End-to-end workflow on the saved, non-demo workspace.
await click(".toolbar button", "Доска");
await click(".quick-empty");
assert.equal(all(".card").length, 1);
await click(".card .add-step");
assert.equal(pick("select[name=deal]").value, before.data.deals[0].id);
pick("input[name=name]").value = "Обсудить сроки";
pick("input[name=due]").value = "2021-10-10";
await press("Создать");
assert.equal(all(".card").length, 0);
await click(".quick-late");
assert.equal(all(".card").length, 1);
await click(".history-link");
assert.match(pick(".timeline").textContent, /Обсудить сроки/);
await press("Звонок");
const field = pick(".timeline textarea");
Object.getOwnPropertyDescriptor(
  w.HTMLTextAreaElement.prototype,
  "value",
).set.call(field, "Договорились о встрече");
field.dispatchEvent(new w.Event("input", { bubbles: true }));
await wait();
await press("Добавить запись");
const snapshot = async () => (await (await call("/api/data")).json()).data;
assert.equal((await snapshot()).deals[0].history[0].kind, "Звонок");
await press("Карточка");
await press("Сохранить");
assert.equal(
  (await snapshot()).deals[0].history[1].text,
  "Договорились о встрече",
);
await click(".finish-step");
assert.equal(all(".card").length, 0);
await click(".quick-late");
await click(".toolbar .more");
await press("Автозадачи");
await click(".rule-title input");
await press("Сохранить правила");
await click(".dots");
await press("Новые");
let updated = await snapshot();
assert.equal(updated.tasks.filter((t) => t.rule === 0 && !t.done).length, 1);
assert.equal(
  updated.tasks.find((t) => t.rule === 0).user,
  updated.deals[0].user,
);
await click(".dots");
await press("В работе");
await click(".dots");
await press("Новые");
updated = await snapshot();
assert.equal(updated.tasks.filter((t) => t.rule === 0).length, 1);
assert.match(updated.deals[0].history[0].text, /Новые/);
await click(".history-link");
assert.match(pick(".timeline ol").textContent, /Договорились о встрече/);
await click(".close");
const originalFetch = globalThis.fetch;
let sample = 1;
globalThis.fetch = async (url) => {
  const u = new URL(url);
  if (u.hostname === "t.me")
    return new Response(
      '<div class="tgme_channel_info"><div data-post="' +
        u.pathname.split("/").pop() +
        "/" +
        sample +
        '"><div class="tgme_widget_message_text js-message_text">Ищу дизайнера проекта</div><time datetime="2026-03-08T18:00:00Z">',
    );
  if (u.hostname === "api.vc.ru")
    return Response.json({
      result: {
        contents: [
          {
            type: "entry",
            data: {
              isPublished: true,
              title: "Дизайн проекта",
              author: { name: "Автор" },
              id: 1,
              url: "https://vc.ru/example",
              blocks: [],
            },
          },
        ],
      },
    });
  if (u.hostname === "mastodon.social")
    return Response.json({
      accounts: [
        {
          id: 2,
          display_name: "Дизайн",
          acct: "design",
          note: "<b>Студия</b>",
        },
      ],
    });
  if (u.hostname === "public.api.bsky.app")
    return Response.json({
      actors: [
        {
          handle: "design.test",
          displayName: "Дизайн",
          did: "did:test",
          description: "Бюро",
        },
      ],
    });
  throw Error("unexpected host");
};
await click("nav button", "Поиск клиентов");
await wait();
assert.equal(all(".lead").length, 5, errors.join(" "));
assert.equal(all(".lead .demand").length, 2);
await click(".radar-controls .primary");
assert.equal(all(".watch").length, 1);
await click(".radar-tabs button", "Входящие");
assert.equal(all(".lead").length, 5);
await click(".lead-tools .outline");
assert.equal(pick("input[name=name]").value, "Ищу дизайнера проекта");
await press("Создать");
assert.equal(all(".lead").length, 4);
assert.match((await snapshot()).clients[0].socialUrl, /^https:\/\/t.me\//);
await click(".refresh");
assert.equal(all(".lead").length, 4);
await click(".radar-tabs button", "Мониторинг");
await click('[title="Приостановить"]');
const searchData = async () => await (await call("/api/radar")).json();
assert.equal((await searchData()).watches[0].active, false);
await click('[title="Возобновить"]');
sample = 2;
const post = (body) => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});
const tick = await (await call("/api/radar/tick", post({}))).json();
assert.equal(tick.added, 2);
assert.equal((await searchData()).leads.length, 7);
assert.equal(
  (await (await call("/api/radar/tick")).json()).at,
  tick.at,
);
assert.equal((await call("/api/radar", {}, null)).status, 401);
assert.equal(
  (
    await call(
      "/api/radar",
      post({
        action: "search",
        input: { q: "дизайн", sources: ["tg"], channels: "../../notallowed" },
      }),
    )
  ).status,
  400,
);
await click('[title="Удалить запрос"]');
await click("button", "Удалить запрос");
assert.equal((await searchData()).watches.length, 0);
const testNiches = pick("#niche");
assert.equal(testNiches.options.length, 13);
testNiches.value = "Дизайн";
testNiches.dispatchEvent(new w.Event("change", { bubbles: true }));
await wait();
assert.match(pick(".discovery input").value, /веб-дизайн/);
assert.equal(all(".lead").length, 2);
const excludes = await call(
  "/api/radar",
  post({
    action: "search",
    input: {
      q: "дизайнер, зимний сад",
      sources: ["tg"],
      channels: "testchannel",
      exclude: "проекта",
    },
  }),
);
assert.equal((await excludes.json()).results.length, 0);
const tasksBefore = (await snapshot()).tasks.length;
const requestRow = {
  consentVersion:agree.consent,
  id: "a51f6bb0-126f-4565-8931-3a6ca10f3bca",
  topic: "Консультация",
  contact: "example@example.org",
  message: "Нужен сайт",
  name: "Тестовая заявка",
};
assert.equal(
  (await call("/api/intake", post({ action: "list" }), null)).status,
  401,
);
assert.equal(
  (await call("/apply", post({ ...requestRow, consent: false }))).status,
  400,
);
const submitted = await call("/apply", post({ ...requestRow, consent: true }), null);
assert.equal((await call("/apply?form="+code,post({...requestRow,id:crypto.randomUUID(),consent:true}),null)).status,200);
assert.equal((await (await userCall("/api/intake",post({action:"list"}))).json()).newCount,1);
assert.equal((await call("/apply?form=unknown",post(requestRow),null)).status,404);
await emailPost("logout",{},null,userCookie);
assert.equal((await userCall("/api/data")).status,401);
const again=await emailPost("login",reg);
assert.equal(again.status,303);
const authCookie=again.headers.get("set-cookie").split(";")[0];
const center=(action,fields={},origin="https://test.local")=>call("/my-data/"+action,{method:"POST",headers:{origin,cookie:authCookie},body:new URLSearchParams(fields)},null);
assert.equal((await call("/my-data",{},null)).status,401);
assert.match(await (await call("/my-data",{headers:{cookie:authCookie}},null)).text(),/Скачать копию/);
const archive=await (await center("export")).json();
assert.equal(archive.email,reg.email);
assert.equal(archive.requests.length,1);
assert.equal(archive.agreements.length,1);
assert.doesNotMatch(JSON.stringify(archive),/verifier|session|salt/);
const erase={confirm:"erase",password};
assert.equal((await center("delete",erase,"https://other.invalid")).status,403);
assert.equal((await center("delete",{password})).status,400);
assert.equal((await center("delete",{...erase,password:"wrong"})).status,403);
assert.equal((await center("export")).status,200);
assert.equal((await center("delete",erase)).status,200);
assert.equal((await center("export")).status,401);
assert.equal((await call("/apply?form="+code,{},null)).status,404);
assert.equal((await call("/api/data")).status,200);
for(const table of ["forms","workspaces","requests","email_login","acknowledgements","radar"])
  assert.equal(db.prepare("SELECT count(*) AS n FROM "+table+" WHERE owner LIKE 'mail:%'").get().n,0);
assert.equal(submitted.status, 200);
assert.equal(
  (await submitted.json()).ref,
  requestRow.id.slice(0, 8).toUpperCase(),
);
assert.equal(
  (await call("/apply", post({ ...requestRow, consent: true }))).status,
  200,
);
assert.equal(
  (
    await call("/api/intake", post({ action: "list" })).then((r) =>
      r.json(),
    )
  ).newCount,
  1,
);
const formPage = await call("/apply");
assert.match(await formPage.text(), /Оставить заявку/);
await click("nav button", "Заявки");
assert.equal(all(".incoming").length, 1);
assert.ok(pick(".request-form"));
Object.defineProperty(w.crypto, "randomUUID", {
  value: () => "b19f6bb0-126f-4565-8931-3a6ca10f3bca",
});
const entry = pick(".request-form");
entry.elements.namedItem("basis").checked=true;
for (const [field, value] of Object.entries({
  name: "Новая Анна",
  contact: "+79991112233",
  message: "Нужна консультация",
}))
  entry.elements.namedItem(field).value = value;
entry.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
await wait();
assert.equal(all(".incoming").length, 2);
assert.equal(
  (await call("/api/intake", post({ action: "list" })).then((r) => r.json()))
    .newCount,
  2,
);
await click(".incoming button", "В архив");
assert.equal(
  (await call("/api/intake", post({ action: "list" })).then((r) => r.json()))
    .newCount,
  1,
);
await click(".incoming button", "Создать сделку");
await click(".incoming button", "Подтвердить");
assert.equal(
  (
    await call("/api/intake", post({ action: "list", state: "accepted" })).then(
      (r) => r.json(),
    )
  ).items[0].state,
  "accepted",
);
assert.equal(
  (await snapshot()).deals.filter((d) => d.requestId === requestRow.id).length,
  1,
);
assert.ok(
  (await snapshot()).clients.some((c) => c.email === requestRow.contact),
);
assert.equal((await snapshot()).tasks.length, tasksBefore + 1);
assert.ok(pick(".incoming button", "Открыть сделку"));
globalThis.fetch = originalFetch;
console.log("Social discovery, CRM handoff and automation checks passed");
assert.deepEqual(errors, []);
const rights=await call("/rights",{method:"POST",headers:{origin:"https://test.local"},body:new URLSearchParams({contact:"test@example.org",message:"Отзыв согласия"})},null);
assert.match(await rights.text(),/Обращение отправлено/);
assert.equal(db.prepare("SELECT count(*) AS n FROM requests WHERE source='privacy'").get().n,1);
assert.equal(db.prepare("SELECT consent_version FROM requests WHERE source='form'").get().consent_version,agree.consent);
console.log("CRM checks passed");
w.close();
import { parseFile } from "./import.js";
import { seed, stages } from "./data.js";
const clients = parseFile(
  "Компания;Телефон\r\nТест;+71234567890\r\nТест;111",
  "client",
  seed(),
  stages,
);
assert.equal(clients.clients.length, 1);
assert.equal(clients.skipped, 1);
assert.equal(clients.clients[0].phone, "+71234567890");
const deals = parseFile(
  'Сделка;Сумма;Клиент;Срок;Этап\n"Заказ; апрель";1000,25;Тест;02.05.2027;В работе',
  "deal",
  seed(),
  stages,
);
assert.equal(deals.deals[0].amount, 1000.25);
assert.equal(deals.deals[0].stage, 1);
assert.equal(deals.deals[0].due, "2027-05-02");
assert.throws(() =>
  parseFile("Сделка;Сумма;Клиент\nЗаказ;abc;Тест", "deal", seed(), stages),
);
console.log("Import checks passed");
{
const demoPage=await call("/demo");
const demoHTML=await demoPage.text();
assert.match(demoHTML,/name="guest"/);
assert.equal(demoHTML,await (await call("/",{},null)).text());
for(const [response,body] of [[demoPage,demoHTML],[formPage,await (await call("/apply",{},null)).text()]]){
  const hash=createHash("sha256").update(body.match(/<script>([\s\S]+?)<\/script>/)[1]).digest("base64");
  assert.ok(response.headers.get("content-security-policy").includes("sha256-"+hash));
  assert.equal(response.headers.get("x-content-type-options"),"nosniff");
}
const preview=new JSDOM(demoHTML,{url:"https://test.local/demo",runScripts:"outside-only"}).window;
const pageDoc=preview.document, failures=[];
preview.addEventListener("error",event=>failures.push(event.message));
preview.fetch=async()=>{failures.push("Unexpected network request");throw Error()};
preview.scrollTo=()=>{};
preview.structuredClone=structuredClone;
preview.HTMLDialogElement.prototype.showModal=function(){this.open=true};
preview.eval(pageDoc.querySelector("script").textContent);
const press=async(selector,label="")=>{
  const target=[...pageDoc.querySelectorAll(selector)].find(el=>el.textContent.includes(label));
  assert.ok(target,selector+" "+label+" "+failures.join());
  target.click();
  await wait();
};
await wait();
assert.ok(pageDoc.querySelector(".board"));
assert.ok(pageDoc.querySelector(".sales-pulse"));
await press(".pulse-actions button","Прогноз");
assert.equal(pageDoc.querySelectorAll(".forecast-row").length,3);
await press(".close");
await press(".pulse-actions button","Внимание");
assert.ok(pageDoc.querySelector(".attention-row"));
await press(".close");
await press(".saved-trigger");
assert.ok(pageDoc.querySelector(".view-form"));
await press(".close");
await press(".demo-caption button");
assert.equal(pageDoc.querySelectorAll(".incoming").length,2);
await press(".incoming button","Создать сделку");
await press(".incoming button","Подтвердить создание");
await press("aside nav button","Поиск клиентов");
await wait();
assert.equal(pageDoc.querySelectorAll(".lead").length,3);
await press(".lead button","В клиенты");
assert.ok(pageDoc.querySelector("dialog"));
await press(".close");
await press("aside nav button","Сделки");
assert.ok(pageDoc.querySelector(".board").textContent.includes("Стоимость и сроки"));
assert.deepEqual(failures,[]);
preview.close();
for(let i=0;i<9;i++){
  const response=await call("/email/register",{method:"POST",headers:{origin:"https://test.local","cf-connecting-ip":"192.0.2.1"},body:new URLSearchParams({})},null);
  assert.equal(response.status,i===8?429:200);
}
assert.equal((await call("/api/data",{method:"PUT",headers:{"content-type":"application/json",origin:"https://other.invalid"},body:"{}"})).status,403);
console.log("Guest tour, isolation, request limits and browser policies passed");
}
