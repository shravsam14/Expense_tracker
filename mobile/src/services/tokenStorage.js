import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

const TOKEN_STORAGE_KEY = 'expensetracker_jwt_token'

export async function getStoredToken() {
  if (Platform.OS === 'web') {
    try {
      return window.sessionStorage?.getItem(TOKEN_STORAGE_KEY) || null
    } catch {
      return null
    }
  }
  try {
    return await SecureStore.getItemAsync(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export async function setStoredToken(token) {
  if (!token) {
    await clearStoredToken()
    return
  }
  if (Platform.OS === 'web') {
    try {
      window.sessionStorage?.setItem(TOKEN_STORAGE_KEY, token)
    } catch {
      // Ignore storage error on restricted web contexts
    }
    return
  }
  await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token)
}

export async function clearStoredToken() {
  if (Platform.OS === 'web') {
    try {
      window.sessionStorage?.removeItem(TOKEN_STORAGE_KEY)
    } catch {
      // Ignore storage error
    }
    return
  }
  try {
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore delete errors if item wasn't set
  }
}
