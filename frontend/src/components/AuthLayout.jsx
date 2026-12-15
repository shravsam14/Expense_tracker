import { motion } from 'framer-motion'
import AuthFooter from './auth/AuthFooter'
import AuthHeader from './auth/AuthHeader'
import FinancialIllustration from './auth/FinancialIllustration'
import HeroSection from './auth/HeroSection'

export default function AuthLayout({ children }) {
  return (
    <div
      className="et-auth-theme relative min-h-screen w-full overflow-x-hidden flex flex-col justify-between transition-colors duration-200"
      style={{ background: 'var(--auth-canvas-bg)' }}
    >
      {/* Full-viewport Architectural Arch, Glossy Floor, Pedestal, Coin Stacks & Botanical Illustration */}
      <FinancialIllustration />

      {/* Centered Content Grid Inside Edge-to-Edge Burgundy Canvas */}
      <div className="relative z-20 mx-auto w-full max-w-[1440px] flex-1 flex flex-col justify-between px-5 py-5 sm:px-9 sm:py-7 lg:px-14 xl:px-16 lg:py-9">
        {/* Minimal Top Navigation */}
        <AuthHeader />

        {/* Asymmetric Split: Hero Left + Parchment Auth Panel Right */}
        <main className="my-auto py-8 sm:py-10 lg:py-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-9 lg:gap-10">
          <div className="lg:w-[54%] flex items-center">
            <HeroSection />
          </div>

          <div className="w-full lg:w-[42%] flex justify-center lg:justify-end">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="w-full max-w-[410px] rounded-[24px] border px-6 py-7 sm:px-9 sm:py-8"
              style={{
                background: 'var(--auth-card-bg)',
                borderColor: 'var(--auth-card-border)',
                boxShadow: 'var(--auth-card-shadow)',
              }}
            >
              {children}
            </motion.div>
          </div>
        </main>

        {/* Bottom Tagline Footer */}
        <AuthFooter />
      </div>
    </div>
  )
}
