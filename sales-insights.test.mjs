import assert from "node:assert/strict";
import { weightsOf, salesForecast, attentionQueue } from "./sales-insights.js";
const deals=[
  {id:"a",stage:0,amount:100,due:"2026-12-17"},
  {id:"b",stage:1,amount:200,due:"2026-12-22"},
  {id:"c",stage:2,amount:400,due:"2026-12-22"},
  {id:"d",stage:3,amount:900},
  {id:"e",stage:4,amount:800},
  {id:"f",stage:0,amount:50,due:"2026-12-22"}
];
assert.deepEqual(weightsOf([-1,101,NaN]),[15,45,75]);
const forecast=salesForecast(deals,[20,50,80]);
assert.equal(forecast.total,750);
assert.equal(forecast.weighted,450);
assert.equal(forecast.count,4);
const tasks=[
  {deal:"b",due:"2026-12-16",time:"12:00"},
  {deal:"c",due:"2026-12-18",time:"12:00"},
  {deal:"f",due:"2026-12-19",done:true}
];
const queue=attentionQueue(deals,tasks,"2026-12-18");
assert.deepEqual(queue.map(x=>x.deal.id),["b","a","f","c"]);
assert.equal(queue[0].reason,"Просрочена задача");
assert.equal(queue[2].reason,"Нет следующей задачи");
console.log("Sales forecast and attention checks passed");
