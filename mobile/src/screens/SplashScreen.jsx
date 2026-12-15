import { LinearGradient } from 'expo-linear-gradient'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import BrandLogo from '../components/BrandLogo'
import { BRAND_COLORS } from '../theme/tokens'

export default function SplashScreen() {
  return (
    <LinearGradient
      colors={['#260710', '#310812', '#4A1021']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.glowOrb} />
      <View style={styles.content}>
        <View style={styles.logoFrame}>
          <BrandLogo size={54} color={BRAND_COLORS.champagne} />
        </View>
        <Text style={styles.wordmark}>ExpenseTracker</Text>
        <Text style={styles.tagline}>Plan · Track · Grow</Text>
        <ActivityIndicator
          size="small"
          color={BRAND_COLORS.champagne}
          style={styles.spinner}
        />
      </View>
      <Text style={styles.footerTag}>Better Decisions. A Wealthier You.</Text>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  glowOrb: {
    position: 'absolute',
    top: '22%',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(216, 181, 138, 0.08)',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoFrame: {
    width: 92,
    height: 92,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(216, 181, 138, 0.4)',
    backgroundColor: 'rgba(38, 7, 16, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  wordmark: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: 0.4,
    color: BRAND_COLORS.warmIvory,
  },
  tagline: {
    marginTop: 6,
    fontSize: 13,
    letterSpacing: 2.2,
    textTransform: 'uppercase',
    color: BRAND_COLORS.champagne,
  },
  spinner: {
    marginTop: 28,
  },
  footerTag: {
    fontSize: 12.5,
    fontStyle: 'italic',
    color: BRAND_COLORS.secondaryMuted,
  },
})
