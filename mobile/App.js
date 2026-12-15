import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider } from './src/context/AuthContext'
import { ThemeProvider, useTheme } from './src/context/ThemeContext'
import AppNavigator from './src/navigation/AppNavigator'

function RootShell() {
  const { colors } = useTheme()

  return (
    <>
      <StatusBar style={colors.statusBarStyle} />
      <AppNavigator />
    </>
  )
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <RootShell />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  )
}
