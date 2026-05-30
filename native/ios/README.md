# iOS scaffold

Preferred path: Capacitor.

When ready to generate native files:

```bash
npm install -D @capacitor/cli
npm install @capacitor/core @capacitor/ios
npm run build
npx cap add ios
npm run ios:sync
npx cap open ios
```

The web app is intentionally microphone-first and requires iOS microphone usage strings once the native project is generated.
