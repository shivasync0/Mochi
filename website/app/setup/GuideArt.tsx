import profiles from "../../generated/profiles.json";

export default function GuideArt() {
  const owl = profiles.find((pet) => pet.id === "pip") ?? profiles[0];
  return (
    <svg className="setup-art" viewBox="0 0 510 285" aria-hidden>
      <defs>
        <linearGradient id="book" x2=".25" y2="1">
          <stop stopColor="#52b7a0" />
          <stop offset="1" stopColor="#107368" />
        </linearGradient>
        <linearGradient id="pages" x2="0" y2="1">
          <stop stopColor="#fffef3" />
          <stop offset="1" stopColor="#ffdb9f" />
        </linearGradient>
        <radialGradient id="book-shadow">
          <stop stopColor="#82402d" stopOpacity=".32" />
          <stop offset="1" stopColor="#82402d" stopOpacity="0" />
        </radialGradient>
        <path
          id="paper-star"
          d="M0-15 Q1-2 13 0 Q1 2 0 15 Q-1 2-13 0 Q-1-2 0-15"
        />
      </defs>
      <path
        d="M102 210C56 136 158 41 244 37C355 19 449 88 425 179C401 266 148 284 102 210Z"
        fill="var(--sky)"
        opacity=".8"
      />
      <path
        d="M8 148C85 143 81 64 49 77C8 96 75 148 120 60"
        fill="none"
        stroke="var(--leaf)"
        strokeWidth="2.75"
        strokeDasharray="5 8"
        strokeLinecap="round"
      />
      <g transform="translate(78 43) rotate(-12)">
        <path fill="#ff9865" d="M0 0L75-15L39 42L31 16Z" />
        <path fill="#c94b29" d="M24 12L75-15L26 34Z" />
        <path fill="#ffcb93" d="M0 0L75-15L24 12Z" />
        <path fill="#ea6339" d="M34 17L75-15L39 42Z" />
      </g>
      <use
        href="#paper-star"
        transform="translate(379 44) rotate(-9) scale(1.25)"
        fill="#ffb42a"
      />
      <use
        href="#paper-star"
        transform="translate(416 74) scale(.7)"
        fill="var(--accent)"
      />
      <use
        href="#paper-star"
        transform="translate(87 185) rotate(8)"
        fill="#ffb42a"
      />
      <use
        href="#paper-star"
        transform="translate(455 139) rotate(8)"
        fill="#ffbf46"
      />
      <ellipse cx="255" cy="249" rx="201" ry="21" fill="url(#book-shadow)" />
      <image href={owl.portrait} x="115" y="-17" width="280" height="280" />
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M255 169Q207 120 121 130L132 197H381L390 129Q317 117 255 169Z"
          fill="url(#pages)"
          stroke="#f1b373"
          strokeWidth="2"
        />
        <path
          d="M133 136Q210 135 255 172Q293 135 378 136M125 142Q205 141 255 176Q312 139 383 142"
          stroke="#edb26c"
          fill="none"
          strokeWidth="2"
        />
        <path
          d="M108 144Q192 140 255 174Q318 140 402 144L380 244Q319 233 265 256H245Q191 233 130 244Z"
          fill="#12655e"
          stroke="#12655e"
          strokeWidth="8"
        />
        <path
          d="M108 141Q182 134 245 167L247 251Q192 228 130 239Z"
          fill="url(#book)"
        />
        <path
          d="M402 141Q328 134 265 167L263 251Q318 228 380 239Z"
          fill="url(#book)"
        />
        <path
          d="M119 150Q176 145 236 173L237 237Q187 222 138 229ZM391 150Q334 145 274 173L273 237Q323 222 372 229Z"
          fill="none"
          stroke="#ace3bd"
          strokeWidth="2"
        />
        <path d="M245 168Q255 174 265 168L264 252H246Z" fill="#0d514e" />
        <path
          d="M162 143Q174 136 185 145L189 181L177 172L167 178Z"
          fill="#ffb448"
        />
        <g fill="#fff3c5" transform="translate(330 190) rotate(-12)">
          <ellipse
            cx="-19"
            cy="-3"
            rx="5"
            ry="7"
            transform="rotate(-20 -19 -3)"
          />
          <ellipse cx="-7" cy="-14" rx="6" ry="8" />
          <ellipse cx="7" cy="-14" rx="6" ry="8" />
          <ellipse cx="19" cy="-3" rx="5" ry="7" transform="rotate(20 19 -3)" />
          <path d="M-15 10Q0-14 15 10C22 20 11 24 4 21Q0 19-4 21C-11 24-22 20-15 10Z" />
        </g>
        <path
          d="M435 203q14-3 23-16m-25 33q13 3 25-1"
          stroke="var(--leaf)"
          strokeWidth="5"
          fill="none"
        />
      </g>
    </svg>
  );
}
