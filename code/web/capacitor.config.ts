import type { CapacitorConfig } from '@capacitor/cli';

// App Android của Mira (29/11/2026). Khuôn theo Vessel360 `code/web/capacitor.config.ts`.
// appId chốt khi tạo app trên Google Play thì KHÔNG đổi được nữa.
const config: CapacitorConfig = {
  appId: 'one.joybit.mira',
  appName: 'Mira',
  webDir: 'dist',
  backgroundColor: '#f3f6fc',
  // CAP_WEBDEBUG=1 chỉ cho bản thử trên máy thật (điều khiển WebView qua DevTools).
  android: {
    allowMixedContent: false,
    webContentsDebuggingEnabled: process.env.CAP_WEBDEBUG === '1',
  },
  plugins: {
    SplashScreen: { launchShowDuration: 600, backgroundColor: '#f3f6fc', showSpinner: false },
    StatusBar: { overlaysWebView: false, style: 'LIGHT', backgroundColor: '#f3f6fc' },
    // Đăng nhập Google: chỉ lấy ID token gửi máy chủ, không tạo phiên Firebase (lib/google.ts).
    FirebaseAuthentication: { skipNativeAuth: true, providers: ['google.com'] },
  },
};

export default config;
