import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const javascript = readFileSync('src/main.js', 'utf8');
const nativePlugin = readFileSync('ios/App/App/AMTNativeFeaturesPlugin.swift', 'utf8');
const productID = 'uk.acutemedicine.acutemedicaltake.pro.lifetime';

test('AMT Pro uses the App Store Connect product identifier', () => {
  assert.match(javascript, new RegExp(productID.replaceAll('.', '\\.')));
  assert.match(nativePlugin, new RegExp(productID.replaceAll('.', '\\.')));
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
  assert.match(javascript, /One benefit per verified original Apple purchase/);
  assert.match(javascript, /signedTransaction/);
});
