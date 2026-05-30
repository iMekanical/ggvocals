import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.zmbies.ggvocals',
  appName: 'ggVocals',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
}

export default config
