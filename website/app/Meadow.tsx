function Flower({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M0 0q-5 15 1 26m-1-4q-20-2-18-14 8-2 18 14m-1-4Q10 0 16 6 17 15-1 18"
        fill="var(--leaf)"
        stroke="var(--leaf)"
        strokeWidth="2"
      />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse
          key={a}
          cy="-7"
          rx="5.5"
          ry="7"
          fill="#fff8dc"
          transform={"rotate(" + a + ")"}
        />
      ))}
      <circle r="5" fill="#ffae39" />
    </g>
  );
}
function Sprig({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <path
      fill="var(--leaf)"
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 0Q-31-7-35-36Q-15-35-5-10Q-26-56-10-65Q1-53 0-19Q9-57 21-49Q27-37 5-10Q17-27 34-23Q33-3 0 0"
    />
  );
}
export default function Meadow() {
  return (
    <svg
      className="meadow"
      viewBox="0 0 1440 690"
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="hill" x2="0" y2="1">
          <stop stopColor="var(--grass)" />
          <stop offset="1" stopColor="var(--ground)" />
        </linearGradient>
        <g id="cloud" fill="var(--cloud)">
          <path d="M0 48Q-3 34 22 32Q27 9 48 20C62-21 119-10 118 25Q145 12 154 35Q187 33 185 47Q93 55 0 48" />
        </g>
      </defs>
      <use href="#cloud" transform="translate(1173 143) scale(1.14)" />
      <use href="#cloud" transform="translate(638 227) scale(.72)" />
      <use href="#cloud" transform="translate(-45 432) scale(1.2)" />
      <path
        d="M0 538Q138 496 325 566T705 524Q851 425 1028 488T1270 421Q1370 371 1440 386V690H0"
        fill="var(--far)"
      />
      <path
        d="M0 499Q108 536 235 584L634 615Q831 459 1027 527Q1239 568 1440 449V690H0"
        fill="var(--near)"
      />
      <path
        d="M0 595 Q207 533 412 594 Q600 633 799 545Q1075 449 1440 558V690H0"
        fill="url(#hill)"
      />
      <g fill="var(--leaf)" opacity=".53">
        {[40, 188, 420, 538, 716, 790, 868, 1240, 1310, 1390].map((x, i) => (
          <ellipse
            key={x}
            cx={x}
            cy={575 + 31 * Math.cos(i * 7)}
            rx="14"
            ry="3"
          />
        ))}
      </g>
      <Sprig x={30} y={603} s={1.52} />
      <Sprig x={146} y={612} s={0.53} />
      <Sprig x={719} y={583} s={0.8} />
      <Sprig x={1325} y={576} s={1.12} />
      <Sprig x={1424} y={587} s={1.8} />
      <Flower x={89} y={554} s={1.45} />
      <Flower x={123} y={578} s={0.82} />
      <Flower x={670} y={572} s={0.9} />
      <Flower x={758} y={533} s={0.73} />
      <Flower x={1263} y={547} />
      <Flower x={1365} y={519} s={1.33} />
      <path
        d="M0 605Q246 681 543 627T1042 624T1440 596V691H0"
        fill="var(--paper)"
      />
    </svg>
  );
}
