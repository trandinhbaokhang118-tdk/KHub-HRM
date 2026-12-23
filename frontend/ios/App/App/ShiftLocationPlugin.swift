import Capacitor
import CoreLocation
import UIKit
import WebKit

// The single-shift ticket is held only in memory. No web cookies or location history.
@objc(ShiftLocationPlugin)
public final class ShiftLocationPlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate {
    public let identifier = "ShiftLocationPlugin"
    public let jsName = "ShiftLocation"
    public let pluginMethods: [CAPPluginMethod] = ["begin", "end", "status", "check"].map {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }
    private let endpoint = URL(string: "https://khub.io.vn/api/v1/attendance-device/ios-presence")!
    private let network = URLSession(configuration: .ephemeral)
    private var manager: CLLocationManager?
    private var task: URLSessionDataTask?
    private var deadline: Timer?
    private var ticket = ""
    private var shift = ""
    private var phase = "off"
    private var until = 0.0
    private var next = 0.0
    private var generation = 0
    private var uptime: Double { ProcessInfo.processInfo.systemUptime }

    private func details() -> [String: Any] {
        ["running": manager != nil, "session_id": shift, "state": phase]
    }

    private func publish(_ value: String) {
        phase = value
        notifyListeners("change", data: details())
    }

    private func stop(_ reason: String) {
        generation += 1
        deadline?.invalidate()
        deadline = nil
        task?.cancel()
        task = nil
        manager?.stopUpdatingLocation()
        manager?.delegate = nil
        manager = nil
        ticket = ""
        shift = ""
        publish(reason)
    }

    @objc func begin(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let url = self.webView?.url, url.scheme == "https", url.host == "khub.io.vn",
                  (url.port ?? 443) == 443, UIApplication.shared.applicationState == .active,
                  let key = call.getString("ticket"), !key.isEmpty,
                  let sid = call.getString("session_id"), !sid.isEmpty,
                  let ttl = call.getDouble("expires_in"), ttl > 0 else {
                call.reject("Mở KHub trong ca và thử lại.")
                return
            }
            self.stop("off")
            let gps = CLLocationManager()
            self.manager = gps
            self.shift = sid
            self.ticket = key
            self.until = self.uptime + min(ttl, 86400)
            self.next = 0
            gps.delegate = self
            gps.desiredAccuracy = kCLLocationAccuracyNearestTenMeters
            gps.distanceFilter = kCLDistanceFilterNone
            gps.pausesLocationUpdatesAutomatically = false
            gps.showsBackgroundLocationIndicator = true
            self.deadline = Timer.scheduledTimer(withTimeInterval: min(ttl, 86400), repeats: false) { [weak self] _ in
                self?.stop("ended")
            }
            if gps.authorizationStatus == .notDetermined {
                self.publish("permission")
                gps.requestWhenInUseAuthorization()
            } else {
                self.locationManagerDidChangeAuthorization(gps)
            }
            if self.manager == nil { call.reject("Bật vị trí chính xác khi dùng KHub rồi thử lại.") }
            else { call.resolve(self.details()) }
        }
    }

    @objc func end(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.stop("off")
            call.resolve()
        }
    }

    @objc func status(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if self.manager != nil && self.uptime >= self.until { self.stop("ended") }
            call.resolve(self.details())
        }
    }

    @objc func check(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.next = 0
            call.resolve()
        }
    }

    public func locationManagerDidChangeAuthorization(_ gps: CLLocationManager) {
        guard gps === manager else { return }
        switch gps.authorizationStatus {
        case .authorizedAlways, .authorizedWhenInUse:
            guard gps.accuracyAuthorization == .fullAccuracy else { stop("denied"); return }
            gps.allowsBackgroundLocationUpdates = true
            gps.startUpdatingLocation()
            publish("waiting")
        case .notDetermined: break
        default: stop("denied")
        }
    }

    public func locationManager(_ gps: CLLocationManager, didFailWithError error: Error) {
        guard gps === manager else { return }
        if (error as? CLError)?.code == .denied { stop("denied") }
        else { publish("lost") }
    }

    public func locationManager(_ gps: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard gps === manager else { return }
        guard uptime < until else { stop("ended"); return }
        guard task == nil, uptime >= next, let point = locations.last,
              point.horizontalAccuracy > 0, abs(point.timestamp.timeIntervalSinceNow) < 20 else { return }
        next = uptime + 20
        // Check server-side shift, approved absences and revocation before sending a fix.
        send(nil, candidate: point)
    }

    private func send(_ fix: CLLocation?, candidate: CLLocation) {
        var body: [String: Any] = ["session_id": shift]
        if let point = fix {
            body["location"] = ["latitude": point.coordinate.latitude, "longitude": point.coordinate.longitude,
                                "accuracy": point.horizontalAccuracy, "timestamp": ISO8601DateFormatter().string(from: point.timestamp)] as [String: Any]
        }
        var request = URLRequest(url: endpoint, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 10)
        request.httpMethod = "POST"
        request.httpShouldHandleCookies = false
        request.setValue("Bearer " + ticket, forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try? JSONSerialization.data(withJSONObject: body)
        let run = generation
        let checkOnly = fix == nil
        task = network.dataTask(with: request) { [weak self] data, response, _ in
            DispatchQueue.main.async {
                guard let self = self, run == self.generation else { return }
                self.task = nil
                guard self.uptime < self.until else { self.stop("ended"); return }
                let code = (response as? HTTPURLResponse)?.statusCode ?? 0
                if [401,403,404,409,410].contains(code) { self.stop("ended"); return }
                guard code == 200, let data = data,
                      let result = try? JSONDecoder().decode(Reply.self, from: data) else {
                    self.next = self.uptime + 30
                    self.publish("lost")
                    return
                }
                self.until = min(self.until, self.uptime + result.expires_in)
                if checkOnly && result.state != "excused" && abs(candidate.timestamp.timeIntervalSinceNow) < 25 {
                    self.send(candidate, candidate: candidate)
                } else {
                    self.next = self.uptime + (result.state == "excused" ? 30 : max(5, result.due_in))
                    self.publish(result.state)
                }
            }
        }
        task?.resume()
    }

    private struct Reply: Decodable {
        let state: String
        let expires_in: Double
        let due_in: Double
    }
}
