# Apple Developer configuration for Build 9

Create these records under **AMT DIGITAL HEALTH LIMITED** (`WY6W336UZG`) before a signed archive. Do not store certificates, `.p8` keys, profiles or secrets in the repository.

| Component | Explicit identifier | Capability | Provisioning |
|---|---|---|---|
| Main iOS/iPadOS app | `uk.acutemedicine.acutemedicaltake` | App Groups | App Store profile; development profile for registered-device testing |
| WidgetKit extension | `uk.acutemedicine.acutemedicaltake.widgets` | App Groups | App Store extension profile; development profile for device testing |
| Shared container | `group.uk.acutemedicine.acutemedicaltake.shared` | App Group | Assign only to main app and widget extension |

LocalAuthentication, CryptoKit, Keychain, StoreKit 2, local notifications and App Intents need no additional portal capability. Apple Watch support is reserved for a later release and is not part of Build 9.

Configure the App Store Server Notifications V2 production and sandbox URLs to the verified AMT MRCP notification endpoint documented in `AMT-MRCP-PROMOTION.md`.

## Portal steps

1. Add App Group `group.uk.acutemedicine.acutemedicaltake.shared`.
2. Enable App Groups on the existing main App ID and select it.
3. Create the explicit Widget App ID and select the same App Group.
4. Regenerate development and App Store profiles after capability changes, or let automatic signing create them.
5. Confirm team `WY6W336UZG` on the app and widget targets; do not use a Personal Team.
6. For physical review, select the registered iPhone and run the `App` scheme. Registration is needed for development/ad hoc profiles, not TestFlight installation.

The upload workflow verifies the embedded profile, signed application identifier, App Group entitlement, versions/builds, absence of `armv7`, and App Store Connect export method.
