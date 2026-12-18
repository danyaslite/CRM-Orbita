// Only synthetic records. Each tab starts with a fresh in-memory workspace.
export const demo = !!document.querySelector('meta[name="guest"]');
const rows = [
  ["Анна · Студия Север","Стоимость и сроки","Нужна CRM для пяти менеджеров. Поможете перенести сделки из таблицы?"],
  ["Максим · Линия","Консультация","Хотим видеть все входящие и автоматически ставить задачи после звонка."],
].map(([name,topic,message],i)=>({id:crypto.randomUUID(),name,topic,message,contact:"demo"+i+"@example.org",
  created:Date.now()-(i+1)*900000,state:"new",source:"form"}));
export function demoInbox(data){
  if(data.action==="create"){
    const item={...data,state:"new",source:"crm",created:Date.now()};
    rows.unshift(item);
    return {item,ref:item.id.slice(0,8).toUpperCase()};
  }
  if(data.action==="status"){
    rows.find(r=>r.id===data.id).state=data.state;
    return {ok:true};
  }
  const counts={new:0,accepted:0,archived:0};
  rows.forEach(r=>counts[r.state]++);
  return {counts,items:rows.filter(r=>r.state===data.state),more:false};
}
const radar={rev:0,leads:[],watches:[],last:0};
function examples(input){
  const topic=input.niche||input.q;
  return ["Бюро «Маяк»","Студия «Среда»","Проект «Контур»"].map((author,i)=>({
    id:[topic,i].join("-"),source:input.sources[i%input.sources.length],author,
    title:["Ищем подрядчика","Запрос на оценку","Нужна консультация"][i]+" · "+topic,
    text:["Пришлите примеры работ и стоимость пилотного проекта.","Сравниваем предложения на следующий квартал. Важны сроки запуска.","Ищем команду для долгосрочного сотрудничества."][i],
    intent:true,at:Date.now()-(i+1)*3600000,query:topic
  }));
}
export function demoRadar(action,{input,id}){
  if(action==="search")return {results:examples(input),errors:[],checked:Date.now()};
  if(action==="save"){
    const hits=examples(input);
    radar.watches.unshift({...input,id:crypto.randomUUID(),active:true,checked:Date.now(),added:hits.length,errors:[]});
    radar.leads=[...hits,...radar.leads.filter(x=>!hits.some(h=>h.id===x.id))];
  }
  if(action==="toggle")radar.watches=radar.watches.map(w=>w.id===id?{...w,active:!w.active}:w);
  if(action==="remove")radar.watches=radar.watches.filter(w=>w.id!==id);
  if(action==="dismiss")radar.leads=radar.leads.filter(x=>x.id!==id);
  if(action==="refresh"||action==="save")radar.last=Date.now();
  radar.rev++;
  return structuredClone(radar);
}
