import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.aureliadigital.cireve',
  appName: 'CIREVE',
  webDir: 'dist',
  backgroundColor: '#0F1115',
  ios: { contentInset: 'never', backgroundColor: '#0F1115' },
  android: { backgroundColor: '#0F1115' },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1400,
      launchAutoHide: true,
      backgroundColor: '#0F1115',
      showSpinner: false,
      androidScaleType: 'CENTER_INSIDE',
    },
    StatusBar: { style: 'DARK', backgroundColor: '#0F1115' },
    LocalNotifications: { smallIcon: 'ic_stat_cireve', iconColor: '#D4AF6A' },
  },
}

export default config
