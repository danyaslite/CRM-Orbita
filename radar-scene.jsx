import React from "react";

// A decorative radar illustration. All live values stay in the surrounding UI.
export function RadarScene() {
  const rings = [28, 48, 71, 96, 123, 151];
  const points = [[-72,-40], [46,-59], [94,27], [-31,83], [7,-111], [-113,28]];
  return <svg className="radar-scene" viewBox="0 0 360 224" aria-hidden="true">
    <defs>
      <radialGradient id="radar-halo"><stop stopColor="#c3d6ce" stopOpacity=".46"/><stop offset="1" stopColor="#69b8a3" stopOpacity="0"/></radialGradient>
      <radialGradient id="radar-core" cx=".28" cy=".2" r=".85"><stop stopColor="#f3f6f5"/><stop offset=".35" stopColor="#c2d6ce"/><stop offset=".75" stopColor="#67b7a1"/><stop offset="1" stopColor="#39685b"/></radialGradient>
      <linearGradient id="radar-sweep" x2="1" y2="1"><stop stopColor="#94ead2" stopOpacity=".4"/><stop offset="1" stopColor="#94ead2" stopOpacity="0"/></linearGradient>
    </defs>
    <ellipse cx="198" cy="112" rx="162" ry="110" fill="url(#radar-halo)"/>
    <g transform="translate(192 113) rotate(-17)">
      <g transform="scale(1 .72)" fill="none" stroke="#ceddd7">
        {rings.map((r,i)=><circle key={r} r={r} strokeOpacity={i===3?.65:.27} strokeWidth={i===3?1.4:1} strokeDasharray={i%2?"2 5":"none"}/>)}
        <path d="M0 0L103 -72A125 125 0 0 1 124 17Z" fill="url(#radar-sweep)" stroke="none"/>
        <path d="M-145 0H145M0 -144V144" strokeOpacity=".2"/>
        {Array.from({length:48},(_,i)=><path key={i} d="M0 -153V-158" transform={'rotate('+i*7.5+')'} strokeOpacity={i%4===0?.75:.35}/>)}
        {points.map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r={i%2?5:7} fill="#8fe8d0" stroke="none" opacity=".14"/><circle cx={x} cy={y} r={i%2?2.5:3.5} fill="#a2f1d8" stroke="none"/></g>)}
      </g>
      <circle r="19" fill="url(#radar-core)"/>
      <ellipse rx="27" ry="8" stroke="#dfe6e3" strokeOpacity=".8" fill="none" transform="rotate(-24)"/>
    </g>
  </svg>;
}
