export const stages = ["Новые", "В работе", "Переговоры", "Успешные", "Отказ"];
export const tone = ["#527e87", "#b48745", "#39786a", "#358367", "#ba5860"];
export const tags = [
  "Дизайн",
  "Разработка",
  "Маркетинг",
  "Поддержка",
  "Продажи",
  "Консалтинг",
];
export const names = ["deal", "client", "task"];
export const uid = () => crypto.randomUUID();
export function date(offset = 0, base = new Date()) {
  const d = new Date(base);
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const asDate = (s) => new Date(s + "T12:00:00");
export function day(s, relative = true) {
  if (!s) return "Без срока";
  if (relative && s === date()) return "Сегодня";
  if (relative && s === date(1)) return "Завтра";
  if (relative && s === date(-1)) return "Вчера";
  return asDate(s)
    .toLocaleDateString("ru", {
      day: "numeric",
      month: "short",
      ...(s.slice(0, 4) !== date().slice(0, 4) ? { year: "numeric" } : {}),
    })
    .replace(".", "");
}
export const rub = (n) =>
  n.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + " ₽";
export const sum = (ds) =>
  Math.round(ds.reduce((s, d) => s + d.amount, 0) * 100) / 100;
export const totals = (ds) => [
  ds.length,
  sum(ds),
  ds.length
    ? Math.round((ds.filter((d) => d.stage === 3).length / ds.length) * 1000) /
      10
    : 0,
  sum(ds.filter((d) => d.stage === 3)),
];
export const display = (x, i) =>
  i === 1 || i === 3 ? rub(x) : i === 2 ? x.toLocaleString("ru") + "%" : x;
const examples = [
  ["Яндекс", "Поставка техники", 320, 0, 4, 0, 1, "Анна Волкова"],
  ["Avito", "Годовой договор", 185, 0, 3, 2, 2, "Игорь Белов"],
  ["Т-Банк", "Лицензии ПО", 780, 0, 1, 1, 3, "Егор Седов"],
  ["СДЭК", "Настройка CRM", 150, 0, 3, 7, 0, "Алла Никитина"],
  ["МТС", "Аудит продаж", 205, 0, 5, 4, 1, "Иван Перов"],
  ["Ozon", "Оптовый заказ", 540, 1, 4, 1, 2, "Пётр Ким"],
  ["Альфа-Банк", "Брендинг", 250, 1, 0, -1, 1, "Алёна Ларина"],
  ["Самокат", "SEO-продвижение", 120, 1, 2, 4, 0, "Николай Носов"],
  ["2ГИС", "Чат-бот поддержки", 225, 1, 1, 8, 3, "Алла Яшина"],
  ["VK", "Дизайн продукта", 410, 2, 0, 0, 3, "Дарья Ким"],
  ["Сбер", "Интеграция API", 650, 2, 1, 3, 0, "Пётр Самохин"],
  ["Билайн", "Медиаплан", 180, 2, 2, 6, 2, "Ирина Клюева"],
  ["МегаФон", "Аудит процессов", 260, 2, 5, 2, 1, "Юрий Болотов"],
  ["Wildberries", "Поставка товара", 890, 3, 4, -1, 0, "Зоя Петрова"],
  ["МТС", "Продление договора", 350, 3, 3, -3, 3, "Иван Перов"],
  ["Т-Банк", "Дизайн-система", 420, 3, 0, -4, 1, "Егор Седов"],
  ["Яндекс", "Техподдержка", 220, 3, 3, -6, 2, "Анна Волкова"],
  ["Avito", "Запуск рассылки", 160, 3, 2, -9, 3, "Игорь Белов"],
];
export function seed() {
  const users = [
    "Алексей Смирнов",
    "Мария Соколова",
    "Илья Орлов",
    "Анна Морозова",
    "Денис Котов",
  ].map((name, i) => ({ name, photo: [12, 47, 11, 32, 53][i] }));
  const clients = [],
    tasks = [];
  const deals = examples.map(
    ([company, name, amount, stage, tag, t, user, person], i) => {
      let c = clients.find((c) => c.name === company);
      if (!c)
        clients.push(
          (c = {
            name: company,
            id: "c" + i,
            person,
            email: "client" + (i + 1) + "@example.com",
            phone: "",
            demo: true,
            fav: [0, 5, 9].includes(i),
          }),
        );
      const id = "d" + i;
      if (i < 14 && ![3, 4, 8].includes(i))
        tasks.push({
          id: "t" + i,
          name: [
            "Уточнить объём поставки",
            "Подготовить договор",
            "Согласовать встречу",
            "Проверить договор",
            "Отправить предложение",
            "Согласовать срок доставки",
            "Уточнить правки",
            "Подобрать запросы",
            "Показать демо",
            "Позвонить клиенту",
            "Сверить требования",
            "Согласовать бюджет",
            "Обсудить сроки",
            "Обновить отчёт",
          ][i],
          deal: id,
          user,
          due: date(t),
          time: 10 + (i % 8) + ":00",
          demo: true,
        });
      return {
        id,
        client: c.id,
        name,
        amount: amount * 1000,
        stage,
        user,
        due: date(t),
        created: date(-Math.floor(i * 1.6)),
        tag: tags[tag],
        demo: true,
      };
    },
  );
  return {
    clients,
    tasks,
    deals,
    users,
    events: [],
    pipeline: "Основная воронка",
    demo: true,
    started: date(),
  };
}
