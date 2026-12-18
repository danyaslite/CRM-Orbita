import fs from "node:fs";
import { html } from "./build.mjs";
import { legal } from "./legal.js";

const dir="site";
fs.rmSync(dir,{recursive:true,force:true});
fs.mkdirSync(dir,{recursive:true});
const routes=["apply","privacy","terms","cookies","consent","request-consent","rights"];
const fixLinks=s=>s.replace(/href="\/(apply|privacy|terms|cookies|consent|request-consent|rights)(?:\?[^"]*)?"/g,(_,p)=>'href="./'+p+'.html"')
  .replace(/href="\/"|href='\/'/g,'href="./index.html"');
let preview=html.replace("<head>",'<head><meta name="guest" content="1"><meta name="static-preview" content="1">')
  .replaceAll("url(/latin.woff2)","url(./latin.woff2)")
  .replaceAll("url(/cyrillic.woff2)","url(./cyrillic.woff2)");
const navigation=`<script>
document.addEventListener("click",function(e){
  const a=e.target.closest&&e.target.closest("a[href]");
  if(!a)return;
  const u=new URL(a.getAttribute("href"),location.origin);
  const routes=${JSON.stringify(routes)};
  const key=u.pathname.slice(1);
  if(u.origin===location.origin&&routes.includes(key)){
    a.href=new URL("./"+key+".html",location.href).href;
  }else if(u.origin===location.origin&&key===""){a.href=new URL("./index.html",location.href).href;}
},true);
</script>`;
preview=preview.replace("</head>",navigation+"</head>");
fs.writeFileSync(dir+"/index.html",preview);
for(const n of [11,12,32,47,53])fs.copyFileSync("public/"+n+".jpg",dir+"/"+n+".jpg");
for(const s of ["latin","cyrillic"])fs.copyFileSync("node_modules/@fontsource-variable/inter/files/inter-"+s+"-wght-normal.woff2",dir+"/"+s+".woff2");
for(const route of routes.filter(x=>x!=="apply")){
  const res=await legal(new Request("https://example.test/"+route),null,"");
  let page=fixLinks(await res.text());
  if(route==="rights")page=page.replace(/<form[\s\S]*?<\/form>/,'<p>Для отправки обращения требуется серверная версия CRM.</p>');
  fs.writeFileSync(dir+"/"+route+".html",page);
}
fs.writeFileSync(dir+"/apply.html",`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Заявка · Орбита CRM</title>
<style>html{color-scheme:dark;background:#141618;color:#e7e9ec;font:16px/1.6 system-ui}body{max-width:620px;margin:12vh auto;padding:24px}a{color:#b9c9d6}</style>
<a href="./index.html">Орбита CRM</a><h1>Форма заявки</h1><p>В демонстрационной версии заявки доступны внутри CRM. Для приёма реальных обращений подключите серверную версию.</p><a href="./index.html#requests">Открыть демо</a></html>`);
fs.writeFileSync(dir+"/.nojekyll","");
