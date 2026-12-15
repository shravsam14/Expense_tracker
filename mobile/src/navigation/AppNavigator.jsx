import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useMemo } from 'react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import SplashScreen from '../screens/SplashScreen'
import LoginScreen from '../screens/auth/LoginScreen'
import RegisterScreen from '../screens/auth/RegisterScreen'
import ChangePasswordScreen from '../screens/profile/ChangePasswordScreen'
import ProfileAndSettingsScreen from '../screens/profile/ProfileAndSettingsScreen'
import { BRAND_COLORS } from '../theme/tokens'
import MainTabNavigator from './MainTabNavigator'

const Stack = createNativeStackNavigator()

export default function AppNavigator() {
  const { isAuthenticated, isInitializing } = useAuth()
  const { colors, isDark, themeReady } = useTheme()

  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.accent,
        background: colors.background,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        notification: BRAND_COLORS.champagne,
      },
    }
  }, [colors, isDark])

  if (isInitializing || !themeReady) {
    return <SplashScreen />
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      {!isAuthenticated ? (
        <Stack.Navigator
          initialRouteName="Login"
          screenOptions={{
            headerShown: false,
            animation: 'fade_from_bottom',
            contentStyle: { backgroundColor: BRAND_COLORS.deepWine },
          }}
        >
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </Stack.Navigator>
      ) : (
        <Stack.Navigator
          initialRouteName="MainTabs"
          screenOptions={{
            headerStyle: {
              backgroundColor: BRAND_COLORS.deepWine,
            },
            headerTintColor: BRAND_COLORS.champagne,
            headerTitleStyle: {
              color: BRAND_COLORS.warmIvory,
              fontWeight: '700',
              fontSize: 17,
            },
            headerShadowVisible: false,
            headerBackTitleVisible: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen
            name="MainTabs"
            component={MainTabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="ProfileAndSettings"
            component={ProfileAndSettingsScreen}
            options={{ title: 'Profile & Settings' }}
          />
          <Stack.Screen
            name="ChangePassword"
            component={ChangePasswordScreen}
            options={{ title: 'Change Password' }}
          />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  )
}
