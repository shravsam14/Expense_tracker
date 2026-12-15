import { ArrowRight, CalendarPlus, Coins, PiggyBank, Plus, Wallet, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function QuickActionsCard({
  onAddExpense,
  onAddIncome,
  onCreateBudget,
  onAddSavings,
  onContributeSavings,
}) {
  const actions = [
    {
      id: 'expense',
      label: 'Add Expense',
      icon: Wallet,
      onClick: onAddExpense,
    },
    {
      id: 'income',
      label: 'Add Income',
      icon: Plus,
      onClick: onAddIncome,
    },
    {
      id: 'budget',
      label: 'Create Budget',
      icon: CalendarPlus,
      onClick: onCreateBudget,
    },
    {
      id: 'contribute',
      label: 'Contribute to Savings',
      icon: Coins,
      onClick: onContributeSavings,
    },
  ]

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full items-stretch">
      {/* Burgundy Quick Actions Panel */}
      <div
        className="lg:col-span-7 rounded-2xl border border-[#D8B58A]/22 p-5 sm:p-6 flex flex-col justify-between shadow-[var(--et-shadow-card)] min-w-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(84, 18, 38, 0.92) 0%, rgba(49, 8, 18, 0.96) 100%)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Zap className="h-4.5 w-4.5 text-[#D8B58A]" strokeWidth={1.9} />
            <h2 className="font-display text-lg font-medium text-[#F8EBDD]">
              Quick Actions
            </h2>
          </div>
          <span className="text-xs text-[#F3DFCC]/70">
            Log transactions or create goals in one tap
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 items-center">
          {actions.map((action) => {
            const Icon = action.icon
            return (
              <button
                key={action.id}
                type="button"
                onClick={action.onClick}
                className="flex w-full items-center gap-3 rounded-xl border border-[#D8B58A]/20 bg-[#260710]/55 px-4 py-3 text-left text-sm font-medium text-[#F8EBDD] transition-all hover:bg-[#713044]/65 hover:border-[#D8B58A]/45 active:scale-[0.99] cursor-pointer"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4A1021] text-[#D8B58A]">
                  <Icon className="h-4 w-4" strokeWidth={1.85} />
                </span>
                <span className="truncate">{action.label}</span>
              </button>
            )
          })}

          <button
            type="button"
            onClick={onAddSavings}
            className="sm:col-span-2 flex w-full items-center justify-between gap-3 rounded-xl border border-[#D8B58A]/35 bg-[#260710]/65 px-4 py-3 text-left text-sm font-medium text-[#F8EBDD] transition-all hover:bg-[#713044]/65 hover:border-[#D8B58A]/55 active:scale-[0.99] cursor-pointer"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4A1021] text-[#D8B58A]">
                <PiggyBank className="h-4 w-4" strokeWidth={1.85} />
              </span>
              <span className="truncate">Add Savings Goal</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#D8B58A]" />
          </button>
        </div>
      </div>

      {/* Decorative Brand Highlight Card */}
      <div
        className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-[#D8B58A]/22 p-5 sm:p-6 flex flex-col justify-between min-h-[210px] shadow-[var(--et-shadow-card)] min-w-0"
        style={{
          background:
            'linear-gradient(150deg, #4A1021 0%, #310812 58%, #260710 100%)',
        }}
      >
        {/* Mini Arched Showcase Illustration in Bottom-Right */}
        <svg
          aria-hidden="true"
          viewBox="0 0 240 240"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <radialGradient id="miniArchGlow" cx="35%" cy="45%" r="70%">
              <stop offset="0%" stopColor="#F8EBDD" />
              <stop offset="48%" stopColor="#F3DFCC" />
              <stop offset="100%" stopColor="#713044" stopOpacity="0.4" />
            </radialGradient>
            <linearGradient id="miniCoinGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6D4532" />
              <stop offset="50%" stopColor="#F3DFCC" />
              <stop offset="100%" stopColor="#583327" />
            </linearGradient>
          </defs>
          {/* Curved ivory niche */}
          <path
            d="M 145 240 L 145 148 A 62 62 0 0 1 255 148 L 255 240 Z"
            fill="url(#miniArchGlow)"
            opacity="0.88"
          />
          {/* Subtle decorative curve & sparkle */}
          <path
            d="M 12 108 Q 52 94 86 112"
            fill="none"
            stroke="#D8B58A"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          <circle cx="88" cy="108" r="2.2" fill="#D8B58A" />
          {/* Pedestal */}
          <rect x="92" y="196" width="128" height="22" rx="3" fill="#DEC4AE" opacity="0.92" />
          {/* Mini ascending coin stacks */}
          <rect x="108" y="182" width="18" height="14" rx="2" fill="url(#miniCoinGrad)" />
          <rect x="130" y="172" width="18" height="24" rx="2" fill="url(#miniCoinGrad)" />
          <rect x="152" y="159" width="18" height="37" rx="2" fill="url(#miniCoinGrad)" />
          {/* Mini botanical leaves */}
          <path
            d="M 206 196 C 208 164, 202 142, 192 122"
            fill="none"
            stroke="#3B211E"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <ellipse cx="182" cy="144" rx="14" ry="5.5" transform="rotate(-24 182 144)" fill="#3B211E" />
          <ellipse cx="212" cy="136" rx="15" ry="5.5" transform="rotate(20 212 136)" fill="#4A2B24" />
          <ellipse cx="186" cy="166" rx="13" ry="5" transform="rotate(-18 186 166)" fill="#3B211E" />
          <ellipse cx="215" cy="160" rx="14" ry="5" transform="rotate(18 215 160)" fill="#4A2B24" />
        </svg>

        <div className="relative z-10">
          <p className="font-display italic text-[22px] leading-snug text-[#F8EBDD]">
            Plan Better.
            <br />
            Live Brighter.
          </p>
        </div>

        <div className="relative z-10 pt-8">
          <Link
            to="/analytics"
            className="inline-flex items-center gap-2 rounded-full border border-[#D8B58A]/35 bg-[#260710]/85 px-4 py-2 text-xs font-semibold text-[#F8EBDD] hover:border-[#D8B58A] hover:bg-[#310812] transition-all"
          >
            <span>Explore More</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  )
}
