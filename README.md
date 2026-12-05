# Acute Medical Take — Mobile

Native iOS and Android mobile-app projects for https://www.acutemedicaltake.org.

## Current native iOS build

The `ios/` directory contains the review Xcode project for iPhone, iPad,
WidgetKit. Apple Watch support is reserved for a later release and is not
embedded in Build 7.

- Bundle ID: `uk.acutemedicine.acutemedicaltake`
- App name: `Acute Medical Take`
- Version: `1.0.0` (build `7`)
- Minimum iOS: 15.0
- Bundled offline-first interface; no production Capacitor `server.url`
- HTTPS-only, user-initiated links to `www.acutemedicaltake.org`
- Device-only Take Mode and optional local clinical timers
- CryptoKit/Keychain personal notes protected by device authentication
- iPhone/iPad widgets and App Intents
- Native AMT launcher icon and splash screen
- Swift Package Manager integration for Capacitor plugins

On a Mac, install dependencies and open the project in Xcode:

```bash
npm ci
npm run ios:sync
npm run ios:open
```

Select the Apple Developer team in Xcode before archiving. Signing credentials
and provisioning profiles are intentionally not stored in this repository.
See [Apple Developer configuration](docs/apple-developer-configuration.md),
[manual test plan](docs/manual-test-plan.md), and the
[future Apple Watch reservation](docs/FUTURE-APPLE-WATCH.md).

## Current native Android build

The repository now contains a real `android/` project that can be opened directly in Android Studio or built in GitHub Actions.

- App ID: `org.acutemedicaltake.app`
- App name: `Acute Medical Take`
- Version: `1.1.0` (`versionCode 2`)
- Minimum Android: API 26
- Compile SDK: API 36
- Target SDK: API 36
- Java: 21
- Android Gradle Plugin: 8.13.0
- Gradle used in CI: 8.14.3
- Bundled offline-first Capacitor interface; no production remote server URL
- Google Play Billing 9.1 for the `amt_pro_lifetime` one-time product
- Purchase restoration for previous Google Play purchasers
- Verified 12-month AMT MRCP Part 1 and Part 2 purchaser benefit
- Native AMT launcher icon
- Native splash screen
- Deep-link intent filters for `acutemedicaltake.org`
- Offline fallback screen

Google Play requires new apps and app updates to target Android 16 / API 36 from 31 August 2026, so this project is already configured for that requirement.

## Build the first installable APK automatically

Open the GitHub repository, select **Actions**, then select **Android build** and run the workflow if it is not already running.

The workflow installs the web dependencies, bundles the Capacitor app, and uses Android 16 SDK, JDK 21 and Gradle 8.14.3 to produce:

- `acute-medical-take-debug-apk` — installable Android APK for testing
- `acute-medical-take-release-aab-unsigned` — release App Bundle prepared for the later signing step

The debug APK can be installed on an Android device after allowing installation from the chosen source.

## Build locally in Android Studio

Open the `android/` directory in Android Studio. Install Android SDK Platform 36 and Build Tools 36.0.0 if prompted.

From a terminal you can also run:

```bash
gradle -p android assembleDebug
gradle -p android bundleRelease
```

Expected outputs:

```text
android/app/build/outputs/apk/debug/app-debug.apk
android/app/build/outputs/bundle/release/app-release.aab
```

## Google Play signing

The current release AAB is intentionally unsigned because the Play upload key must remain private. Before production submission, create or use an Android upload keystore, store it securely, configure release signing, and add the SHA-256 certificate fingerprint to the Digital Asset Links file at:

```text
https://www.acutemedicaltake.org/.well-known/assetlinks.json
```

Do not commit the keystore or its passwords to GitHub.

## Existing AMT mobile features

The web/native-ready layer already contains the Phase 1/2 work:

- Home, Search, Saved and More navigation
- Clinical pathway navigator
- Device-stored favourites
- Emergency and calculator shortcuts
- Offline emergency orientation material
- AMT Pro area
- Starter MRCP Part 2-style questions
- Answer explanations and pathway-review actions

The native Android activity now runs the bundled Phase 1/2 web shell directly inside Capacitor. Live clinical-reference pages open only after a user selects a clearly labelled external link.

## Android AMT Pro setup

Create the Google Play one-time product `amt_pro_lifetime` and set its UK base price to £9.99, with local pricing enabled for other markets. The app obtains the customer-facing price from Google Play and never hard-codes it.

The MRCP benefit preparation endpoint verifies the Google Play purchase token through the Android Publisher API. Production requires the matching backend service-account and authenticated Real-time Developer Notifications configuration described in the AMT MRCP deployment notes.

## Clinical governance

The app is an educational/clinical-reference interface to Acute Medical Take. Existing website clinical governance, source attribution, disclaimers and guideline provenance must remain visible. Offline summaries are deliberately concise and must not replace current local/national emergency algorithms. Paid AMT Pro education should remain clearly separated from emergency clinical reference content.
