import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const javascript = readFileSync('src/main.js', 'utf8');
const nativePlugin = readFileSync('ios/App/App/AMTNativeFeaturesPlugin.swift', 'utf8');
const androidPlugin = readFileSync('android/app/src/main/java/org/acutemedicaltake/app/AMTNativeFeaturesPlugin.java', 'utf8');
const androidGradle = readFileSync('android/app/build.gradle', 'utf8');
const productID = 'uk.acutemedicine.acutemedicaltake.pro.lifetime';
const androidProductID = 'amt_pro_lifetime';

test('AMT Pro uses the App Store Connect product identifier', () => {
  assert.match(javascript, new RegExp(productID.replaceAll('.', '\\.')));
  assert.match(nativePlugin, new RegExp(productID.replaceAll('.', '\\.')));
});

test('Android uses a Google Play one-time product and the current Billing Library', () => {
  assert.match(javascript, new RegExp(androidProductID));
  assert.match(androidPlugin, new RegExp(androidProductID));
  assert.match(androidGradle, /com\.android\.billingclient:billing:9\.1\.0/);
  assert.match(androidPlugin, /BillingClient\.ProductType\.INAPP/);
  assert.match(androidPlugin, /getOneTimePurchaseOfferDetailsList/);
});

test('purchase screen includes dynamic price, purchase, restore and feature list', () => {
  assert.match(javascript, /proProduct\.displayPrice/);
  assert.match(javascript, /Unlock AMT Pro/);
  assert.match(javascript, /Restore Purchases/);
  assert.match(javascript, /Complete clinical timer set/);
});

test('native StoreKit bridge loads, purchases and restores AMT Pro', () => {
  assert.match(nativePlugin, /Product\.products/);
  assert.match(nativePlugin, /product\.purchase\(\)/);
  assert.match(nativePlugin, /AppStore\.sync\(\)/);
  assert.match(nativePlugin, /Transaction\.currentEntitlements/);
  assert.match(nativePlugin, /jwsRepresentation/);
  assert.match(nativePlugin, /getAMTProPromotionTransaction/);
});

test('Home and locked features route to AMT Pro', () => {
  assert.match(javascript, /data-tab="pro"/);
  assert.match(javascript, /data-unlock-pro="timers"/);
  assert.match(javascript, /protectedTabs/);
});

test('verified AMT Pro purchases can claim one year of AMT MRCP Part 1 and Part 2', () => {
  assert.match(javascript, /https:\/\/www\.amtmrcp\.com\/api\/promotions\/amt-pro\/prepare/);
  assert.match(javascript, /Claim 12 months AMT MRCP/);
  assert.match(javascript, /Includes Part 1 and Part 2/);
  assert.match(javascript, /Existing MRCP access is extended by 365 days/);
  assert.match(javascript, /One benefit per verified original store purchase/);
  assert.match(javascript, /signedTransaction/);
  assert.match(javascript, /purchaseToken/);
  assert.match(javascript, /platform: 'android'/);
  assert.match(javascript, /org\.acutemedicaltake\.app/);
});

test('Android purchase, restore and previous-purchaser proof are wired natively', () => {
  assert.match(androidPlugin, /launchBillingFlow/);
  assert.match(androidPlugin, /queryPurchasesAsync/);
  assert.match(androidPlugin, /acknowledgePurchase/);
  assert.match(androidPlugin, /getAMTProPromotionTransaction/);
  assert.match(androidPlugin, /purchaseToken/);
});
