# AMT Pro purchaser benefit — Build 9

## Offer

- Eligible purchase: **AMT Pro Lifetime**
- Apple product ID: `uk.acutemedicine.acutemedicaltake.pro.lifetime`
- Benefit: **12 months of AMT MRCP All Access**
- Included examinations: **Part 1 and Part 2**
- Previous verified purchasers: included through **Restore Purchases**
- Automatic renewal: none
- Redemption limit: one AMT MRCP benefit per verified original Apple transaction and one per AMT MRCP account

## Secure activation flow

1. StoreKit 2 verifies the non-consumable purchase on the device.
2. The app sends StoreKit's signed JWS transaction to the AMT MRCP verification endpoint.
3. AMT MRCP verifies Apple's signature, bundle ID, product ID, environment, ownership and revocation state.
4. The server creates a short-lived single-use claim link. The signed transaction is never placed in the URL.
5. The purchaser signs in to AMT MRCP and confirms activation.
6. A historic AMT Pro purchase receives 365 days from the claim date. A new purchase receives 365 days from its purchase date. If the AMT MRCP account already has unexpired access, the promotional year starts after its latest recorded end date.

Refund and revocation notifications end an unstarted or active promotional grant. Existing Stripe subscriptions and purchases remain unchanged.

## Release dependencies

The matching AMT MRCP backend release and additive database migration must be live before Build 9 is distributed. Configure App Store Server Notifications V2 to:

`https://www.amtmrcp.com/api/apple/notifications`

Update the AMT Pro Lifetime App Store Connect description, review notes, public privacy policy and App Privacy answers before submission.
