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
    backgroundColor: '#04241D',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2200,
      launchAutoHide: false,
      launchFadeOutDuration: 260,
      backgroundColor: '#04241D',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      splashFullScreen: true,
      splashImmersive: true,
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#04241D',
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_noor',
      iconColor: '#D4AF37',
      sound: 'adhan_makkah.mp3',
    },
  },
};

export default config;
