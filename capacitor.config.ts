import type { CapacitorConfig } from '@capacitor/cli';

/// <reference types="@capacitor/preferences" />
/// <reference types="@capacitor/local-notifications" />
/// <reference types="@capacitor/toast" />
/// <reference types="@capacitor/clipboard" />
/// <reference types="@capacitor/camera" />
/// <reference types="@capacitor/geolocation" />
/// <reference types="@capacitor/dialog" />
/// <reference types="@capacitor/motion" />
/// <reference types="@capawesome-team/capacitor-android-battery-optimization" />
/// <reference types="@capawesome/capacitor-app-icon" />
/// <reference types="@capgo/capacitor-file-compressor" />

/// <reference types="@capawesome/capacitor-live-update" />

const liveUpdatePlugin = process.env.VITE_LIVE_UPDATE_PUBLIC_KEY
  ? {
      LiveUpdate: {
        appId: 'kiroku',
        publicKey: process.env.VITE_LIVE_UPDATE_PUBLIC_KEY,
        defaultChannel: 'production',
        readyTimeout: 10000,
        autoUpdateStrategy: 'none'
      }
    }
  : {}

const config: CapacitorConfig = {
  appId: 'app.kiroku.finance',
  appName: 'Kiroku',
  webDir: 'dist',
  plugins: {
    SecureStoragePlugin: {},
    Camera: {},
    Clipboard: {},
    Geolocation: {},
    LocalNotifications: {},
    Preferences: {},
    Toast: {},
    Dialog: {},
    Motion: {},
    AndroidBatteryOptimization: {},
    AppIcon: {},
    FileCompressor: {},
    BackgroundRunner: {
      label: 'kiroku.balance-alert',
      src: 'runners/balance-alert.js',
      event: 'balance-alert',
      repeat: true,
      interval: 15,
      autoStart: true
    },
    SystemBars: {
      insetsHandling: 'disable',
      style: 'DARK',
      hidden: false
    },
    ...liveUpdatePlugin
  },
  ...(process.env.CAPACITOR_DEV === 'true'
    ? {
        server: {
          url: 'http://localhost:5173',
          cleartext: true
        }
      }
    : {})
};

export default config;
