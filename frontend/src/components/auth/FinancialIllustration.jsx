function renderCoinStack(cx, baseY, count, coinRx = 22, coinRy = 5.2, stepY = 5.4) {
  const coins = []
  for (let i = 0; i < count; i++) {
    const y = baseY - i * stepY
    const isTop = i === count - 1
    coins.push(
      <g key={i}>
        {/* Coin rim cylinder */}
        <path
          d={`M ${cx - coinRx} ${y - stepY} L ${cx - coinRx} ${y} A ${coinRx} ${coinRy} 0 0 0 ${cx + coinRx} ${y} L ${cx + coinRx} ${y - stepY} Z`}
          fill="url(#coinEdgeGrad)"
          stroke="#4A251D"
          strokeOpacity="0.45"
          strokeWidth="0.6"
        />
        {/* Subtle horizontal coin seam highlight */}
        <path
          d={`M ${cx - coinRx + 2} ${y - 0.6} A ${coinRx} ${coinRy} 0 0 0 ${cx + coinRx - 2} ${y - 0.6}`}
          fill="none"
          stroke="#F8EBDD"
          strokeOpacity="0.28"
          strokeWidth="0.6"
        />
        {isTop && (
          <ellipse
            cx={cx}
            cy={y - stepY}
            rx={coinRx}
            ry={coinRy}
            fill="url(#coinTopGrad)"
            stroke="#D8B58A"
            strokeWidth="0.7"
          />
        )}
      </g>,
    )
  }
  return coins
}

