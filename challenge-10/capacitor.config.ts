import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.carlosorozco.rastro',
  appName: 'Rastro',
  webDir: 'dist',
  plugins: {
    LocalNotifications: { iconColor: '#1F6F4A' },
  },
};

export default config;
