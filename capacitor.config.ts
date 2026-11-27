import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.secplus.sy0801',
  appName: 'Security+ SY0-801',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsScrollBounce: false,
  },
  plugins: {
    Preferences: {
      preferAdvancedApi: true,
    },
  },
}

export default config
