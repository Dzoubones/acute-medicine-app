# Apple Watch — reserved for a future release

Build 7 does not contain or embed an Apple Watch app, WatchKit extension,
Watch scheme or active WatchConnectivity bridge.

The previously developed Watch source is intentionally retained in:

- `future-release/apple-watch/ios-source/AMTWatch/`
- `future-release/apple-watch/ios-source/AMTWatchExtension/`
- `future-release/apple-watch/ios-source/WatchAssets.xcassets/`
- `future-release/apple-watch/AMTWatch.xcscheme`
- `future-release/apple-watch/PhoneWatchConnectivity.swift.fragment`

These files are not referenced by the Build 7 Xcode project. Reintroduce them
only in a later app version after restoring the targets, signing identifiers,
embedding phases and the phone-side WatchConnectivity bridge.
