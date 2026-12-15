export default function BrandLogo({
  size = 'md',
  color = '#F3DFCC',
  className = '',
}) {
  const dimensions = {
    sm: 26,
    md: 34,
    lg: 42,
  }[size] || 34

  return (
    <svg
      width={dimensions}
      height={dimensions}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Left ascending bar (cut cleanly beneath the growth arrow) */}
      <path
        d="M6.5 34V27.6C6.5 26.8 7.15 26.15 7.95 26.15H11.55C12.35 26.15 13 26.8 13 27.6V34H6.5Z"
        fill={color}
      />
      {/* Middle ascending bar (two-piece split along arrow diagonal) */}
      <path
        d="M16.5 34V23.2L23 19.3V34H16.5Z"
        fill={color}
      />
      <path
        d="M16.5 18.8V18.2C16.5 17.4 17.15 16.75 17.95 16.75H21.55C22.35 16.75 23 17.4 23 18.2V14.9L16.5 18.8Z"
        fill={color}
      />
      {/* Right tallest ascending bar (two-piece split along arrow diagonal) */}
      <path
        d="M26.5 34V16.9L33 12.1V34H26.5Z"
        fill={color}
      />
      <path
        d="M26.5 12.4V10.5C26.5 9.7 27.15 9.05 27.95 9.05H31.55C32.35 9.05 33 9.7 33 10.5V7.7L26.5 12.4Z"
        fill={color}
      />
      {/* Diagonal upward financial growth arrow */}
      <path
        d="M5.5 24.4C14.2 21.3 22.8 15.8 30.8 7.6"
        stroke={color}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M25.6 5.9L33.2 5.2L32.1 12.7L25.6 5.9Z"
        fill={color}
      />
    </svg>
  )
}
