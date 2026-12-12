import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ru.myworkshop.app',
  appName: 'MyWorkshop',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
  },
};

export default config;
