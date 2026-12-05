package org.acutemedicaltake.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.SystemClock;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;

import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.Executor;
import java.util.function.Consumer;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name = "AMTNativeFeatures")
public class AMTNativeFeaturesPlugin extends Plugin implements PurchasesUpdatedListener {
    private static final String AMT_PRO_PRODUCT_ID = "amt_pro_lifetime";
    private static final String KEY_ALIAS = "amt-secure-notes-key-v1";
    private static final String NOTES_FILE = "amt-notes-v1.bin";
    private static final long UNLOCK_WINDOW_MS = 120_000L;

    private BillingClient billingClient;
    private boolean billingConnecting;
    private final List<BillingAction> billingQueue = new ArrayList<>();
    private PluginCall purchaseCall;
    private long unlockedUntilElapsed;

    private record BillingAction(PluginCall call, Runnable ready) {}

    @Override
    public void load() {
        billingClient = BillingClient.newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(
                PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()
            )
            .enableAutoServiceReconnection()
            .build();
    }

    @PluginMethod
    public void getAMTProStatus(PluginCall call) {
        withBilling(call, () -> queryOwnedPurchase(
            purchase -> queryProductDetails(
                details -> {
                    JSObject result = productResult(details, purchase != null);
                    call.resolve(result);
                },
                () -> {
                    JSObject result = new JSObject();
                    result.put("available", false);
                    result.put("entitled", purchase != null);
                    result.put("productID", AMT_PRO_PRODUCT_ID);
                    result.put("message", "AMT Pro is temporarily unavailable. Please try again.");
                    call.resolve(result);
                }
            ),
            message -> call.reject(message)
        ));
    }

    @PluginMethod
    public void purchaseAMTPro(PluginCall call) {
        String requestedProduct = call.getString("productID", AMT_PRO_PRODUCT_ID);
        if (!AMT_PRO_PRODUCT_ID.equals(requestedProduct)) {
            call.reject("Invalid AMT Pro product.");
            return;
        }
        if (purchaseCall != null) {
            call.reject("A purchase is already in progress.");
            return;
        }

        withBilling(call, () -> queryOwnedPurchase(
            owned -> {
                if (owned != null) {
                    resolvePurchase(call, owned, "restored");
                    return;
                }
                queryProductDetails(
                    details -> launchPurchase(call, details),
                    () -> call.reject("AMT Pro is not available from Google Play on this device.")
                );
            },
            message -> call.reject(message)
        ));
    }

    @PluginMethod
    public void restoreAMTPro(PluginCall call) {
        withBilling(call, () -> queryOwnedPurchase(
            purchase -> {
                if (purchase == null) {
                    JSObject result = new JSObject();
                    result.put("entitled", false);
                    call.resolve(result);
                } else {
                    resolvePurchase(call, purchase, "restored");
                }
            },
            message -> call.reject(message)
        ));
    }

    @PluginMethod
    public void getAMTProPromotionTransaction(PluginCall call) {
        withBilling(call, () -> queryOwnedPurchase(
            purchase -> {
                if (purchase == null || purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) {
                    call.reject("No verified AMT Pro Lifetime purchase was found for this Google Account.");
                    return;
                }
                call.resolve(purchaseProof(purchase, true, "owned"));
            },
            message -> call.reject(message)
        ));
    }

