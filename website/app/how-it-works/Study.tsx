// The screen and companion sit on top of this 800 × 500 illustration.
// The monitor's inner edge is (76, 109) to (476, 359).
function Light({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="40" fill="url(#lightGlow)" />
      <path
        d="M0 -4v10"
        stroke="#a86748"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cy="10" r="9" fill="#fffaba" stroke="#ffcb64" strokeWidth="2" />
      <circle cy="9" cx="-2" r="4" fill="white" />
    </g>
  );
}

function Leaves() {
  return (
    <g stroke="var(--stem)" strokeWidth="4" strokeLinecap="round">
      <path
        d="M0 0Q25-68-22-131M9-50Q32-84 48-85M6-35Q-12-73-50-73"
        fill="none"
      />
      <g fill="var(--leafGreen)" stroke="none">
        <path d="M1-97Q-40-97-35-149Q4-140 1-97M9-58Q18-96 63-94Q49-50 9-58M1-45Q-46-37-62-79Q-11-81 1-45" />
        <path
          d="M0-97Q-23-112-35-149Q4-140 0-97M9-58L63-94Q49-50 9-58M1-45Q-46-37-62-79Z"
          fill="var(--stem)"
          opacity=".6"
        />
        <path d="M2-80Q10-132 43-136Q45-96 2-80M3-10Q19-48 53-35Q42-2 3-10" />
      </g>
    </g>
  );
}

