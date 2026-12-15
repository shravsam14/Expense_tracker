function WalletLineIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 7.5C4 6.12 5.12 5 6.5 5H17.5C18.33 5 19 5.67 19 6.5V8.5H6.5C5.12 8.5 4 7.88 4 7.5Z" />
      <path d="M4 7.5V17.5C4 18.88 5.12 20 6.5 20H18.5C19.33 20 20 19.33 20 18.5V9.5C20 8.67 19.33 8 18.5 8H6.5" />
      <circle cx="16.5" cy="14" r="1.25" />
    </svg>
  )
}

function TargetLineIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="11.5" cy="12.5" r="7.5" />
      <circle cx="11.5" cy="12.5" r="4.2" />
      <circle cx="11.5" cy="12.5" r="1.2" fill="currentColor" />
      <path d="M12.5 11.5L19.5 4.5" />
      <path d="M16.5 4.5H19.5V7.5" />
    </svg>
  )
}

function GrowthLineIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 19V14.5H8V19" />
      <path d="M10.5 19V11.5H13.5V19" />
      <path d="M16 19V8.5H19V19" />
      <path d="M4.5 11.5C8.5 10.2 13 7.8 18.2 4.2" />
      <path d="M15.2 4H18.5V7.2" />
    </svg>
  )
}

const HIGHLIGHTS = [
  {
    id: 'track',
    Icon: WalletLineIcon,
    line1: 'Track',
    line2: 'Expenses',
  },
  {
    id: 'goals',
    Icon: TargetLineIcon,
    line1: 'Achieve',
    line2: 'Goals',
  },
  {
    id: 'grow',
    Icon: GrowthLineIcon,
    line1: 'Grow',
    line2: 'Smarter',
  },
]

export default function FeatureHighlights({ className = '' }) {
  return (
    <div
      className={`inline-flex items-stretch border-y border-[#D8B58A]/20 py-3 ${className}`}
    >
      {HIGHLIGHTS.map(({ id, Icon, line1, line2 }, index) => (
        <div key={id} className="flex items-stretch">
          <div className="flex flex-col items-center text-center px-4 sm:px-6 first:pl-1">
            <Icon className="h-6 w-6 text-[#D8B58A]" />
            <span className="mt-2 font-auth-sans text-[11.5px] sm:text-xs font-medium leading-[1.35] text-[#CDB8AC]">
              {line1}
              <br />
              {line2}
            </span>
          </div>
          {index < HIGHLIGHTS.length - 1 && (
            <div
              aria-hidden="true"
              className="w-px self-stretch bg-[#B99768]/30 my-0.5"
            />
          )}
        </div>
      ))}
    </div>
  )
}
