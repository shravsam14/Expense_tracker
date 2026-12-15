import {
  ChevronRight,
  KeyRound,
  LogOut,
  Settings,
  ShieldCheck,
  UserCheck,
} from 'lucide-react-native'
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import {
  AvatarBadge,
  BurgundyCard,
  GoldDivider,
  ScreenContainer,
  SurfaceCard,
  ThemeTogglePill,
} from '../../components/ThemedPrimitives'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { BRAND_COLORS } from '../../theme/tokens'
import { formatDisplayDate } from '../../utils/format'

export default function ProfileScreen({ navigation }) {
  const { user, profile, currency, avatarSource, logout } = useAuth()
  const { colors, isDark } = useTheme()

  const rootNav = navigation.getParent() || navigation

  const confirmLogout = () => {
    Alert.alert(
      'Sign out of ExpenseTracker?',
      'Your stored JWT authentication token on this device will be cleared.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: () => logout(),
        },
      ],
    )
  }

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <View>
            <Text style={[styles.eyebrow, { color: colors.accent }]}>Account</Text>
            <Text style={[styles.title, { color: colors.text }]}>Profile</Text>
          </View>
          <ThemeTogglePill />
        </View>

        <BurgundyCard style={styles.identityCard}>
          <View style={styles.identityRow}>
            <AvatarBadge
              source={avatarSource}
              fullName={user?.fullName}
              email={user?.email}
              size={66}
            />
            <View style={styles.identityText}>
              <Text style={styles.nameText} numberOfLines={1}>
                {user?.fullName || 'Member'}
              </Text>
              {profile?.displayName ? (
                <Text style={styles.displayBadgeText} numberOfLines={1}>
                  @{profile.displayName}
                </Text>
              ) : null}
              <Text style={styles.emailText} numberOfLines={1}>
                {user?.email}
              </Text>
            </View>
          </View>

          <GoldDivider style={styles.cardDivider} />

          <View style={styles.metaRow}>
            <View style={styles.metaChip}>
              <ShieldCheck size={14} color={BRAND_COLORS.champagne} />
              <Text style={styles.metaLabel}>JWT Secured</Text>
            </View>
            <View style={styles.metaChip}>
              <UserCheck size={14} color={BRAND_COLORS.champagne} />
              <Text style={styles.metaLabel}>
                {currency} · {isDark ? 'Burgundy Dark' : 'Warm Ivory'}
              </Text>
            </View>
          </View>
          {profile?.createdAt ? (
            <Text style={styles.memberSince}>
              Member since {formatDisplayDate(profile.createdAt)}
            </Text>
          ) : null}
        </BurgundyCard>

        <SurfaceCard style={styles.menuCard}>
          <Pressable
            onPress={() => rootNav.navigate('ProfileAndSettings')}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.menuItem,
              { borderColor: colors.border, opacity: pressed ? 0.78 : 1 },
            ]}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconBox, { backgroundColor: colors.accentSoft }]}>
                <Settings size={18} color={colors.accent} />
              </View>
              <View style={styles.menuTextCol}>
                <Text style={[styles.menuTitle, { color: colors.text }]}>
                  Profile &amp; Settings
                </Text>
                <Text style={[styles.menuDesc, { color: colors.textMuted }]}>
                  Profile picture upload, name, currency, theme &amp; alerts
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            onPress={() => rootNav.navigate('ChangePassword')}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.menuItem,
              { borderColor: colors.border, opacity: pressed ? 0.78 : 1 },
            ]}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconBox, { backgroundColor: colors.accentSoft }]}>
                <KeyRound size={18} color={colors.accent} />
              </View>
              <View style={styles.menuTextCol}>
                <Text style={[styles.menuTitle, { color: colors.text }]}>
                  Change Password
                </Text>
                <Text style={[styles.menuDesc, { color: colors.textMuted }]}>
                  Update your password securely with BCrypt verification
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <Pressable
            onPress={confirmLogout}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.menuItemLast,
              { opacity: pressed ? 0.78 : 1 },
            ]}
          >
            <View style={styles.menuLeft}>
              <View style={[styles.menuIconBox, { backgroundColor: colors.errorBg }]}>
                <LogOut size={18} color={colors.error} />
              </View>
              <View style={styles.menuTextCol}>
                <Text style={[styles.menuTitle, { color: colors.error }]}>Sign Out</Text>
                <Text style={[styles.menuDesc, { color: colors.textMuted }]}>
                  Clear SecureStore session on this device
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={colors.error} />
          </Pressable>
        </SurfaceCard>
      </ScrollView>
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 18,
    gap: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
  },
  identityCard: {
    gap: 10,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  identityText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  nameText: {
    fontSize: 20,
    fontWeight: '700',
    color: BRAND_COLORS.warmIvory,
  },
  displayBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: BRAND_COLORS.champagne,
  },
  emailText: {
    fontSize: 13,
    color: BRAND_COLORS.secondaryMuted,
  },
  cardDivider: {
    marginVertical: 4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(216, 181, 138, 0.35)',
    backgroundColor: 'rgba(38, 7, 16, 0.55)',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  metaLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: BRAND_COLORS.parchment,
  },
  memberSince: {
    fontSize: 11.5,
    color: BRAND_COLORS.secondaryMuted,
  },
  menuCard: {
    padding: 6,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuItemLast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 12,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextCol: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  menuDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
})
