import { accepted,record } from "./legal.js";
import { entry } from "./entry.js";
const enc = new TextEncoder();
const hex = data => Array.from(new Uint8Array(data), b => b.toString(16).padStart(2,"0")).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const digest = async s => hex(await crypto.subtle.digest("SHA-256",enc.encode(s)));
const cookie = "__Host-orbita";
const token = req => req.headers.get("cookie")?.match(/(?:^|;\s*)__Host-orbita=([a-f0-9]{64})(?:;|$)/)?.[1];
const lifetime = 60*60*24*7;
export async function derive(password,salt){
  let bytes = enc.encode(password);
  // Keep each Web Crypto call within the Workers iteration limit.
  for(let i=0;i<6;i++){
    const key = await crypto.subtle.importKey("raw",bytes,"PBKDF2",false,["deriveBits"]);
    bytes = await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:enc.encode(salt+"."+i),iterations:100000},key,256);
  }
  return hex(bytes);
}
function redirect(location, value=""){
  return new Response(null,{status:303,headers:{location,"cache-control":"no-store",
    "set-cookie":cookie+"="+value+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+(value?lifetime:0)}});
}
export async function active(req,db){
  const value=token(req);
  if(!value) return null;
  return (await db.prepare("SELECT owner FROM email_login WHERE session=? AND expires>?")
    .bind(await digest(value),Date.now()).first())?.owner;
}
export async function emailRoute(req,db,owner,visitor,reservedEmailDigest){
  const url=new URL(req.url);
  const setup=url.pathname==="/email/setup";
  const back=["/social","/requests"].includes(url.searchParams.get("next"))?url.searchParams.get("next"):"/";
  const personal=setup && !visitor && owner?.startsWith("mail:");
  const existing=personal?await db.prepare("SELECT email,salt,verifier FROM email_login WHERE owner=?").bind(owner).first():null;
  const email=existing?.email||req.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  if(setup && !visitor && !existing) return entry("/email/setup",false);
  if(setup && !email) return entry("/",false,"Не удалось получить почту владельца. Войдите через ChatGPT ещё раз.");
  if(setup && req.method==="GET") return entry("/",false,"",email,false,!!existing);
  if(req.method!=="POST" || req.headers.get("origin")!==url.origin ||
    !req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) return new Response(null,{status:403});
  if(url.pathname==="/email/logout"){
    const value=token(req);
    if(value) await db.prepare("UPDATE email_login SET session=NULL,expires=NULL WHERE session=?").bind(await digest(value)).run();
    return redirect(visitor?"/signout-with-chatgpt?return_to=%2F":"/");
  }
  if(Number(req.headers.get("content-length"))>4096) return new Response(null,{status:413});
  const form=new URLSearchParams(await req.text());
  const password=form.get("password")||"";
  const address=form.get("email")?.trim().toLowerCase()||"";
  if(url.pathname==="/email/register"){
    const invalid=message=>entry("/register",false,message);
    if(visitor) return redirect("/");
    if(!accepted(form))return invalid("Прочитайте условия и отдельно подтвердите согласие на обработку данных.");
    if(address.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))
      return invalid("Проверьте адрес электронной почты.");
    if(password.length<12 || password.length>128 || password!==form.get("confirm"))
      return invalid("Введите одинаковые пароли от 12 до 128 символов.");
    const duplicate="Адрес недоступен. Попробуйте войти или укажите другую почту.";
    if(reservedEmailDigest && await digest(address)===reservedEmailDigest) return invalid(duplicate);
    const salt=random(),value=random();
    const account="mail:"+crypto.randomUUID();
    const result=await db.prepare("INSERT OR IGNORE INTO email_login(owner,email,salt,verifier,session,expires) VALUES(?,?,?,?,?,?)")
      .bind(account,address,salt,await derive(password,salt),await digest(value),Date.now()+lifetime*1000).run();
    if(result.meta.changes)await record(db,account,"register");
    return result.meta.changes?redirect(back,value):invalid(duplicate);
  }
  if(setup){
    if(existing && await derive(form.get("current")||"",existing.salt)!==existing.verifier)
      return entry("/",false,"Проверьте текущий пароль.",email,false,true);
    if(password.length<12 || password.length>128 || password!==form.get("confirm"))
      return entry("/",false,"Введите одинаковые пароли от 12 до 128 символов.",email,false,!!existing);
    const salt=random();
    const result=await db.prepare("INSERT OR IGNORE INTO email_login(owner,email,salt,verifier) VALUES(?,?,?,?) ON CONFLICT(owner) DO UPDATE SET salt=excluded.salt,verifier=excluded.verifier,session=NULL,expires=NULL,attempts=0,deadline=0 WHERE email_login.email=excluded.email")
      .bind(owner,email,salt,await derive(password,salt)).run();
    if(!result.meta.changes) return entry("/",false,"Этот адрес уже связан с другой учётной записью.",email);
    return redirect(existing?"/":"/email/ready");
  }
  if(visitor) return redirect(back);
  const now=Date.now();
  const row=await db.prepare("UPDATE email_login SET attempts=CASE WHEN deadline<=? THEN 1 ELSE attempts+1 END, deadline=CASE WHEN deadline<=? THEN ? ELSE deadline END WHERE email=? AND (deadline<=? OR attempts<8) RETURNING owner,email,salt,verifier")
    .bind(now,now,now+600000,address,now).first();
  const fail=()=>entry(back,false,"Проверьте почту и пароль. После 8 попыток подождите 10 минут.");
  if(!row || password.length>128) return fail();
  const guess=await derive(password,row.salt);
  let diff=0;
  for(let i=0;i<64;i++) diff|=guess.charCodeAt(i)^row.verifier.charCodeAt(i);
  if(diff || form.get("email")?.trim().toLowerCase()!==row.email) return fail();
  const value=random();
  const saved=await db.prepare("UPDATE email_login SET session=?,expires=?,attempts=0,deadline=0 WHERE owner=? AND salt=?")
    .bind(await digest(value),Date.now()+lifetime*1000,row.owner,row.salt).run();
  return saved.meta.changes?redirect(back,value):fail();
}
