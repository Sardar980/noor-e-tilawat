import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sardarmobeen.nooretilawat',
  appName: 'Noor-e-Tilawat',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    backgroundColor: '#052C20',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      backgroundColor: '#052C20',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#063729',
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_noor',
      iconColor: '#D4AF37',
      sound: 'adhan_makkah.mp3',
    },
  },
};

export default config;
