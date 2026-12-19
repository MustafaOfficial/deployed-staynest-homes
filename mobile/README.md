# StayNest for Android

React Native 0.79 and Expo SDK 53. This directory is independent of the web build. Keep Render pointed at the desired server branch. No API key, database connection string or signing key belongs in this client.

## Test the app

The app opens in **live** mode at https://staynest-homes.onrender.com. The first request may take a minute if the web service is sleeping. Pull down to retry. Searches, details and account actions use the existing Express API. Signing up, saving favourites and publishing homes change real data.

Select **Try demo** at the top to test with three sample homes offline. Save a home, open the listing, choose check-in and check-out on the calendar and confirm. Check Trips, cancel a future stay or return to Explore. The sample stays and favourites remain on the device across launches. Use Account to clear them and Exit demo to return to the live service. No payment or network request is made for demo actions.

- The older react-refactoring server returns the complete catalogue. The app filters it on the device and supports accounts, favourites and adding a listing. It does not offer bookings or verify host ownership, so the app hides booking and editing controls. Its uploads may disappear after a server restart. An illustration appears for missing images.
- With the codex_improvements API, search and pagination run on the server. Guest accounts can reserve, cancel before arrival and review after departure. Hosts can manage their own listings and see reserved dates. The server applies UTC dates, excludes checkout from occupied nights and verifies the price. Prices follow the website's dollar display.

## Local build

Use Node 22.12+ or 24, JDK 17, Android SDK 35 with build tools 35.0.0, NDK 27.1.12297006 and CMake 3.22.1. Set ANDROID_HOME and JAVA_HOME. From this directory run the following on Linux or macOS.

```sh
npm ci
npm test
npx expo prebuild --platform android --no-install
cd android
NODE_ENV=production ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a
```

The generated APK is under android/app/build/outputs/apk/release/. Expo's generated project uses a development signing key by default. Use a private release key for distribution. Different signing keys require uninstalling the old test build first, which clears local demo data.

For an emulator or attached device, run npm run android from this directory. To target an isolated test API, set EXPO_PUBLIC_API_ORIGIN to the HTTPS server origin without /api before bundling. Expo embeds this public value at build time. The app uses the server session cookie and stores no passwords. Leave production credentials out of test builds.
