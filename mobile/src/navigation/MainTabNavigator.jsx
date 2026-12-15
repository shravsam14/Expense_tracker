import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import {
  ArrowLeftRight,
  BarChart3,
  CalendarDays,
  Compass,
  User,
} from 'lucide-react-native'
import { Platform, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AnalyticsScreen from '../screens/main/AnalyticsScreen'
import DashboardScreen from '../screens/main/DashboardScreen'
import PlannerScreen from '../screens/main/PlannerScreen'
import TransactionsScreen from '../screens/main/TransactionsScreen'
import ProfileScreen from '../screens/profile/ProfileScreen'
import { BRAND_COLORS } from '../theme/tokens'
import { useTheme } from '../context/ThemeContext'

const Tab = createBottomTabNavigator()

function renderTabIcon(IconComponent) {
  return ({ color, focused }) => (
    <View style={[styles.iconWrap, focused && styles.iconWrapFocused]}>
      <IconComponent size={20} color={color} strokeWidth={focused ? 2.25 : 1.85} />
    </View>
  )
}

export default function MainTabNavigator() {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 12 : 8)

  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.tabBarBorder,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 58 + bottomInset,
          paddingTop: 6,
          paddingBottom: bottomInset,
          elevation: 12,
          shadowColor: BRAND_COLORS.inkPlum,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.25,
          shadowRadius: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          letterSpacing: 0.2,
          marginTop: 2,
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'Dashboard',
          tabBarIcon: renderTabIcon(Compass),
        }}
      />
      <Tab.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{
          title: 'Analytics',
          tabBarIcon: renderTabIcon(BarChart3),
        }}
      />
      <Tab.Screen
        name="Planner"
        component={PlannerScreen}
        options={{
          title: 'Planner',
          tabBarIcon: renderTabIcon(CalendarDays),
        }}
      />
      <Tab.Screen
        name="Transactions"
        component={TransactionsScreen}
        options={{
          title: 'Transactions',
          tabBarIcon: renderTabIcon(ArrowLeftRight),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          tabBarIcon: renderTabIcon(User),
        }}
      />
    </Tab.Navigator>
  )
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 36,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapFocused: {
    backgroundColor: 'rgba(216, 181, 138, 0.14)',
  },
})
