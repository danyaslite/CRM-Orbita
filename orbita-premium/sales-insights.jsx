import React, { useState } from "react";
import { ArrowDownRight, ArrowUpRight, CircleAlert, SlidersHorizontal, Target, TrendingUp } from "lucide-react";
import { rub } from "./data.js";
import { salesForecast, attentionQueue, weightsOf } from "./sales-insights.js";

function OrbitArt() {
  return <svg className="insight-art" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="orb-sphere" cx=".28" cy=".2" r=".83">
        <stop stopColor="#f4e3ff"/><stop offset=".24" stopColor="#b99bff"/>
        <stop offset=".58" stopColor="#7253d3"/><stop offset="1" stopColor="#32265e"/>
      </radialGradient>
      <linearGradient id="orb-line"><stop stopColor="#c6a9ff" stopOpacity=".1"/><stop offset=".55" stopColor="#decaff"/><stop offset="1" stopColor="#69ddc1" stopOpacity=".4"/></linearGradient>
    </defs>
    <g transform="translate(185 90) rotate(-23)" fill="none" stroke="url(#orb-line)">
      {[0,1,2,3,4].map(i=><ellipse key={i} rx={68+i*22} ry={23+i*10} strokeWidth={i===2?1.5:.8} opacity={.9-i*.1}/>)}
      <circle r="43" fill="url(#orb-sphere)" stroke="none"/>
      <path d="M-112 0a112 43 0 0 0 224 0" strokeWidth="1.5"/>
      <circle cx="91" cy="-25" r="4" fill="#79e3cc" stroke="none"/>
      <circle cx="-128" cy="27" r="2.5" fill="#e1caff" stroke="none"/>
    </g>
  </svg>;
}
export function SalesPulse({ deals, tasks, weights, today, onForecast, onAttention }) {
  const forecast = salesForecast(deals, weights);
  const queue = attentionQueue(deals, tasks, today);
  return <section className="sales-pulse" aria-label="Пульс продаж">
    <div className="pulse-copy">
      <div className="pulse-kicker"><span className="pulse-light"/> ПУЛЬС ПРОДАЖ</div>
      <h2>Прогноз воронки</h2>
      <div className="pulse-numbers"><strong>{rub(Math.round(forecast.weighted))}</strong><span>взвешенный прогноз</span></div>
    </div>
    <div className="pulse-actions">
      <button onClick={onForecast}><TrendingUp size={17}/> Прогноз</button>
      <button onClick={onAttention}><CircleAlert size={17}/> Внимание <b>{queue.length}</b></button>
    </div>
    <OrbitArt/>
  </section>;
}
export function ForecastPanel({ deals, weights, save, busy, stages, onStage }) {
  const [values, setValues] = useState(()=>weightsOf(weights));
  const forecast = salesForecast(deals, values);
  return <div className="insight-panel">
    <div className="insight-icon"><Target/></div>
    <h2>Прогноз продаж</h2>
    <p>Открытые сделки с учётом вероятности закрытия на каждом этапе.</p>
    <div className="forecast-total"><small>Взвешенная сумма</small><strong>{rub(Math.round(forecast.weighted))}</strong><span>Из {rub(forecast.total)} · {forecast.count} сделок</span></div>
    <h3><SlidersHorizontal size={17}/> Вероятность закрытия</h3>
    {forecast.groups.map(g=><div className="forecast-row" key={g.stage}>
      <button className="forecast-stage" onClick={()=>onStage(g.stage)}>{stages[g.stage]} <ArrowUpRight size={15}/></button>
      <small>{g.count} сделок · {rub(g.total)}</small>
      <label><input type="range" min="0" max="100" step="5" value={g.weight} aria-label={"Вероятность: "+stages[g.stage]} onChange={e=>setValues(v=>v.map((n,i)=>i===g.stage?+e.target.value:n))}/><b>{g.weight}%</b></label>
    </div>)}
    <button className="primary" disabled={busy} onClick={()=>save(values)}>Сохранить вероятности</button>
  </div>;
}
export function AttentionPanel({ deals, tasks, today, client, onDeal }) {
  const queue = attentionQueue(deals, tasks, today);
  return <div className="insight-panel">
    <div className="insight-icon"><CircleAlert/></div>
    <h2>Требуют внимания</h2>
    <p>Открытые сделки с просрочкой, задачей на сегодня или без следующего шага.</p>
    {queue.length ? queue.map(({deal,reason})=><button className="attention-row" key={deal.id} onClick={()=>onDeal(deal)}>
      <span><b>{deal.name}</b><small>{client(deal.client)?.name} · {reason}</small></span><strong>{rub(deal.amount)}</strong><ArrowUpRight size={16}/>
    </button>) : <div className="forecast-total">Срочных действий нет</div>}
  </div>;
}

export function SavedViews({ views = [], filter, save, apply, remove, busy }) {
  const [name,setName] = useState("");
  return <div className="insight-panel">
    <div className="insight-icon"><SlidersHorizontal/></div>
    <h2>Сохранённые представления</h2>
    <p>Сохраните текущие фильтры воронки для быстрого возврата к ним.</p>
    <form className="view-form" onSubmit={async e=>{
      e.preventDefault();
      if(name.trim()) await save(name.trim(),()=>setName(""));
    }}>
      <label>Название представления<input value={name} onChange={e=>setName(e.target.value)} maxLength={60} required placeholder="Например, мои переговоры"/></label>
      <button className="primary" disabled={busy || !name.trim()}>Сохранить текущие фильтры</button>
    </form>
    {views.length ? views.map(v=><div className="saved-view" key={v.id}>
      <button onClick={()=>apply(v.filter)}><b>{v.name}</b><ArrowUpRight size={16}/></button>
      <button className="link" disabled={busy} onClick={()=>remove(v.id)}>Удалить</button>
    </div>) : <small>Пока нет сохранённых представлений.</small>}
  </div>;
}
