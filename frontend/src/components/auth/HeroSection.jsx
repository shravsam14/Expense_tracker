import { motion } from 'framer-motion'
import FeatureHighlights from './FeatureHighlights'

export default function HeroSection() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="relative z-10 max-w-[440px]"
    >
      {/* Restrained champagne accent rule */}
      <div
        aria-hidden="true"
        className="h-[1.5px] w-12 bg-[#D8B58A]/75 mb-5 sm:mb-7"
      />

      <h1 className="font-auth-serif text-[36px] sm:text-[46px] lg:text-[52px] xl:text-[56px] font-semibold leading-[1.08] tracking-[-0.015em] text-[#F8EBDD]">
        Take Control of
        <br />
        Your{' '}
        <span className="italic font-medium text-[#E0B78C]">Finances</span>
      </h1>

      <p className="font-auth-sans mt-5 text-[14.5px] sm:text-[15.5px] leading-[1.6] text-[#CDB8AC] max-w-[360px]">
        Track expenses, plan your goals,
        <br className="hidden sm:inline" /> and build a brighter financial future.
      </p>

      <FeatureHighlights className="mt-8 sm:mt-11" />
    </motion.div>
  )
}
