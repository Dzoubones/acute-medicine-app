import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const config = readFileSync('capacitor.config.ts', 'utf8');
const plist = readFileSync('ios/App/App/Info.plist', 'utf8');
const project = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8');

test('production starts bundled assets and has no remote server URL', () => {
  assert.doesNotMatch(config, /server\s*:\s*\{/);
  assert.doesNotMatch(config, /url\s*:\s*['"]https:\/\/www\.acutemedicaltake\.org/);
});

test('build 9 removes the armv7 installability gate', () => {
  assert.doesNotMatch(plist, /<string>armv7<\/string>/);
});

test('Build 9 contains only the iPhone/iPad app and widget targets', () => {
  assert.match(project, /PRODUCT_BUNDLE_IDENTIFIER = uk\.acutemedicine\.acutemedicaltake;/);
  assert.match(project, /PRODUCT_BUNDLE_IDENTIFIER = uk\.acutemedicine\.acutemedicaltake\.widgets;/);
  assert.doesNotMatch(project, /AMTWatch|watchOS|watchos|Embed Watch Content/);
  assert.equal((project.match(/CURRENT_PROJECT_VERSION = 9;/g) || []).length, 4);
  assert.equal((project.match(/MARKETING_VERSION = 1\.1\.0;/g) || []).length, 4);
});

test('Build 9 has no active WatchConnectivity code or Watch scheme', () => {
  const nativePlugin = readFileSync('ios/App/App/AMTNativeFeaturesPlugin.swift', 'utf8');
  assert.doesNotMatch(nativePlugin, /WatchConnectivity|WCSession/);
  assert.throws(() => readFileSync('ios/App/App.xcodeproj/xcshareddata/xcschemes/AMTWatch.xcscheme', 'utf8'));
});

test('iOS verification and TestFlight workflows enforce Build 9 without watchOS', () => {
  const verification = readFileSync('.github/workflows/ios-verify.yml', 'utf8');
  const testflight = readFileSync('.github/workflows/ios-testflight.yml', 'utf8');
  assert.match(verification, /CURRENT_PROJECT_VERSION = 9;/);
  assert.match(verification, /CFBundleVersion[^\n]*\)" = '9'/);
  assert.doesNotMatch(verification, /-target AMTWatch/);
  assert.match(testflight, /default: '9'/);
  assert.match(testflight, /BUILD_NUMBER:.*'9'/);
});

test('Build 9 retains the four Build 8 specialties and their live categories', () => {
  const javascript = readFileSync('src/main.js', 'utf8');
  for (const specialty of ['Oncology', 'Renal', 'Dermatology', 'Toxicology']) {
    assert.match(javascript, new RegExp(`title: '${specialty}'`));
  }
  assert.match(javascript, /siteCategory: 'Oncological emergencies'/);
  assert.match(javascript, /siteCategory: 'Renal & metabolic'/);
  assert.match(javascript, /sections\.slice\(0, 12\)/);
});

test('Face ID copy and App Group entitlements are declared', () => {
  assert.match(plist, /NSFaceIDUsageDescription/);
  assert.match(readFileSync('ios/App/App/App.entitlements', 'utf8'), /group\.uk\.acutemedicine\.acutemedicaltake\.shared/);
  assert.match(readFileSync('ios/App/AMTWidgets/AMTWidgets.entitlements', 'utf8'), /group\.uk\.acutemedicine\.acutemedicaltake\.shared/);
});

test('Android 1.1.0 build 2 bundles the Capacitor app and Play Billing bridge', () => {
  const activity = readFileSync('android/app/src/main/java/org/acutemedicaltake/app/MainActivity.java', 'utf8');
  const plugin = readFileSync('android/app/src/main/java/org/acutemedicaltake/app/AMTNativeFeaturesPlugin.java', 'utf8');
  const gradle = readFileSync('android/app/build.gradle', 'utf8');
  assert.match(activity, /extends BridgeActivity/);
  assert.match(activity, /registerPlugin\(AMTNativeFeaturesPlugin\.class\)/);
  assert.match(gradle, /versionCode 2/);
  assert.match(gradle, /versionName '1\.1\.0'/);
  assert.match(plugin, /AMT_PRO_PRODUCT_ID = "amt_pro_lifetime"/);
});
