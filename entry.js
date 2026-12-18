import {checks,links} from "./legal.js";
export function entry(path, denied, error="", email="", ready=false, change=false) {
  const back = encodeURIComponent(["/requests","/social","/email/setup"].includes(path) ? path : "/");
  const address=email.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const register=path==="/register";
  const setup=path==="/email/setup";
  return new Response(`<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Орбита CRM · Вход</title><style>
@font-face{font-family:Inter;src:url(/cyrillic.woff2)}@font-face{font-family:Inter;src:url(/latin.woff2);unicode-range:U+0000-00FF}
*{box-sizing:border-box}body{margin:0;display:grid;grid-template-columns:1fr 1fr;min-height:100dvh;color:#1a322c;font:16px/1.5 Inter,Arial,sans-serif}
aside{position:relative;overflow:hidden;background:radial-gradient(ellipse at 75% 85%,#93d4c2,#52ba9e 48%,#245a4b);color:white;padding:clamp(28px,5vw,84px)}
strong{display:flex;align-items:center;gap:12px;font-size:23px;letter-spacing:-.05em}
i{width:28px;height:28px;border:6px solid;border-radius:100%;transform:rotate(-30deg);position:relative}
i:after{content:"";position:absolute;inset:4px -13px;border:1.6px solid;border-radius:100%}
svg{position:absolute;width:115%;left:-8%;top:52%;transform:translateY(-50%)}
main{align-self:center;justify-self:center;width:min(380px,84%);padding:48px 0}
h1{font-size:clamp(30px,3vw,42px);letter-spacing:-.055em;line-height:1.14;margin:0 0 16px}
p,small{color:#5c7e75}p{margin:0 0 32px}a{color:#50b99d;text-decoration:none}
.login{display:flex;align-items:center;justify-content:center;gap:12px;color:white;background:#5bbea3;border-radius:15px;min-height:56px;font-weight:600;box-shadow:0 6px 16px #52b99d2b}
.login:hover{background:#43a88d}small{display:block;font-size:14px;margin:17px 0 38px}
footer{border-top:1px solid #eaeeec;padding-top:24px;font-size:15px}
@media(max-width:760px){body{display:block}aside{height:clamp(145px,29dvh,290px);padding-top:max(24px,env(safe-area-inset-top))}svg{width:min(90%,420px);left:27%;top:67%}main{margin:auto;padding:36px 0 max(30px,env(safe-area-inset-bottom))}strong{font-size:20px}}
label{display:block;font-size:14px;font-weight:600;margin:14px 0}
input{display:block;width:100%;margin-top:6px;border:1px solid #d3e0db;border-radius:12px;padding:14px;font:400 16px Inter,Arial;color:inherit}
input:focus{outline:3px solid #ecf1ef;border-color:#5bbea3}
button.login{border:0;width:100%;font-size:16px;cursor:pointer;margin:20px 0}
.alt{display:block;text-align:center;padding:12px;border:1px solid #d3e0db;border-radius:14px}
[role=alert]{color:#a12733;font-size:14px;margin:12px 0}
main small{margin:18px 0 24px}main p{margin:10px 0 18px;overflow-wrap:anywhere}
nav{display:flex;padding:4px;border-radius:14px;background:#f3f6f5;margin:20px 0}
nav a{flex:1;text-align:center;padding:10px;font-weight:600;font-size:15px;color:#56766e}
nav a[aria-current]{background:white;color:#51ba9e;border-radius:11px;box-shadow:0 2px 6px #255a4c12}
.or{display:flex;align-items:center;gap:14px;color:#5c7e75;font-size:14px;margin-bottom:16px}
.or:before,.or:after{content:"";flex:1;height:1px;background:#e3e9e6}
small a{display:block;margin-top:12px}
@media(max-width:760px){aside{height:115px}main{padding-top:22px;width:89%}nav{margin:14px 0}main p{font-size:14px}}
@media(max-width:500px){aside{display:none}main{padding-top:28px}h1{font-size:25px}main small{margin-bottom:4px}}
.legal-check{display:flex;align-items:flex-start;gap:10px;font-weight:400}.legal-check input{flex:none;width:19px;height:19px;margin:1px 0;accent-color:#5bbea3}
:root{color-scheme:dark}
body{background:#141618;color:#e7e9ec}
aside{background:#1c1e21;color:#e7e9ec;border-right:1px solid #303338}
aside svg{display:none}
p,small,.or{color:#a2a7af}
a{color:#b9c9d6}
.login,.login:hover{background:#d6dce2;color:#171a1d;box-shadow:none}
input{background:#1c1e21;border-color:#383c42;color:#e7e9ec}
input:focus{outline:2px solid #aebfce;border-color:#aebfce}
nav{background:#222529}nav a{color:#a2a7af}nav a[aria-current]{background:#30363d;color:#e7e9ec;box-shadow:none}
footer,.alt{border-color:#303338}.or:before,.or:after{background:#303338}
.legal-check input{accent-color:#b9c9d6}[role=alert]{color:#e498a1}
</style></head><body><aside><strong><i></i>Орбита CRM</strong></aside>
<main><h1>${ready?"Пароль сохранён":email?"Изменить пароль":register?"Создать аккаунт":"Вход в Орбиту"}</h1>
${error?`<p role="alert">${error}</p>`:""}
${ready?'<a class="login" href="/">Открыть CRM</a>':
`${email?"":'<nav><a href="/login" '+(!register?'aria-current="page"':'')+'>Вход</a><a href="/register" '+(register?'aria-current="page"':'')+'>Регистрация</a></nav>'}
<form method="post" target="_top" action="${email?"/email/setup":register?"/email/register":"/email/login?next="+back}">
${email?`<p>Почта · ${address}</p>`:'<label>Электронная почта<input type="email" name="email" maxlength="254" autocomplete="username" required placeholder="name@example.com"></label>'}
${change?'<label>Текущий пароль<input type="password" name="current" autocomplete="current-password" maxlength="128" required></label>':""}
<label>Пароль<input name="password" type="password" autocomplete="${email||register?"new":"current"}-password" required minlength="12" maxlength="128" placeholder="От 12 символов"></label>
${email||register?'<label>Повторите пароль<input name="confirm" type="password" autocomplete="new-password" required minlength="12" maxlength="128"></label>':""}
${register?checks:""}<button class="login">${email?"Сохранить пароль":register?"Создать аккаунт":"Войти по почте"}</button></form>
${email?'<a href="/">Назад в CRM</a>':""}`}
<small>${links}</small><footer>Вы клиент? <a target="_top" href="/apply">Оставить заявку</a></footer></main></body></html>`,{headers:{"content-type":"text/html;charset=utf-8","cache-control":"private, no-store","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'"}});
}
