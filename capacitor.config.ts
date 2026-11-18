import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.movieStorage.com',
  appName: 'movies-storage',
  webDir: 'dist/test-angular/browser',
  plugins: {
    SystemBars: {
      insetsHandling: 'css',
      style: 'LIGHT'
    }
  }
};

export default config;
