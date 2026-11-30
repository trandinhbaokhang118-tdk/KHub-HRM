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

    @objc func current(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.pending == nil else { call.reject("Đang đọc WiFi, vui lòng chờ."); return }
            let location = self.manager ?? CLLocationManager()
            self.manager = location
            location.delegate = self
            self.pending = call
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
    private func fail(_ message: String) { pending?.reject(message); pending = nil }
    private func read() {
        guard let call = pending else { return }
        guard manager?.accuracyAuthorization == .fullAccuracy else {
            fail("Bật Vị trí chính xác cho KHub để đọc WiFi."); return
        }
        // fetchCurrent is available on the iOS versions supported by Capacitor 8.
        NEHotspotNetwork.fetchCurrent { network in
            DispatchQueue.main.async {
                guard self.pending === call else { return }
                guard let network = network, !network.ssid.isEmpty, network.bssid != "00:00:00:00:00:00" else {
                    self.fail("Kết nối WiFi công ty và kiểm tra quyền vị trí chính xác."); return
                }
                call.resolve(["ssid": network.ssid, "bssid": network.bssid.uppercased(), "platform": "ios"])
                self.pending = nil
            }
        }
    }
}

@objc(KHubBridgeViewController)
class KHubBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() { bridge?.registerPluginInstance(KHubWifiPlugin()) }
}
