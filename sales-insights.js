export const defaultWeights = [15, 45, 75];
export function weightsOf(value) {
  return defaultWeights.map((fallback, i) =>
    Number.isFinite(value?.[i]) && value[i] >= 0 && value[i] <= 100
      ? value[i] : fallback
  );
}
export function salesForecast(deals, weights) {
  const probabilities = weightsOf(weights);
  const groups = probabilities.map((weight, stage) => {
    const rows = deals.filter(d => d.stage === stage);
    const total = rows.reduce((n, d) => n + (Number(d.amount) || 0), 0);
    return { stage, weight, count: rows.length, total, weighted: total * weight / 100 };
  });
  return {
    groups,
    total: groups.reduce((n, g) => n + g.total, 0),
    weighted: groups.reduce((n, g) => n + g.weighted, 0),
    count: groups.reduce((n, g) => n + g.count, 0),
  };
}
export function attentionQueue(deals, tasks, today) {
  const open = deals.filter(d => d.stage >= 0 && d.stage < 3);
  const next = new Map();
  tasks.filter(t => !t.done && t.deal).forEach(t => {
    if (!next.has(t.deal) || (t.due + (t.time || '')).localeCompare(next.get(t.deal).due + (next.get(t.deal).time || '')) < 0)
      next.set(t.deal, t);
  });
  return open.flatMap(deal => {
    const task = next.get(deal.id);
    const reason = task?.due && task.due < today ? 'Просрочена задача'
      : deal.due && deal.due < today ? 'Истёк срок сделки'
      : !task ? 'Нет следующей задачи'
      : task.due === today ? 'Задача на сегодня' : '';
    return reason ? [{ deal, task, reason }] : [];
  }).sort((a,b) => {
    const rank = x => x.reason.startsWith('Просрочена') ? 0 : x.reason.startsWith('Истёк') ? 1 : x.reason.startsWith('Нет') ? 2 : 3;
    return rank(a)-rank(b) || b.deal.amount-a.deal.amount;
  });
}
