import {
  ArrowUpRight,
  ArrowDownRight,
  Check,
  ChartNoAxesCombined,
  Layers,
  Wallet,
  Target,
  Trophy,
} from "lucide-react";
import { tone, totals, display, date } from "./data";
export function Orbit() {
  return (
    <svg
      width="37"
      height="37"
      viewBox="0 0 42 42"
      fill="none"
      aria-hidden="true"
    >
      <g transform="rotate(-40 21 21)">
        <ellipse
          cx="21"
          cy="21"
          rx="18.2"
          ry="12.2"
          stroke="#c1cbd4"
          strokeWidth="6.1"
        />
        <ellipse
          cx="21"
          cy="21"
          rx="12.6"
          ry="17.8"
          stroke="#c1cbd4"
          strokeWidth="3.3"
        />
        <circle cx="21" cy="21" r="4.3" fill="#c1cbd4" />
      </g>
    </svg>
  );
}
export function Wave() {
  return (
    <svg
      viewBox="0 0 220 144"
      preserveAspectRatio="none"
      className="wave"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="wave">
          <stop stopColor="#83cdb9" />
          <stop offset="1" stopColor="#8ad0bd" />
        </linearGradient>
      </defs>
      {Array.from({ length: 34 }, (_, i) => (
        <path
          key={i}
          d={`M-12 ${42 + i * 2.7} C 82 ${-59 + i * 4},137 ${206 - i * 4},242 ${53 + i * 2.1}`}
          stroke="url(#wave)"
          strokeOpacity={0.19 + i * 0.008}
          strokeWidth=".85"
          fill="none"
        />
      ))}
    </svg>
  );
}
const logos = {
  Яндекс: ["#ff402e", "Я", 24],
  Ozon: [
    "#0866ff",
    <b
      style={{
        fontSize: 10,
        transform: "rotate(-14deg)",
        letterSpacing: "-.6px",
      }}
    >
      OZON
    </b>,
  ],
  VK: [
    "#087ffc",
    <svg viewBox="0 0 32 32">
      <path
        fill="white"
        d="M4 10h4c.5 4.1 2.4 7.1 5.4 8.3V10h3.8v4.8c2.8-.3 4.7-2.7 5.4-4.8h4c-.5 2.8-2.6 5.6-5.3 6.7 2.8.8 5.4 3.6 6.4 6.7h-4.4c-.9-2.4-3.1-4.5-6.1-4.9v4.9C9.6 23.4 4.5 18.1 4 10"
      />
    </svg>,
  ],
  Avito: [
    "white",
    <svg viewBox="0 0 34 34">
      <circle cx="21" cy="10" r="7" fill="#00aaff" />
      <circle cx="8" cy="13" r="4" fill="#9250ee" />
      <circle cx="12" cy="24" r="6" fill="#83d329" />
      <circle cx="25" cy="23" r="5" fill="#ff4053" />
    </svg>,
  ],
  "Т-Банк": [
    "#ffdd2d",
    <svg viewBox="0 0 32 32">
      <path d="M6 7h20v7l-4-2h-3v11l-3 3-3-3V12h-3l-4 2z" fill="#181913" />
    </svg>,
  ],
  Сбер: ["linear-gradient(45deg,#20b268,#73d033)", <Check strokeWidth={4} />],
  Самокат: ["#ff365a", "С", 21],
  Билайн: [
    "linear-gradient(#ffca18 23%,black 23% 41%,#ffca18 41% 61%,black 61% 79%,#ffca18 79%)",
    " ",
  ],
  МегаФон: ["#03ad70", "М"],
  МТС: ["#ff122a", "МТС", 11],
  Wildberries: ["linear-gradient(145deg,#fa3cbb,#7e18cb)", "WB", 15],
  "Альфа-Банк": [
    "#f42c23",
    <span style={{ borderBottom: "2px solid", lineHeight: 1.04 }}>А</span>,
  ],
  "2ГИС": ["#a2d539", "2Г", 15],
  СДЭК: ["#0aaf5b", "CDEK", 10],
};
export function Brand({ name = "", small = false }) {
  const [background, mark, fontSize = 20] = logos[name] || [
    "#6474bc",
    name[0]?.toUpperCase(),
  ];
  return (
    <span
      className={"brand " + (small ? "small" : "")}
      style={{
        background,
        fontSize: small ? fontSize * 0.63 : fontSize,
        fontWeight: name === "Яндекс" ? 500 : 800,
      }}
    >
      {mark}
    </span>
  );
}
export function Avatar({ user, size = 28 }) {
  return user.photo ? (
    <img
      alt={user.name}
      title={user.name}
      src={(document.querySelector('meta[name="static-preview"]') ? "./" : "/") + user.photo + ".jpg"}
      width={size}
      height={size}
      className="ava"
    />
  ) : (
    <span
      className="ava"
      style={{ width: size, height: size }}
      title={user.name}
    >
      {user.name[0]}
    </span>
  );
}
export function Stage({ n }) {
  return (
    <span
      className="stage"
      style={{ "--color": tone[n], "--fill": n * 30 + "%" }}
    >
      {n >= 3 ? <Check size={12} strokeWidth={3.5} /> : null}
    </span>
  );
}
const history = [
  [7, 10, 9, 13, 11, 12, 16, 14, 16, 15, 16],
  [2.5, 3.8, 3.3, 4.6, 4.9, 3.7, 4.4, 5.9, 5.5, 5, 5.6],
  [18, 21, 17, 16, 23, 22, 20, 25, 24, 21, 26],
  [0.65, 0.85, 1.42, 1.19, 1.3, 1.8, 1.62, 1.27, 1.67, 1.95, 1.84],
];
export const metrics = ["Всего сделок", "Сумма сделок", "Конверсия", "Выручка"];
const colors = ["#a9b8c5", "#8399ab", "#a4a9b4", "#9eb8ad"];
function Chart({ v, i, mini }) {
  const color = colors[i],
    id = "fill" + i + mini,
    min = Math.min(...v),
    range = Math.max(...v) - min || 1;
  const pts = v.map((x, j) => [
    (j * 126) / (v.length - 1),
    46 - ((x - min) / range) * 39,
  ]);
  let d = "M" + pts[0];
  for (let j = 1; j < pts.length; j++) {
    let [x, y] = pts[j],
      [a, b] = pts[j - 1];
    d += " C" + (a + 5) + " " + b + "," + (x - 5) + " " + y + "," + x + " " + y;
  }
  return (
    <svg
      className="spark"
      viewBox="0 0 132 58"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={color} stopOpacity=".31" />
          <stop offset="1" stopColor={color} stopOpacity=".01" />
        </linearGradient>
      </defs>
      <path d={d + "V58H0Z"} fill={"url(#" + id + ")"} />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="2.15"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx="126" cy={pts.at(-1)[1]} r="3" fill={color} />
    </svg>
  );
}
export function Stats({ ds, demo, open }) {
  const now = totals(ds);
  return (
    <section className="stats">
      {now.map((x, i) => {
        const values = demo
          ? [...history[i].map((n) => (i % 2 ? n * 1000000 : n)), x]
          : Array.from(
              { length: 12 },
              (_, k) => totals(ds.filter((d) => d.created <= date(k - 11)))[i],
            );
        const previous = values.at(-2),
          delta = previous ? Math.round((x / previous - 1) * 1000) / 10 : null;
        const Dir = delta < 0 ? ArrowDownRight : ArrowUpRight;
        const I = [Layers, Wallet, Target, Trophy][i];
        return (
          <button
            key={i}
            className="stat"
            onClick={() => open({ type: "metric", i, values, demo })}
          >
            <span className="stat-label">
              <I size={17} color={colors[i]} />
              {metrics[i]}
            </span>
            <b className={String(x).length > 8 ? "long" : ""}>
              {display(x, i)}
            </b>
            <span className={"trend " + (delta < 0 ? "negative" : "")}>
              {delta ? (
                <>
                  <Dir size={15} strokeWidth={2.2} />
                  {Math.abs(delta).toLocaleString("ru")}%
                </>
              ) : delta === 0 ? (
                "0%"
              ) : (
                "Нет базы"
              )}
            </span>
            <Chart v={values} i={i} mini={true} />
          </button>
        );
      })}
    </section>
  );
}
export function Metric({ m }) {
  const { values: v, i, demo } = m;
  return (
    <>
      <h2>{metrics[i]}</h2>
      <h1>{display(v.at(-1), i)}</h1>
      <p>
        {
          [
            "Количество сделок в текущей выборке.",
            "Сумма сделок на всех выбранных этапах.",
            "Доля успешных сделок от общего числа в выборке.",
            "Сумма успешных сделок в выборке.",
          ][i]
        }
      </p>
      <Chart v={v} i={i} mini={false} />
      <p>
        {demo
          ? "График показывает демонстрационную историю за 12 недель. Последняя точка отражает текущие данные."
          : "График за 12 дней по дате создания и текущему статусу сделок."}
      </p>
      <p>
        Предыдущее значение — {display(v.at(-2), i)}. Процент на карточке
        показывает относительное изменение.
      </p>
    </>
  );
}
