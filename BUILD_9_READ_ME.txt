ACUTE MEDICAL TAKE — BUILD 9
================================

Build 9 is based on the latest recoverable iPhone/iPad-only Build 8 source.
It retains StoreKit 2, the Apple-supplied AMT Pro Lifetime price, Restore
Purchases, Home/locked-feature links, the widget target, and the additional
Oncology, Renal, Dermatology and Toxicology Home sections.

AMT Pro purchaser benefit
-------------------------
Eligible product: uk.acutemedicine.acutemedicaltake.pro.lifetime
Benefit: 12 months AMT MRCP All Access (Part 1 + Part 2)
Previous verified purchasers: included through Restore Purchases
Existing MRCP access: promotional 365 days begin after its current end date
Automatic renewal: none

The app sends Apple's signed StoreKit transaction to the AMT MRCP server for
verification. It never places the signed transaction in a URL. The server
returns a short-lived claim link, where the purchaser signs in to the AMT MRCP
account that should receive the benefit.

Before TestFlight
-----------------
1. Deploy the matching AMT MRCP backend and additive database migration.
2. Configure App Store Server Notifications V2 for the AMT MRCP endpoint.
3. Update the product description, review notes, privacy policy and App Privacy
   answers in App Store Connect.
4. Run npm ci, npm test and npm run ios:sync.
5. Archive Build 9 and test a new sandbox purchase, Restore Purchases for an
   older purchase, an existing MRCP subscriber, a repeated claim and a refund.

Do not distribute Build 9 before the verification endpoint is live.
