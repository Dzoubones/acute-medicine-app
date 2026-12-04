import Capacitor
import CryptoKit
import Foundation
import LocalAuthentication
import Security
import StoreKit
import WidgetKit

@objc(AMTNativeFeaturesPlugin)
final class AMTNativeFeaturesPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "AMTNativeFeaturesPlugin"
    let jsName = "AMTNativeFeatures"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "authenticate", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "loadSecureNotes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveSecureNotes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deleteSecureNotes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "updateSharedState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "consumePendingRoute", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getAMTProStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchaseAMTPro", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restoreAMTPro", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getAMTProPromotionTransaction", returnType: CAPPluginReturnPromise)
    ]

    private let appGroup = "group.uk.acutemedicine.acutemedicaltake.shared"
    private let keyAccount = "encrypted-notes-key-v1"
    private let keyService = "uk.acutemedicine.acutemedicaltake.secure-notes"
    private let amtProProductID = "uk.acutemedicine.acutemedicaltake.pro.lifetime"
    private var unlockedUntil = Date.distantPast

    @objc func authenticate(_ call: CAPPluginCall) {
        let context = LAContext()
        context.localizedCancelTitle = "Keep Locked"
        var error: NSError?
        guard context.canEvaluatePolicy(.deviceOwnerAuthentication, error: &error) else {
            call.reject("Device authentication is unavailable", nil, error)
            return
        }
        context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: call.getString("reason") ?? "Unlock encrypted notes") { [weak self] success, authError in
            DispatchQueue.main.async {
                guard success else { call.reject("Authentication cancelled", nil, authError); return }
                self?.unlockedUntil = Date().addingTimeInterval(120)
                call.resolve()
            }
        }
    }

    @objc func loadSecureNotes(_ call: CAPPluginCall) {
        guard isUnlocked(call) else { return }
        do {
            let url = try notesURL()
            guard FileManager.default.fileExists(atPath: url.path) else { call.resolve(["text": ""]); return }
            let sealed = try AES.GCM.SealedBox(combined: Data(contentsOf: url))
            let clear = try AES.GCM.open(sealed, using: try encryptionKey())
            call.resolve(["text": String(decoding: clear, as: UTF8.self)])
        } catch { call.reject("Unable to decrypt notes", nil, error) }
    }

    @objc func saveSecureNotes(_ call: CAPPluginCall) {
        guard isUnlocked(call) else { return }
        guard let text = call.getString("text") else { call.reject("Missing note text"); return }
        do {
            let sealed = try AES.GCM.seal(Data(text.utf8), using: try encryptionKey())
            guard let combined = sealed.combined else { throw NotesError.encryptionFailed }
            let url = try notesURL()
            try combined.write(to: url, options: [.atomic, .completeFileProtection])
            var values = URLResourceValues()
            values.isExcludedFromBackup = true
            var mutableURL = url
            try mutableURL.setResourceValues(values)
            call.resolve()
        } catch { call.reject("Unable to encrypt notes", nil, error) }
    }

    @objc func deleteSecureNotes(_ call: CAPPluginCall) {
        guard isUnlocked(call) else { return }
        do {
            let url = try notesURL()
            if FileManager.default.fileExists(atPath: url.path) { try FileManager.default.removeItem(at: url) }
            call.resolve()
        } catch { call.reject("Unable to delete notes", nil, error) }
    }

    @objc func updateSharedState(_ call: CAPPluginCall) {
        let favourites = call.getArray("favourites", String.self) ?? []
        let timer = call.getObject("activeTimer")
        let defaults = UserDefaults(suiteName: appGroup)
        defaults?.set(favourites, forKey: "favourites")
        defaults?.set(timer, forKey: "activeTimer")
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }

    @objc func consumePendingRoute(_ call: CAPPluginCall) {
        let defaults = UserDefaults(suiteName: appGroup)
        let route = defaults?.string(forKey: "pendingRoute") ?? ""
        defaults?.removeObject(forKey: "pendingRoute")
        call.resolve(["route": route])
    }

    @objc func getAMTProStatus(_ call: CAPPluginCall) {
        Task {
            do {
                let product = try await amtProProduct()
                let entitled = await hasAMTProEntitlement()
                call.resolve([
                    "available": true,
                    "entitled": entitled,
                    "productID": product.id,
                    "displayName": product.displayName,
                    "displayPrice": product.displayPrice
                ])
            } catch {
                call.resolve([
                    "available": false,
                    "entitled": await hasAMTProEntitlement(),
                    "productID": amtProProductID,
                    "message": "AMT Pro is temporarily unavailable. Please try again."
                ])
            }
        }
    }

    @objc func purchaseAMTPro(_ call: CAPPluginCall) {
        Task {
            do {
                let product = try await amtProProduct()
                switch try await product.purchase() {
                case .success(let verification):
                    guard case .verified(let transaction) = verification else {
                        call.reject("The App Store could not verify this purchase.")
                        return
                    }
                    let signedTransaction = verification.jwsRepresentation
                    await transaction.finish()
                    call.resolve([
                        "entitled": true,
                        "status": "purchased",
                        "signedTransaction": signedTransaction
                    ])
                case .pending:
                    call.resolve(["entitled": false, "status": "pending"])
                case .userCancelled:
                    call.resolve(["entitled": false, "status": "cancelled"])
                @unknown default:
                    call.reject("The App Store returned an unknown purchase result.")
                }
            } catch {
                call.reject("Unable to complete the purchase. Please try again.", nil, error)
            }
        }
    }

    @objc func restoreAMTPro(_ call: CAPPluginCall) {
        Task {
            do {
                try await AppStore.sync()
                if let entitlement = await amtProEntitlement() {
                    call.resolve([
                        "entitled": true,
                        "signedTransaction": entitlement.signedTransaction
                    ])
                } else {
                    call.resolve(["entitled": false])
                }
            } catch {
                call.reject("Unable to restore purchases. Please try again.", nil, error)
            }
        }
    }

    @objc func getAMTProPromotionTransaction(_ call: CAPPluginCall) {
        Task {
            guard let entitlement = await amtProEntitlement() else {
                call.reject("No verified AMT Pro Lifetime purchase was found for this Apple Account.")
                return
            }
            call.resolve([
                "entitled": true,
                "signedTransaction": entitlement.signedTransaction
            ])
        }
    }

    private func amtProProduct() async throws -> Product {
        guard let product = try await Product.products(for: [amtProProductID]).first else {
            throw StoreError.productUnavailable
        }
        return product
    }

    private func amtProEntitlement() async -> (transaction: Transaction, signedTransaction: String)? {
        for await result in Transaction.currentEntitlements {
            guard case .verified(let transaction) = result else { continue }
            if transaction.productID == amtProProductID && transaction.revocationDate == nil {
                return (transaction, result.jwsRepresentation)
            }
        }
        return nil
    }

    private func hasAMTProEntitlement() async -> Bool {
        await amtProEntitlement() != nil
    }

    private func isUnlocked(_ call: CAPPluginCall) -> Bool {
        guard Date() < unlockedUntil else { call.reject("Notes are locked"); return false }
        return true
    }

    private func notesURL() throws -> URL {
        let directory = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        return directory.appendingPathComponent("amt-notes-v1.bin", isDirectory: false)
    }

    private func encryptionKey() throws -> SymmetricKey {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: keyService, kSecAttrAccount as String: keyAccount, kSecReturnData as String: true]
        var result: CFTypeRef?
        if SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess, let data = result as? Data { return SymmetricKey(data: data) }
        let key = SymmetricKey(size: .bits256)
        let data = key.withUnsafeBytes { Data($0) }
        let add: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: keyService, kSecAttrAccount as String: keyAccount, kSecValueData as String: data, kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly]
        guard SecItemAdd(add as CFDictionary, nil) == errSecSuccess else { throw NotesError.keychainFailed }
        return key
    }
}

private enum NotesError: Error { case encryptionFailed, keychainFailed }
private enum StoreError: Error { case productUnavailable }
