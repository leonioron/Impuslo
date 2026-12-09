import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.impulso.metas',
  appName: 'Impulso',
  webDir: 'dist',
  backgroundColor: '#090D14',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_launcher_foreground',
      iconColor: '#10B981',
    },
  },
};

export default config;