export default function Study() {
  return (
    <svg className="study-art" viewBox="0 0 800 500" aria-hidden>
      <defs>
        <linearGradient id="studyWall" x2=".65" y2="1">
          <stop stopColor="var(--plaster)" />
          <stop offset="1" stopColor="var(--wallShade)" />
        </linearGradient>
        <linearGradient id="glass" x2="0" y2="1">
          <stop stopColor="var(--horizonTop)" />
          <stop offset=".84" stopColor="var(--horizon)" />
        </linearGradient>
        <linearGradient id="oak" x2="0" y2="1">
          <stop stopColor="var(--deskEdge)" />
          <stop offset=".15" stopColor="var(--desktop)" />
          <stop offset="1" stopColor="var(--deskFront)" />
        </linearGradient>
        <radialGradient id="lightGlow">
          <stop stopColor="#fff774" stopOpacity=".85" />
          <stop offset="1" stopColor="#ffd577" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="deskShadow">
          <stop stopColor="#5f3024" stopOpacity=".52" />
          <stop offset="1" stopColor="#753125" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="laptop" x2=".22" y2="1">
          <stop stopColor="#fffefa" />
          <stop offset=".55" stopColor="#fff1dc" />
          <stop offset="1" stopColor="#f2ccaa" />
        </linearGradient>
        <pattern id="keys" width="28" height="11" patternUnits="userSpaceOnUse">
          <rect width="25" height="8" rx="2.6" fill="#b78b78" />
          <rect width="25" height="6" rx="2.6" fill="#d4ac95" />
        </pattern>
        <path
          id="hillTree"
          d="M0 0Q-16 3-20-2L-10-18L-16-17L-6-34L-11-33L0-56L11-33L6-34L16-17L10-18L20-2Q16 3 0 0"
        />
      </defs>

      <path fill="url(#studyWall)" d="M0 0H800V500H0Z" />
      <path
        d="M231 0 99 323h98L382 0M703 0 563 323h237V0"
        fill="var(--plaster)"
        opacity=".55"
      />
      <g transform="translate(39 38) rotate(-11)">
        <rect
          x="-2"
          y="4"
          width="94"
          height="104"
          rx="4"
          fill="#682d1f"
          opacity=".15"
        />
        <rect width="94" height="104" rx="4" fill="var(--trim)" />
        <path fill="#9bc9cc" d="M8 8h78v76H8z" />
        <circle cx="59" cy="32" r="13" fill="#ffe69f" />
        <path fill="#629c8b" d="M8 72 31 40 48 59 60 50 86 76V84H8Z" />
        <path fill="#edb35e" opacity=".82" d="M25-10h48V9H25Z" />
      </g>

      <path d="M350 0H774V285H350z" fill="var(--trimShade)" />
      <path d="M356 0H774V278H356z" fill="var(--trim)" />
      <path d="M377 0H753V268H377Z" fill="url(#glass)" />
      <circle cx="613" cy="77" r="56" fill="#fff6dc" opacity=".22" />
      <circle cx="613" cy="77" r="41" fill="#fff8d6" />
      <path
        fill="#fff9ec"
        opacity=".8"
        d="M420 84q-2-14 20-13 10-28 34-12 25-46 55 0 28-3 33 22Z M619 114q5-18 37-15 14-25 43-14 26-42 54-30v58Z"
      />
      <path
        fill="var(--distant)"
        d="M377 182Q427 117 484 148T612 148Q704 105 753 141V268H377Z"
      />
      <g fill="var(--woods)">
        <path d="M377 190Q500 129 593 197T753 163V268H377Z" />
        {[400, 429, 465, 566, 622, 657, 702, 732].map((x, i) => (
          <use
            key={x}
            href="#hillTree"
            transform={`translate(${x} ${i < 4 ? 173 : 217}) scale(${0.8 + (i % 3) * 0.25})`}
          />
        ))}
      </g>
      <path fill="var(--trim)" d="M512 0h16v270h-16zM335 266h448v20H335z" />
      <path fill="var(--trimShade)" d="M335 280h448v12H335zM526 0h6v266h-6z" />
      <path
        fill="#fffde9"
        opacity=".22"
        d="M675 0H531L123 500h264zM734 0h-37L414 500h59z"
      />
      <path d="M800 0H692Q698 98 757 188L718 310H800Z" fill="var(--curtain)" />
      <path
        d="M732 0Q737 120 771 179L753 310H780L787 177Q757 128 773 0"
        fill="var(--curtainShadow)"
      />
      <path d="M748 178q17-7 52-7v18q-28 0-52 6z" fill="#f4ab52" />
      <path
        d="M-12 8Q197 100 417-13"
        stroke="#775041"
        strokeWidth="3"
        fill="none"
      />
      <Light x={18} y={20} />
      <Light x={97} y={42} />
      <Light x={182} y={49} />
      <Light x={270} y={42} />
      <Light x={355} y={16} />

      <path d="M0 300H800V500H0Z" fill="url(#oak)" />
      <path
        d="M0 317H800M0 372H800M0 468H800"
        stroke="var(--deskEdge)"
        opacity=".54"
        strokeWidth="2"
      />
      <path
        d="M0 375H800M0 471H800M710 315h102M22 447h69M548 483h141"
        stroke="#fff4cc"
        opacity=".44"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        fill="#fff3be"
        opacity=".2"
        d="M420 300h230L331 500H102zM680 300h40L418 500H370z"
      />

      <ellipse cx="26" cy="349" rx="80" ry="16" fill="url(#deskShadow)" />
      <g transform="translate(18 289)">
        <Leaves />
        <path fill="#cd6642" d="M-42-8H42L34 49Q32 59 0 59H-35Z" />
        <path fill="#f29967" d="M-17-8H42L34 49Q32 59 0 59Z" />
        <rect x="-47" y="-10" width="94" height="18" rx="7" fill="#ffb17d" />
      </g>
      <ellipse cx="289" cy="443" rx="298" ry="26" fill="url(#deskShadow)" />
      <g className="study-computer">
        <rect x="57" y="92" width="436" height="300" rx="26" fill="#946052" />
        <rect
          x="59"
          y="90"
          width="434"
          height="300"
          rx="26"
          fill="url(#laptop)"
          stroke="#fffbef"
          strokeWidth="3"
        />
        <circle cx="276" cy="99" r="4" fill="#ab806e" />
        <rect x="73" y="106" width="406" height="256" rx="14" fill="#704940" />
        <rect x="183" y="380" width="186" height="8" rx="4" fill="#cc9c82" />
        <path
          d="M62 386H490L533 437Q532 450 513 450H39Q22 450 19 437Z"
          fill="#c29179"
        />
        <path
          d="M62 384H490L530 431Q536 438 522 438H30Q15 438 22 430Z"
          fill="url(#laptop)"
        />
        <path d="M84 390H468L489 417H63Z" fill="url(#keys)" />
        <path
          d="M223 420H329L336 434H216Z"
          fill="#fff2dd"
          stroke="#ddb396"
          strokeWidth="1.5"
        />
      </g>

      <g transform="translate(152 467) rotate(7)">
        <path d="M-100 6H73L95 11 73 17H-100" fill="#8b4b38" opacity=".25" />
        <path d="M68-7 96 0 68 7" fill="#fff0cc" />
        <path d="M84-3 96 0 84 3" fill="#493235" />
        <rect x="-109" y="-7" width="30" height="14" rx="5" fill="#ed887b" />
        <rect x="-91" y="-7" width="160" height="14" fill="#f49829" />
        <path d="M-92-6H69V0H-92z" fill="#ffe072" />
        <rect x="-96" y="-7" width="12" height="14" fill="#92ada6" />
      </g>
      <g transform="translate(810 448) rotate(-20) scale(1.38)">
        <Leaves />
      </g>
    </svg>
  );
}