export default function FinancialIllustration() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden"
    >
      {/* Glossy bottom architectural floor plane */}
      <div
        className="hidden md:block absolute inset-x-0 bottom-0 h-[15.5%]"
        style={{
          background:
            'linear-gradient(180deg, rgba(113,48,68,0.22) 0%, rgba(169,112,101,0.38) 38%, rgba(74,16,33,0.78) 82%, rgba(38,7,16,0.96) 100%)',
        }}
      >
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#D8B58A]/25 to-transparent" />
      </div>

      {/* Main Architectural Arch, Pedestal, Coin Stacks & Botanical Branch SVG */}
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        className="hidden md:block absolute inset-0 h-full w-full"
      >
        <defs>
          {/* Outer burgundy arch rim gradient */}
          <linearGradient id="archRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6B2237" />
            <stop offset="45%" stopColor="#4F1426" />
            <stop offset="100%" stopColor="#2A0711" />
          </linearGradient>

          {/* Lit ivory-parchment inner arch niche */}
          <radialGradient id="archNicheGrad" cx="18%" cy="42%" r="72%">
            <stop offset="0%" stopColor="#FBF3E8" />
            <stop offset="30%" stopColor="#F3DFCC" />
            <stop offset="62%" stopColor="#BE8783" />
            <stop offset="100%" stopColor="#4F1426" />
          </radialGradient>

          {/* Warm ambient rose glow behind arch & hero boundary */}
          <radialGradient id="roseHaloGrad" cx="56%" cy="54%" r="48%">
            <stop offset="0%" stopColor="#9E4A5D" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#5D1A2D" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#310812" stopOpacity="0" />
          </radialGradient>

          {/* Pedestal shading */}
          <linearGradient id="pedestalTopGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FAF0E4" />
            <stop offset="65%" stopColor="#F3DFCC" />
            <stop offset="100%" stopColor="#D9BCA6" />
          </linearGradient>
          <linearGradient id="pedestalFrontGrad" x1="0%" y1="0%" x2="100%" y2="20%">
            <stop offset="0%" stopColor="#E6CEB9" />
            <stop offset="62%" stopColor="#CFAF9A" />
            <stop offset="100%" stopColor="#9E776B" />
          </linearGradient>

          {/* Metallic champagne coin gradients */}
          <linearGradient id="coinEdgeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5A3327" />
            <stop offset="22%" stopColor="#B99768" />
            <stop offset="48%" stopColor="#F3DFCC" />
            <stop offset="76%" stopColor="#9C7552" />
            <stop offset="100%" stopColor="#4A271E" />
          </linearGradient>
          <linearGradient id="coinTopGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FBF2E6" />
            <stop offset="55%" stopColor="#D8B58A" />
            <stop offset="100%" stopColor="#9D7652" />
          </linearGradient>

          {/* Botanical leaf shading */}
          <linearGradient id="leafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5D3E2E" />
            <stop offset="55%" stopColor="#3B211E" />
            <stop offset="100%" stopColor="#251012" />
          </linearGradient>
          <linearGradient id="leafLitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#72503D" />
            <stop offset="60%" stopColor="#4A2B24" />
            <stop offset="100%" stopColor="#2B1416" />
          </linearGradient>

          {/* Clip for arch niche interior shadows */}
          <clipPath id="innerArchClip">
            <path d="M 672 612 L 672 268 A 280 280 0 0 1 1232 268 L 1232 612 Z" />
          </clipPath>
        </defs>

        {/* Soft rose ambient backdrop glow */}
        <rect x="0" y="0" width="1200" height="720" fill="url(#roseHaloGrad)" />

        {/* Subtle diagonal botanical shadow projected on left burgundy wall */}
        <g opacity="0.2" fill="#1C030A">
          <path d="M 590 588 C 546 508, 504 422, 464 352" stroke="#1C030A" strokeWidth="5.5" fill="none" />
          <ellipse cx="494" cy="400" rx="42" ry="14" transform="rotate(-32 494 400)" />
          <ellipse cx="530" cy="462" rx="40" ry="13" transform="rotate(14 530 462)" />
          <ellipse cx="556" cy="510" rx="34" ry="12" transform="rotate(-24 556 510)" />
        </g>

        {/* Outer sculpted architectural arch border */}
        <path
          d="M 578 612 L 578 264 A 374 374 0 0 1 1326 264 L 1326 612 L 1232 612 L 1232 268 A 280 280 0 0 0 672 268 L 672 612 Z"
          fill="url(#archRimGrad)"
        />
        {/* Fine warm champagne arch rim highlight */}
        <path
          d="M 672 612 L 672 268 A 280 280 0 0 1 1232 268"
          fill="none"
          stroke="#D8B58A"
          strokeOpacity="0.24"
          strokeWidth="1.5"
        />

        {/* Inner illuminated parchment arch cavity */}
        <path
          d="M 672 612 L 672 268 A 280 280 0 0 1 1232 268 L 1232 612 Z"
          fill="url(#archNicheGrad)"
        />

        {/* Soft diagonal interior shadow inside upper right of arch */}
        <path
          d="M 810 612 L 810 220 C 885 92, 1050 68, 1215 190 L 1215 612 Z"
          fill="#4A1021"
          fillOpacity="0.28"
          clipPath="url(#innerArchClip)"
        />

        {/* Floor shadow beneath pedestal */}
        <ellipse cx="645" cy="616" rx="188" ry="14" fill="#21050C" fillOpacity="0.55" />

        {/* Clean rectangular architectural pedestal */}
        <g>
          {/* Pedestal front body */}
          <rect
            x="438"
            y="578"
            width="324"
            height="42"
            rx="4"
            fill="url(#pedestalFrontGrad)"
          />
          {/* Pedestal crisp illuminated top bevel */}
          <path
            d="M 438 581 C 438 577, 442 574, 448 574 L 752 574 C 758 574, 762 577, 762 581 L 762 585 L 438 585 Z"
            fill="url(#pedestalTopGrad)"
          />
          <line
            x1="442"
            y1="585"
            x2="758"
            y2="585"
            stroke="#FAF0E4"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
        </g>

        {/* Contact shadows under the 3 coin stacks */}
        <ellipse cx="536" cy="576" rx="25" ry="5" fill="#7D5442" fillOpacity="0.45" />
        <ellipse cx="592" cy="576" rx="27" ry="5.5" fill="#7D5442" fillOpacity="0.45" />
        <ellipse cx="648" cy="576" rx="27" ry="5.5" fill="#7D5442" fillOpacity="0.45" />

        {/* Three ascending metallic champagne coin stacks */}
        {renderCoinStack(536, 575, 5)}
        {renderCoinStack(592, 575, 9)}
        {renderCoinStack(648, 575, 13)}

        {/* Elegant botanical branch rising into the glowing arch */}
        <g>
          {/* Slender curving stem */}
          <path
            d="M 712 576 C 724 510, 718 450, 686 385 C 668 348, 646 318, 622 292"
            fill="none"
            stroke="#3B211E"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Secondary twiglets */}
          <path d="M 702 475 C 718 446, 738 424, 758 408" fill="none" stroke="#3B211E" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 690 415 C 665 398, 644 388, 624 382" fill="none" stroke="#3B211E" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 672 365 C 696 346, 720 336, 742 332" fill="none" stroke="#3B211E" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M 652 332 C 625 325, 606 318, 588 308" fill="none" stroke="#3B211E" strokeWidth="1.9" strokeLinecap="round" />

          {/* Pointed botanical leaves */}
          {/* Top apical leaf */}
          <path
            d="M 622 292 C 602 276, 586 254, 578 232 C 602 240, 622 260, 622 292 Z"
            fill="url(#leafLitGrad)"
          />
          {/* Upper left leaf */}
          <path
            d="M 632 325 C 600 320, 570 304, 550 282 C 578 282, 610 296, 632 325 Z"
            fill="url(#leafGrad)"
          />
          {/* Upper right leaf */}
          <path
            d="M 674 362 C 704 334, 738 320, 772 318 C 750 344, 712 362, 674 362 Z"
            fill="url(#leafLitGrad)"
          />
          {/* Mid left leaf */}
          <path
            d="M 684 410 C 646 408, 610 392, 585 372 C 618 370, 654 384, 684 410 Z"
            fill="url(#leafGrad)"
          />
          {/* Mid right leaf */}
          <path
            d="M 704 468 C 734 434, 766 410, 792 396 C 774 432, 742 458, 704 468 Z"
            fill="url(#leafLitGrad)"
          />
          {/* Lower left leaf */}
          <path
            d="M 712 490 C 676 488, 645 474, 626 456 C 655 454, 686 468, 712 490 Z"
            fill="url(#leafGrad)"
          />
          {/* Lower right leaf */}
          <path
            d="M 718 520 C 744 494, 768 478, 788 470 C 774 498, 746 516, 718 520 Z"
            fill="url(#leafLitGrad)"
          />
        </g>

        {/* Subtle bottom-right decorative champagne curve */}
        <path
          d="M 885 718 C 1020 690, 1135 630, 1198 510"
          fill="none"
          stroke="#D8B58A"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
      </svg>

      {/* Mobile / Small Tablet subtle top burgundy radial bloom & arch hint */}
      <div
        className="md:hidden absolute -top-24 -right-24 h-72 w-72 rounded-full opacity-25"
        style={{
          background:
            'radial-gradient(circle, rgba(243,223,204,0.38) 0%, rgba(113,48,68,0.22) 48%, transparent 72%)',
        }}
      />
    </div>
  )
}
