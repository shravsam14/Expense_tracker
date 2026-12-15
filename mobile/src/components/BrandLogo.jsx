import Svg, { Path, Rect } from 'react-native-svg'

export default function BrandLogo({ size = 38, color = '#D8B58A' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <Rect x="6" y="21" width="4.5" height="9" rx="1.2" fill={color} />
      <Rect x="13" y="16" width="4.5" height="14" rx="1.2" fill={color} />
      <Rect x="20" y="11" width="4.5" height="19" rx="1.2" fill={color} />
      <Path
        d="M5 17.5C11.5 15.8 18.2 11.4 25.5 5.2"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <Path
        d="M20.5 4.8H26V10.3"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  )
}
