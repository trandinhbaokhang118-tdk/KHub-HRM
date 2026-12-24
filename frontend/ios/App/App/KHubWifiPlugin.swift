import Capacitor
import CoreLocation
import NetworkExtension
import UIKit
import WebKit

@objc(KHubWifiPlugin)
public class KHubWifiPlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate {
    public let identifier = "KHubWifiPlugin"
    public let jsName = "KHubWifi"
    public let pluginMethods: [CAPPluginMethod] = ["current", "shortcut"].map {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }

    // Keep callback data local, one-shot and separate from native attendance proof.
    private static weak var receiver: KHubWifiPlugin?
    private var request: (id: String, call: CAPPluginCall, started: TimeInterval)?
    private var isKHub: Bool {
        guard let url = webView?.url else { return false }
        return url.scheme == "https" && url.host == "khub.io.vn" && (url.port ?? 443) == 443
    }
    private func finish(_ id: String, result: String? = nil, error: String = "Phím tắt chưa trả dữ liệu. Hãy thử lại.") {
        guard let item = request, item.id == id else { return }
        request = nil
        if let text = result, isKHub, ProcessInfo.processInfo.systemUptime - item.started < 90 {
            item.call.resolve(["text": text])
        } else {
            item.call.reject(error)
        }
    }
    static func receive(_ url: URL) -> Bool {
        guard url.scheme == "khub-wifi" else { return false }
        guard let owner = receiver, let item = owner.request,
              url.path == "/" + item.id, url.absoluteString.utf8.count < 2048 else { return true }
        if url.host == "success" {
            let values = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.filter { $0.name == "result" }
            owner.finish(item.id, result: values?.count == 1 ? values?.first?.value : nil)
        } else if url.host == "cancel" || url.host == "error" {
            owner.finish(item.id, error: "Đã hủy hoặc chưa cài đúng phím tắt KHub WiFi.")
        }
        return true
    }
    @objc func shortcut(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.isKHub, UIApplication.shared.applicationState == .active else {
                call.reject("Hãy mở KHub để lấy Wi-Fi."); return
            }
            if let old = self.request { self.finish(old.id) }
            let id = UUID().uuidString
            var link = URLComponents(string: "shortcuts://x-callback-url/run-shortcut")!
            link.queryItems = [URLQueryItem(name: "name", value: "KHub WiFi")] +
                ["success", "cancel", "error"].map {
                    URLQueryItem(name: "x-" + $0, value: "khub-wifi://" + $0 + "/" + id)
                }
            guard let url = link.url else { call.reject("Không thể mở Phím tắt."); return }
            Self.receiver = self
            self.request = (id, call, ProcessInfo.processInfo.systemUptime)
            DispatchQueue.main.asyncAfter(deadline: .now() + 90) { [weak self] in self?.finish(id) }
            UIApplication.shared.open(url, options: [:]) { ok in
                if !ok { self.finish(id, error: "Hãy cài ứng dụng Phím tắt của Apple.") }
            }
        }
    }
    private var manager: CLLocationManager?
    private var pending: CAPPluginCall?
    private var timeout: DispatchWorkItem?
    private var reading = false

    @objc func current(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.pending == nil else { call.reject("Đang đọc WiFi, vui lòng chờ."); return }
            guard CLLocationManager.locationServicesEnabled() else {
                call.reject("Bật Dịch vụ định vị trong Cài đặt > Quyền riêng tư & Bảo mật > Dịch vụ định vị."); return
            }
            let location = self.manager ?? CLLocationManager()
            self.manager = location
            location.delegate = self
            self.pending = call
            let deadline = DispatchWorkItem { [weak self] in
                guard let self = self, self.pending === call else { return }
                self.fail("Đọc WiFi quá lâu. Kiểm tra kết nối và quyền vị trí rồi thử lại.")
            }
            self.timeout = deadline
            DispatchQueue.main.asyncAfter(deadline: .now() + 30, execute: deadline)
            switch location.authorizationStatus {
            case .notDetermined: location.requestWhenInUseAuthorization()
            case .authorizedAlways, .authorizedWhenInUse: self.read()
            default: self.fail("Cấp quyền vị trí cho KHub trong Cài đặt để đọc WiFi.")
            }
        }
    }
    public func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        guard pending != nil else { return }
        switch manager.authorizationStatus {
        case .authorizedAlways, .authorizedWhenInUse: read()
        case .denied, .restricted: fail("Cần quyền vị trí để đọc WiFi công ty.")
        default: break
        }
    }
    private func clear() {
        timeout?.cancel()
        timeout = nil
        pending = nil
        reading = false
    }
    private func fail(_ message: String) {
        let call = pending
        clear()
        call?.reject(message)
    }
    // Diagnostic only. Only iOS can authorize access and report the actual access point.
    private func profileOmitsWifi() -> Bool {
        guard let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
              let data = try? Data(contentsOf: url),
              let start = data.range(of: Data("<?xml".utf8)),
              let end = data.range(of: Data("</plist>".utf8), in: start.lowerBound..<data.endIndex),
              let dict = try? PropertyListSerialization.propertyList(
                from: data.subdata(in: start.lowerBound..<end.upperBound), format: nil
              ) as? [String: Any],
              let entitlements = dict["Entitlements"] as? [String: Any] else { return false }
        return entitlements["com.apple.developer.networking.wifi-info"] as? Bool != true
    }

    private func read() {
        guard let call = pending, !reading else { return }
        guard manager?.accuracyAuthorization == .fullAccuracy else {
            fail("Bật Vị trí chính xác cho KHub để đọc WiFi."); return
        }
        reading = true
        // fetchCurrent is available on the iOS versions supported by Capacitor 8.
        NEHotspotNetwork.fetchCurrent { network in
            DispatchQueue.main.async {
                guard self.pending === call else { return }
                guard let network = network, !network.ssid.isEmpty, network.bssid != "00:00:00:00:00:00", network.bssid != "02:00:00:00:00:00" else {
                    if self.profileOmitsWifi() {
                        self.fail("Hồ sơ ký ứng dụng thiếu quyền đọc Wi-Fi. Chọn Đổi phương thức để dùng QR hoặc mã điểm danh.")
                    } else {
                        self.fail("iOS chưa trả thông tin Wi-Fi. Kiểm tra kết nối, Vị trí chính xác và quyền Access WiFi Information của bản cài.")
                    }
                    return
                }
                self.clear()
                call.resolve(["ssid": network.ssid, "bssid": network.bssid.uppercased(), "platform": "ios"])
            }
        }
    }
}

@objc(KHubBridgeViewController)
class KHubBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(KHubWifiPlugin())
        bridge?.registerPluginInstance(ShiftLocationPlugin())
    }
}
