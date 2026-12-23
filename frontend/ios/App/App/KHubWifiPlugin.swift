import Capacitor
import CoreLocation
import NetworkExtension

@objc(KHubWifiPlugin)
public class KHubWifiPlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate {
    public let identifier = "KHubWifiPlugin"
    public let jsName = "KHubWifi"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "current", returnType: CAPPluginReturnPromise)]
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
                    self.fail("Kết nối WiFi công ty và kiểm tra quyền vị trí chính xác."); return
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
