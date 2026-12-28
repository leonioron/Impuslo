import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.impulso.metas',
  appName: 'Impulso',
  webDir: 'dist',
  backgroundColor: '#D7DFE6',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_launcher_foreground',
      iconColor: '#1D78B8',
    },
  },
};

export default config;