    @PluginMethod
    public void authenticate(PluginCall call) {
        if (!(getActivity() instanceof FragmentActivity activity)) {
            call.reject("Device authentication is unavailable.");
            return;
        }
        int authenticators = BiometricManager.Authenticators.BIOMETRIC_STRONG
            | BiometricManager.Authenticators.DEVICE_CREDENTIAL;
        BiometricManager manager = BiometricManager.from(getContext());
        if (manager.canAuthenticate(authenticators) != BiometricManager.BIOMETRIC_SUCCESS) {
            call.reject("Device authentication is unavailable.");
            return;
        }

        Executor executor = ContextCompat.getMainExecutor(getContext());
        BiometricPrompt prompt = new BiometricPrompt(activity, executor, new BiometricPrompt.AuthenticationCallback() {
            @Override
            public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                unlockedUntilElapsed = SystemClock.elapsedRealtime() + UNLOCK_WINDOW_MS;
                call.resolve();
            }

            @Override
            public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                call.reject("Authentication cancelled.");
            }
        });
        BiometricPrompt.PromptInfo promptInfo = new BiometricPrompt.PromptInfo.Builder()
            .setTitle("Unlock Acute Medical Take notes")
            .setSubtitle(call.getString("reason", "Use biometrics or your device passcode"))
            .setAllowedAuthenticators(authenticators)
            .build();
        prompt.authenticate(promptInfo);
    }

    @PluginMethod
    public void loadSecureNotes(PluginCall call) {
        if (!requireUnlocked(call)) return;
        try {
            File file = notesFile();
            JSObject result = new JSObject();
            if (!file.exists()) {
                result.put("text", "");
                call.resolve(result);
                return;
            }
            byte[] sealed = readAll(file);
            if (sealed.length < 14 || sealed[0] != 1) throw new IllegalStateException("Invalid notes file");
            int ivLength = sealed[1] & 0xff;
            if (ivLength < 12 || sealed.length <= 2 + ivLength) throw new IllegalStateException("Invalid notes file");
            byte[] iv = new byte[ivLength];
            byte[] ciphertext = new byte[sealed.length - 2 - ivLength];
            System.arraycopy(sealed, 2, iv, 0, ivLength);
            System.arraycopy(sealed, 2 + ivLength, ciphertext, 0, ciphertext.length);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, notesKey(), new GCMParameterSpec(128, iv));
            result.put("text", new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8));
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Unable to decrypt notes.");
        }
    }

    @PluginMethod
    public void saveSecureNotes(PluginCall call) {
        if (!requireUnlocked(call)) return;
        String text = call.getString("text");
        if (text == null) {
            call.reject("Missing note text.");
            return;
        }
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, notesKey());
            byte[] iv = cipher.getIV();
            byte[] ciphertext = cipher.doFinal(text.getBytes(StandardCharsets.UTF_8));
            try (FileOutputStream output = new FileOutputStream(notesFile(), false)) {
                output.write(1);
                output.write(iv.length);
                output.write(iv);
                output.write(ciphertext);
                output.getFD().sync();
            }
            call.resolve();
        } catch (Exception error) {
            call.reject("Unable to encrypt notes.");
        }
    }

    @PluginMethod
    public void deleteSecureNotes(PluginCall call) {
        if (!requireUnlocked(call)) return;
        File file = notesFile();
        if (file.exists() && !file.delete()) {
            call.reject("Unable to delete notes.");
            return;
        }
        call.resolve();
    }

    @PluginMethod
    public void updateSharedState(PluginCall call) {
        // Android currently has no home-screen widget. Keep the shared web API
        // compatible with iOS without persisting clinical workspace data twice.
        call.resolve();
    }

    @PluginMethod
    public void consumePendingRoute(PluginCall call) {
        JSObject result = new JSObject();
        String route = "";
        Intent intent = getActivity().getIntent();
        Uri data = intent == null ? null : intent.getData();
        if (data != null) {
            String section = data.getQueryParameter("amt_section");
            route = section == null ? "" : section;
            intent.setData(null);
        }
        result.put("route", route);
        call.resolve(result);
    }

    private void launchPurchase(PluginCall call, ProductDetails details) {
        List<ProductDetails.OneTimePurchaseOfferDetails> offers = details.getOneTimePurchaseOfferDetailsList();
        if (offers == null || offers.isEmpty()) {
            call.reject("AMT Pro is not currently available for purchase.");
            return;
        }
        ProductDetails.OneTimePurchaseOfferDetails offer = offers.get(0);
        BillingFlowParams.ProductDetailsParams productParams =
            BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(details)
                .setOfferToken(offer.getOfferToken())
                .build();
        BillingFlowParams params = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(Collections.singletonList(productParams))
            .build();
        purchaseCall = call;
        BillingResult result = billingClient.launchBillingFlow(getActivity(), params);
        if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
            purchaseCall = null;
            call.reject("Google Play could not start the purchase.");
        }
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, List<Purchase> purchases) {
        PluginCall call = purchaseCall;
        if (call == null) return;

        if (result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) {
            purchaseCall = null;
            JSObject response = new JSObject();
            response.put("entitled", false);
            response.put("status", "cancelled");
            call.resolve(response);
            return;
        }
        if (result.getResponseCode() == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            purchaseCall = null;
            queryOwnedPurchase(
                purchase -> {
                    if (purchase == null) call.reject("Google Play could not restore the existing purchase.");
                    else resolvePurchase(call, purchase, "restored");
                },
                message -> call.reject(message)
            );
            return;
        }
        if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
            purchaseCall = null;
            call.reject("Google Play could not complete the purchase.");
            return;
        }
        Purchase purchase = findAMTProPurchase(purchases);
        if (purchase == null) {
            purchaseCall = null;
            call.reject("Google Play did not return the AMT Pro purchase.");
            return;
        }
        purchaseCall = null;
        resolvePurchase(call, purchase, "purchased");
    }

    private void resolvePurchase(PluginCall call, Purchase purchase, String status) {
        if (purchase.getPurchaseState() == Purchase.PurchaseState.PENDING) {
            JSObject result = new JSObject();
            result.put("entitled", false);
            result.put("status", "pending");
            call.resolve(result);
            return;
        }
        if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) {
            call.reject("Google Play has not confirmed this purchase.");
            return;
        }
        if (purchase.isAcknowledged()) {
            call.resolve(purchaseProof(purchase, true, status));
            return;
        }
        AcknowledgePurchaseParams params = AcknowledgePurchaseParams.newBuilder()
            .setPurchaseToken(purchase.getPurchaseToken())
            .build();
        billingClient.acknowledgePurchase(params, acknowledgement -> {
            if (acknowledgement.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                call.resolve(purchaseProof(purchase, true, status));
            } else {
                call.reject("Google Play could not confirm the purchase. Use Restore Purchases and try again.");
            }
        });
    }

    private JSObject purchaseProof(Purchase purchase, boolean entitled, String status) {
        JSObject result = new JSObject();
        result.put("entitled", entitled);
        result.put("status", status);
        result.put("productID", AMT_PRO_PRODUCT_ID);
        result.put("purchaseToken", purchase.getPurchaseToken());
        result.put("orderId", purchase.getOrderId());
        result.put("purchaseTime", purchase.getPurchaseTime());
        return result;
    }

    private JSObject productResult(ProductDetails details, boolean entitled) {
        JSObject result = new JSObject();
        result.put("available", true);
        result.put("entitled", entitled);
        result.put("productID", AMT_PRO_PRODUCT_ID);
        result.put("displayName", details.getName());
        List<ProductDetails.OneTimePurchaseOfferDetails> offers = details.getOneTimePurchaseOfferDetailsList();
        if (offers != null && !offers.isEmpty()) {
            result.put("displayPrice", offers.get(0).getFormattedPrice());
        }
        return result;
    }

    private void queryProductDetails(Consumer<ProductDetails> success, Runnable failure) {
        QueryProductDetailsParams.Product product = QueryProductDetailsParams.Product.newBuilder()
            .setProductId(AMT_PRO_PRODUCT_ID)
            .setProductType(BillingClient.ProductType.INAPP)
            .build();
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
            .setProductList(Collections.singletonList(product))
            .build();
        billingClient.queryProductDetailsAsync(params, (result, queryResult) -> {
            List<ProductDetails> details = queryResult.getProductDetailsList();
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK
                && details != null && !details.isEmpty()) {
                success.accept(details.get(0));
            } else {
                failure.run();
            }
        });
    }

    private void queryOwnedPurchase(Consumer<Purchase> success, Consumer<String> failure) {
        QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP)
            .build();
        billingClient.queryPurchasesAsync(params, (result, purchases) -> {
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                failure.accept("Google Play purchases are temporarily unavailable. Please try again.");
                return;
            }
            success.accept(findAMTProPurchase(purchases));
        });
    }

    private Purchase findAMTProPurchase(List<Purchase> purchases) {
        if (purchases == null) return null;
        for (Purchase purchase : purchases) {
            if (purchase.getProducts().contains(AMT_PRO_PRODUCT_ID)
                && purchase.getPurchaseState() != Purchase.PurchaseState.UNSPECIFIED_STATE) {
                return purchase;
            }
        }
        return null;
    }

    private synchronized void withBilling(PluginCall call, Runnable ready) {
        if (billingClient == null) load();
        if (billingClient.isReady()) {
            ready.run();
            return;
        }
        billingQueue.add(new BillingAction(call, ready));
        if (billingConnecting) return;
        billingConnecting = true;
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult result) {
                List<BillingAction> queued;
                synchronized (AMTNativeFeaturesPlugin.this) {
                    billingConnecting = false;
                    queued = new ArrayList<>(billingQueue);
                    billingQueue.clear();
                }
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    for (BillingAction action : queued) action.ready().run();
                } else {
                    for (BillingAction action : queued) {
                        action.call().reject("Google Play Billing is unavailable on this device.");
                    }
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                // Automatic service reconnection is enabled. Pending actions are
                // retained until the setup callback succeeds or fails.
            }
        });
    }

    private boolean requireUnlocked(PluginCall call) {
        if (SystemClock.elapsedRealtime() >= unlockedUntilElapsed) {
            call.reject("Notes are locked.");
            return false;
        }
        return true;
    }

    private File notesFile() {
        return new File(getContext().getFilesDir(), NOTES_FILE);
    }

    private byte[] readAll(File file) throws Exception {
        try (FileInputStream input = new FileInputStream(file);
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[4096];
            int count;
            while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
            return output.toByteArray();
        }
    }

    private SecretKey notesKey() throws Exception {
        KeyStore keyStore = KeyStore.getInstance("AndroidKeyStore");
        keyStore.load(null);
        if (keyStore.containsAlias(KEY_ALIAS)) {
            return ((KeyStore.SecretKeyEntry) keyStore.getEntry(KEY_ALIAS, null)).getSecretKey();
        }
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(
            KEY_ALIAS,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
        )
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setRandomizedEncryptionRequired(true)
            .build());
        return generator.generateKey();
    }

    @Override
    protected void handleOnDestroy() {
        if (billingClient != null) billingClient.endConnection();
        super.handleOnDestroy();
    }
}
