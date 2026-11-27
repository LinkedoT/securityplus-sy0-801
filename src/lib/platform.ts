import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'

export const isNative = Capacitor.isNativePlatform()
export const isAndroid = Capacitor.getPlatform() === 'android'
export const platformName = Capacitor.getPlatform()

export async function nativeGet(key: string): Promise<string | null> {
  if (!isNative) return null
  try {
    const { value } = await Preferences.get({ key })
    return value ?? null
  } catch {
    return null
  }
}

export async function nativeSet(key: string, value: string): Promise<void> {
  if (!isNative) return
  try {
    await Preferences.set({ key, value })
  } catch {
    /* stockage natif indisponible */
  }
}
