import React from "react";
export function Network({ id, size = 22 }) {
  const bg = {
    career: "#2a4452",
    habr: "#6a91a5",
    dtf: "#b9e8fe",
    freelancer: "#1687d1",
    tg: "#27a5e5",
    vc: "#ffb7bd",
    mastodon: "#6456e5",
    bsky: "#1689fa",
  };
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40">
      <rect width="40" height="40" rx={id === "tg" ? 20 : 11} fill={bg[id]} />
      {["career", "habr", "dtf", "freelancer"].includes(id) ? (
        <text
          x="20"
          y="27"
          textAnchor="middle"
          fill={id === "dtf" ? "#192338" : "#fff"}
          fontWeight="800"
          fontSize={id === "dtf" ? 15 : id === "career" ? 19 : 22}
          letterSpacing="-1"
        >
          {{ career: "H+", habr: "H", dtf: "DTF", freelancer: "F" }[id]}
        </text>
      ) : id === "tg" ? (
        <path
          fill="white"
          d="M7.5 19.2 30 10.4q2.2-.8 1.8 1.5l-3.5 17.6q-.4 2-2.2 1L17.6 24q-1.1-.8 0-1.8l9.1-8.1q.8-.9-.6-.3L14.2 21.5q-1 .6-2 .2l-4.7-1.4q-1.6-.6 0-1.1Z"
        />
      ) : id === "vc" ? (
        <text
          x="4"
          y="27"
          fill="#231c25"
          fontWeight="800"
          fontSize="24"
          letterSpacing="-2"
        >
          vc
        </text>
      ) : id === "bsky" ? (
        <path
          fill="white"
          d="M20 20C18 15 11 8 8 8c-3 0-1 10 0 12 1 2 5 2 7 2-10 1-4 9 0 10 3 1 4-4 5-7 1 3 2 8 5 7 4-1 10-9 0-10 2 0 6 0 7-2 1-2 3-12 0-12-3 0-10 7-12 12"
        />
      ) : (
        <g fill="white">
          <path
            fillRule="evenodd"
            d="M7 14q0-7 13-7t13 7v7q0 7-10 7h-9q1 4 12 2v3Q7 38 7 22ZM11 23h4v-7q0-4 3 0v5h4v-5q3-4 3 0v7h4v-8c0-6-7-6-9-2-2-4-9-4-9 2Z"
          />
        </g>
      )}
    </svg>
  );
}
export function Orbits() {
  return (
    <div className="constellation" aria-hidden="true">
      <svg viewBox="0 0 420 300" width="100%" height="100%">
        <defs>
          <radialGradient id="core" cx=".35" cy=".21" r=".83">
            <stop stopColor="#e9fdff" />
            <stop offset=".18" stopColor="#92dfff" />
            <stop offset=".53" stopColor="#527aff" />
            <stop offset=".89" stopColor="#3525dc" />
            <stop offset="1" stopColor="#be96ff" />
          </radialGradient>
          <linearGradient id="track">
            <stop stopColor="#adebff" />
            <stop offset=".5" stopColor="white" />
            <stop offset="1" stopColor="#a094f8" />
          </linearGradient>
        </defs>
        <g transform="translate(220 150) rotate(-23)">
          {Array.from({ length: 15 }, (_, i) => (
            <ellipse
              key={i}
              rx={52 + i * 16}
              ry={23 + i * 10}
              stroke="url(#track)"
              strokeOpacity={i % 4 === 0 ? 0.52 : 0.16}
              strokeDasharray={i % 4 === 0 ? "none" : "2 4"}
              fill="none"
            />
          ))}
          <g className="orbit-glint">
            {[
              [-88, -47],
              [-148, 54],
              [141, 58],
              [175, -83],
              [0, -108],
              [-174, -24],
              [71, -82],
              [61, 86],
              [100, 32],
              [-72, 91],
            ].map(([x, y], i) => (
              <circle
                cx={x}
                cy={y}
                r={i % 3 === 0 ? 3 : 1.75}
                key={i}
                fill="white"
              />
            ))}
          </g>
          <circle r="49" fill="url(#core)" />
          <path
            d="M-65 0A65 18 0 0 0 65 0"
            fill="none"
            stroke="#dcfaff"
            strokeWidth="2"
          />
        </g>
        {[
          ["tg", 90, 66, 52],
          ["bsky", 271, 23, 43],
          ["vc", 287, 176, 54],
          ["mastodon", 106, 215, 41],
        ].map(([id, x, y, w]) => (
          <g key={id} transform={"translate(" + x + " " + y + ")"}>
            <g className={"floating satellite-" + id}>
              <rect
                x={-5}
                y={-5}
                width={w + 10}
                height={w + 10}
                rx={id === "tg" ? 40 : 16}
                fill="#ffffff"
              />
              <Network id={id} size={w} />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
