const quotas = new Map([
  ["/email/register",8],["/email/login",30],["/email/setup",15],
  ["/rights",8],["/apply",20],["/api/radar",50],["/api/radar/tick",10],
  ["/my-data/delete",10],["/my-data/export",10]
]);
const interval=600000;
async function limit(db,path,ip){
  const now=Date.now(),until=now-now%interval+interval;
  const key=await crypto.subtle.digest("SHA-256",new TextEncoder().encode([path,ip,until].join("|")));
  const bucket=btoa(String.fromCharCode(...new Uint8Array(key)));
  const row=await db.prepare("INSERT INTO quotas(bucket,hits,until) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits<? RETURNING hits")
    .bind(bucket,until,quotas.get(path)).first();
  if(row?.hits===1)await db.prepare("DELETE FROM quotas WHERE until<=?").bind(now).run();
  return row?0:Math.ceil((until-now)/1000);
}
function error(status,message,headers={}){
  return Response.json({error:message},{status,headers:{"cache-control":"no-store",...headers}});
}
async function processRequest(req,env,route){
  const url=new URL(req.url),path=url.pathname;
  if(!["GET","HEAD","POST","PUT"].includes(req.method))return error(405,"Метод не поддерживается");
  if(req.method==="POST"||req.method==="PUT"){
    const origin=req.headers.get("origin");
    if((origin&&origin!==url.origin)||req.headers.get("sec-fetch-site")==="cross-site")
      return error(403,"Откройте форму на сайте Орбиты.");
    const max=path==="/api/data"?1850000:32768;
    if(Number(req.headers.get("content-length"))>max)return error(413,"Слишком большой запрос.");
    const ip=req.headers.get("cf-connecting-ip");
    if(ip&&quotas.has(path)){
      const delay=await limit(env.DB,path,ip);
      if(delay)return error(429,"Слишком много попыток. Повторите через несколько минут.",{"retry-after":String(delay)});
    }
    if(req.body){
      const reader=req.body.getReader(),chunks=[];
      let total=0;
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        total+=value.byteLength;
        if(total>max){reader.cancel();return error(413,"Слишком большой запрос.")}
        chunks.push(value);
      }
      const data=new Uint8Array(total);
      let pos=0;
      for(const chunk of chunks){data.set(chunk,pos);pos+=chunk.byteLength}
      req=new Request(req.url,{method:req.method,headers:req.headers,body:data});
    }
  }
  return route(req,env);
}
export async function protect(req,env,route,scripts){
  let res;
  try{res=await processRequest(req,env,route)}
  catch(e){
    res=e instanceof SyntaxError?error(400,"Проверьте формат данных."):error(500,"Не удалось обработать запрос. Попробуйте позже.");
  }
  const h=res.headers;
  h.set("x-content-type-options","nosniff");
  h.set("referrer-policy","no-referrer");
  h.set("permissions-policy","camera=(), microphone=(), geolocation=(), payment=()");
  if(!h.has("content-security-policy")){
    const embedded=new URL(req.url).pathname==="/apply"||new URL(req.url).searchParams.get("embed")==="1";
    h.set("content-security-policy",`default-src 'none'; script-src ${scripts}; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'${embedded?" https://danyaslite.github.io":""}; form-action 'self'; object-src 'none'; base-uri 'none'`);
  }
  if(req.method==="HEAD")return new Response(null,{status:res.status,headers:h});
  return res;
}
