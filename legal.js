export const version="2026-12-16.1";
const link=(path,title)=>`<a href="/${path}" target="_blank" rel="noopener">${title}</a>`;
export const links=[link("privacy","Конфиденциальность"),link("terms","Условия"),link("cookies","Cookie"),link("rights","Обращение")].join(" · ");
export const checks=`<label class="legal-check"><input type="checkbox" name="terms" value="${version}" required><span>Принимаю ${link("terms","пользовательское соглашение")}</span></label>
<label class="legal-check"><input type="checkbox" name="consent" value="${version}" required><span>Даю ${link("consent","согласие на обработку персональных данных")} для работы аккаунта</span></label>`;
export const accepted=f=>f.get("terms")===version&&f.get("consent")===version;
export const record=(db,owner,channel)=>db.prepare("INSERT OR IGNORE INTO acknowledgements(id,owner,version,channel,accepted) VALUES(?,?,?,?,?)").bind(owner+"/"+version,owner,version,channel,Date.now()).run();
const pages={
  privacy:["Политика обработки персональных данных",`
  <p>Для защиты от массовых запросов сервис при наличии IP-адреса от хостинга сохраняет хеш адреса, маршрута и десятиминутного интервала вместе со счётчиком. Истёкшие записи удаляются при создании следующего счётчика.</p>
  <h2>Кто работает с данными</h2><p>Администратор «Орбиты CRM» обеспечивает регистрацию и работу сервиса. Владелец конкретной рабочей области определяет, для чего использует сведения о клиентах и заявки. Уточните у отправителя ссылки, кому принадлежит форма. Если получатель неизвестен, не передавайте личные сведения.</p>
  <h2>Какие данные и зачем</h2><p>Для создания аккаунта, входа и защиты от подбора пароля используются адрес электронной почты, идентификатор, соль и результат хеширования пароля, сведения о сеансе и счётчик попыток. При внешнем входе платформа передаёт идентификатор, а при настройке пароля также используется адрес почты. Фиксируются дата, способ и редакция принятых документов.</p>
  <p>Для ведения сделок пользователь сохраняет контакты, заметки, задачи, историю действий, файлы импорта в виде записей и результаты поиска. Владелец формы получает имя, контакт, тему и сообщение для обработки заявки. Не передавайте паспортные данные, пароли, медицинские сведения и данные карт.</p>
  <h2>Обработка и получатели</h2><p>Сервис собирает, записывает, систематизирует, хранит, использует, уточняет и удаляет сведения. Основания зависят от цели — согласие, заключение или исполнение договора либо обязанность по закону. Данные не предназначены для открытой публикации. При выгрузке копию контролирует пользователь.</p>
  <p>Серверная версия использует базу Cloudflare D1. Хостинг обрабатывает сетевые данные, включая IP-адрес. Размещение баз в России не подтверждено. Возможна обработка за рубежом. При поиске фразы передаются выбранным площадкам — Telegram, Habr, Хабр Карьера, vc.ru, DTF, Bluesky, Mastodon или Freelancer. Не вводите личные данные в поисковые запросы.</p>
  <h2>Сроки и защита</h2><p>Сеанс по почте действует до семи дней. Данные рабочей области нужны на время работы аккаунта, заявки — до завершения обращения. При прекращении цели или отзыве согласия данные подлежат удалению или обезличиванию, если отсутствует другое законное основание. Автоматическая очистка заявок не настроена. Архивирование не удаляет запись. Доступ разграничен по аккаунтам, пароль хранится в виде хеша.</p>`],
  terms:["Пользовательское соглашение",`
  <p>«Орбита CRM» позволяет вести клиентскую базу, сделки и задачи, принимать заявки и искать публичные упоминания. Гостевой режим показывает примеры и не сохраняет изменения в CRM.</p>
  <h2>Аккаунт</h2><p>Используйте свою почту и отдельный пароль. Не передавайте доступ другим лицам. При подозрении на чужой вход смените пароль и сообщите администратору. Регистрация по почте и внешний вход могут создать разные рабочие области.</p>
  <h2>Сведения о клиентах</h2><p>Добавляйте только необходимые данные при наличии законного основания. Сообщите клиенту, кто получает его сведения, зачем и на какой срок. Соблюдайте права субъектов, ограничивайте доступ к выгрузкам и удаляйте ненужные записи. Для обработки по поручению оформите необходимые договоры до загрузки реальных данных.</p>
  <p>Запрещены спам, незаконный сбор или распространение данных, обход ограничений доступа и нарушение правил площадок. Публичный профиль не означает согласия на рекламу. Проверяйте результаты поиска перед использованием.</p>
  <p>Можно прекратить использование сервиса и запросить удаление аккаунта. Новые редакции публикуются на сайте. Обязательные права пользователей по закону сохраняются.</p>`],
  cookies:["Cookie и сеансы",`<p>Для входа по почте используется технический файл __Host-orbita со случайным идентификатором. Он передаётся по HTTPS, недоступен скриптам и действует до семи дней. Выход завершает сеанс. Удалить cookie можно в настройках браузера. Без него вход по паролю не сохранится.</p><p>В коде CRM нет рекламных пикселей и сторонней веб-аналитики. Платформа размещения и внешние сервисы входа могут использовать собственные cookie по своим правилам.</p>`],
  consent:["Согласие на обработку данных аккаунта",`<p>Я разрешаю администратору «Орбиты CRM» обрабатывать мой адрес почты, идентификатор аккаунта, хеш пароля и соль, сведения о входах, сеансах и принятии документов для регистрации, защиты аккаунта и предоставления доступа к CRM.</p>`],
  "request-consent":["Согласие на обработку заявки",`<p>Я разрешаю владельцу рабочей области, предоставившему ссылку на форму, с помощью «Орбиты CRM» обработать мои имя, контакт, тему, текст, номер и дату заявки, а также отметку о согласии, чтобы рассмотреть обращение и связаться со мной по указанному контакту.</p>`]
};
const rights=`<h2>Ваши права</h2><p>Можно запросить сведения об обработке, исправление, ограничение или удаление данных, отозвать согласие и обратиться в надзорный орган или суд. ${link("rights","Написать администратору сервиса")}. По заявке также обратитесь к владельцу формы.</p>`;
export function page(title,body,status=200){
  return new Response(`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Орбита</title><style>
  :root{color-scheme:dark;background:#141618}body{margin:0 auto;padding:32px 6%;max-width:720px;color:#e7e9ec;font:16px/1.6 system-ui}a{color:#b9c9d6}h1{font-size:clamp(26px,5vw,37px);line-height:1.15}h2{font-size:21px;margin:28px 0 6px}footer{margin-top:32px;padding:18px 0;border-top:1px solid #303338}label{display:block;margin:18px 0}input:not([type=checkbox]),textarea,select,button{box-sizing:border-box;display:block;width:100%;padding:13px;font:inherit;background:#1c1e21;color:#e7e9ec;border:1px solid #383c42;border-radius:12px}button{background:#d6dce2;color:#171a1d;cursor:pointer}input[type=checkbox]{width:19px;height:19px;vertical-align:middle;margin-right:10px}</style>
  <a href="/">Орбита CRM</a><h1>${title}</h1><small>Редакция ${version}</small>${body}<footer>${links}</footer></html>`,{status,headers:{"content-type":"text/html;charset=utf-8","cache-control":"no-store","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"}});
}
export async function legal(req,db,primary){
  const u=new URL(req.url), key=u.pathname.slice(1);
  if(Object.hasOwn(pages,key)){
    const [title,body]=pages[key];
    return page(title,body+(key.endsWith("consent")?`<p>Разрешаю автоматизированные и ручные сбор, запись, хранение, уточнение, использование, предоставление техническим исполнителям, блокирование и удаление этих данных. Для хранения серверных данных используется Cloudflare D1. Согласие действует до ${key==="consent"?"закрытия аккаунта":"завершения обращения"} или отзыва. Оно не распространяется на рекламу и публикацию сведений.</p>`:"")+rights);
  }
  if(key!=="rights")return null;
  if(req.method==="GET")return page("Обращение по личным данным",`<p>Запрос получит администратор «Орбиты». Укажите адрес для ответа и при необходимости номер заявки. Не отправляйте документы и пароли. Данные используются для рассмотрения запроса и проверки ваших прав.</p><form method="post"><label>Электронная почта<input type="email" name="contact" maxlength="160" required></label><label>Что нужно сделать?<textarea name="message" rows="5" required maxlength="1200" placeholder="Например, отозвать согласие или удалить аккаунт"></textarea></label><button>Отправить обращение</button></form>`);
  if(req.method!=="POST"||req.headers.get("origin")!==u.origin||!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||Number(req.headers.get("content-length"))>6400)return new Response(null,{status:403});
  const f=new URLSearchParams(await req.text()),contact=f.get("contact")?.trim(),message=f.get("message")?.trim();
  if(!contact||!/^[^\s@?#]+@[^\s@?#]+\.[^\s@?#]+$/.test(contact)||contact.length>160||!message||message.length>1200)return page("Проверьте данные",link("rights","Вернуться к форме"),400);
  const id=crypto.randomUUID();
  await db.prepare("INSERT INTO requests(id,owner,created,name,contact,topic,message,source) VALUES(?,?,?,?,?,?,?,?)").bind(id,primary,Date.now(),"Запрос о персональных данных",contact,"Права субъекта",message,"privacy").run();
  return page("Обращение отправлено","<p>Номер обращения "+id.slice(0,8)+". Запрос будет рассмотрен вручную.</p>");
}
export async function gate(req,db,owner,channel){
  if(await db.prepare("SELECT id FROM acknowledgements WHERE id=?").bind(owner+"/"+version).first())return null;
  const u=new URL(req.url);
  if(u.pathname==="/accept"&&req.method==="POST"&&req.headers.get("origin")===u.origin&&req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")&&accepted(new URLSearchParams(await req.text()))){
    await record(db,owner,channel);
    return new Response(null,{status:303,headers:{location:"/"}});
  }
  if(u.pathname.startsWith("/api/"))return Response.json({error:"Откройте CRM и ознакомьтесь с условиями."},{status:403});
  return page("Условия работы в Орбите",`<p>Перед открытием рабочей области ознакомьтесь с ${link("privacy","политикой обработки данных")}.</p><form method="post" action="/accept">${checks}<button>Продолжить</button></form><form method="post" action="/email/logout"><p><button>Выйти</button></p></form>`);
}
