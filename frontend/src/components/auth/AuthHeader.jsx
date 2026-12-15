import { Link } from 'react-router-dom'
import BrandLogo from './BrandLogo'

export default function AuthHeader() {
  return (
    <header className="relative z-20 flex items-center justify-between gap-4">
      <Link
        to="/login"
        className="inline-flex items-center gap-3 sm:gap-4 focus:outline-none group"
      >
        <BrandLogo size="md" color="#F3DFCC" />

        <span
          aria-hidden="true"
          className="h-6 sm:h-7 w-px bg-[#D8B58A]/30"
        />

        <span className="font-auth-serif text-lg sm:text-[22px] font-medium tracking-tight text-[#F8EBDD] group-hover:text-[#D8B58A] transition-colors">
          ExpenseTracker
        </span>

        <span
          aria-hidden="true"
          className="hidden sm:inline-block h-5 w-px bg-[#D8B58A]/25"
        />

        <span className="hidden sm:inline-block font-auth-sans text-[11px] sm:text-xs tracking-[0.12em] text-[#CDB8AC]">
          Plan&nbsp;&nbsp;·&nbsp;&nbsp;Track&nbsp;&nbsp;·&nbsp;&nbsp;Grow
        </span>
      </Link>
    </header>
  )
}
