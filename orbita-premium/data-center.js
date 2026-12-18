import {page} from "./legal.js";
import {derive} from "./email.js";

const requestLink='<a href="/rights">Отозвать согласие или отправить запрос администратору</a>';
const back='<a href="/my-data">Вернуться к управлению данными</a>';
export async function dataCenter(req,db,owner){
  const url=new URL(req.url);
  if(!owner)return page("Мои данные",'<p><a href="/login">Войдите</a>, чтобы управлять данными аккаунта.</p>'+requestLink,401);
  const personal=owner.startsWith("mail:");
  if(url.pathname==="/my-data" && req.method==="GET"){
    const records=await db.prepare("SELECT version,accepted,channel FROM acknowledgements WHERE owner=? ORDER BY accepted DESC").bind(owner).all();
    const history=records.results.map(row=>'<li>'+new Date(row.accepted).toISOString().slice(0,16).replace("T"," ")+' UTC · редакция '+row.version.replace(/[^0-9.-]/g,"")+' · '+({register:"регистрация",email:"вход по почте",platform:"внешний вход"}[row.channel]||"аккаунт")+'</li>').join("");
    return page("Мои данные",`
      <h2>Копия рабочей области</h2>
      <p>В файл JSON попадут записи CRM, заявки, результаты поиска и история согласий. Файл может содержать контакты других людей. Храните его в защищённом месте.</p>
      <form method="post" action="/my-data/export"><button>Скачать копию данных</button></form>
      <h2>Принятые условия и согласия</h2><ul>${history||"<li>Нет записей</li>"}</ul>
      <p>${requestLink}</p>
      <h2>Удаление аккаунта</h2>
      ${personal?`<p>Удалятся аккаунт по почте, история согласий, сделки, контакты, задачи, заявки, поисковые запросы и результаты. Ссылка на форму перестанет работать. Восстановление через CRM невозможно.</p>
      <p>Скачанные копии и сообщения, ранее отправленные другим владельцам форм или администратору, останутся у получателей. По ним направьте отдельный запрос.</p>
      <form method="post" action="/my-data/delete">
        <label>Текущий пароль<input name="password" type="password" autocomplete="current-password" maxlength="128" required></label>
        <label><input type="checkbox" name="confirm" value="erase" required>Понимаю, что все записи этой рабочей области будут удалены безвозвратно</label>
        <button style="background:#ac223b">Удалить аккаунт и записи CRM</button>
      </form>`:'<p>Для основной рабочей области и аккаунтов, связанных с ChatGPT, удаление проходит через <a href="/rights">запрос администратору</a>. Аккаунт ChatGPT при этом сохраняется.</p>'}`);
  }
  if(req.method!=="POST"||req.headers.get("origin")!==url.origin||
    !req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")||
    Number(req.headers.get("content-length"))>4096)return new Response(null,{status:403});
  const query=sql=>db.prepare(sql).bind(owner);
  if(url.pathname==="/my-data/export"){
    const [account,crm,radar,requests,history]=await db.batch([
      query("SELECT email FROM email_login WHERE owner=?"),
      query("SELECT records FROM workspaces WHERE owner=?"),
      query("SELECT state FROM radar WHERE owner=?"),
      query("SELECT id,created,name,contact,topic,message,source,state,consent_version FROM requests WHERE owner=?"),
      query("SELECT version,accepted,channel FROM acknowledgements WHERE owner=?")
    ]);
    return Response.json({exported:new Date().toISOString(),email:account.results[0]?.email??null,
      crm:JSON.parse(crm.results[0]?.records??"null"),radar:JSON.parse(radar.results[0]?.state??"null"),
      requests:requests.results,agreements:history.results},{headers:{"cache-control":"private, no-store","content-disposition":'attachment; filename="orbita-data.json"',"x-content-type-options":"nosniff"}});
  }
  if(!personal||url.pathname!=="/my-data/delete")return new Response(null,{status:403});
  const form=new URLSearchParams(await req.text()),password=form.get("password");
  if(form.get("confirm")!=="erase"||!password||password.length>128)return page("Удаление не подтверждено",back,400);
  const now=Date.now();
  const row=await db.prepare("UPDATE email_login SET attempts=CASE WHEN deadline<=? THEN 1 ELSE attempts+1 END, deadline=CASE WHEN deadline<=? THEN ? ELSE deadline END WHERE owner=? AND (deadline<=? OR attempts<8) RETURNING salt,verifier,session")
    .bind(now,now,now+600000,owner,now).first();
  if(!row||await derive(password,row.salt)!==row.verifier)return page("Удаление не выполнено","<p>Проверьте пароль. После восьми попыток подождите десять минут.</p>"+back,403);
  const results=await db.batch(["forms","requests","workspaces","radar","acknowledgements","email_login"].map(table=>
    db.prepare("DELETE FROM "+table+" WHERE owner=? AND EXISTS(SELECT 1 FROM email_login WHERE owner=? AND session=? AND salt=?)").bind(owner,owner,row.session,row.salt)));
  if(!results.at(-1).meta.changes)return page("Сеанс изменился",back,409);
  const res=page("Аккаунт удалён","<p>Записи рабочей области удалены из активной базы CRM. Вход завершён.</p>");
  res.headers.set("set-cookie","__Host-orbita=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  return res;
}
