package vn.khub.employee;

import android.Manifest;
import android.content.Context;
import android.location.LocationManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name = "KHubWifi", permissions = {
    @Permission(alias = "location", strings = {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION})
})
public class KHubWifiPlugin extends Plugin {
    @PluginMethod public void current(PluginCall call) {
        if (getPermissionState("location") != PermissionState.GRANTED) {
            requestPermissionForAlias("location", call, "locationResult");
            return;
        }
        read(call);
    }
    @PermissionCallback private void locationResult(PluginCall call) {
        if (getPermissionState("location") != PermissionState.GRANTED) {
            call.reject("Cần cấp quyền vị trí chính xác để đọc WiFi công ty.", "PERMISSION_DENIED");
            return;
        }
        read(call);
    }
    @SuppressWarnings("deprecation") private void read(PluginCall call) {
        try {
            LocationManager location = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 28 && !location.isLocationEnabled()) {
                call.reject("Bật dịch vụ vị trí trên điện thoại để đọc tên và địa chỉ WiFi.", "LOCATION_DISABLED");
                return;
            }
            ConnectivityManager manager = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
            Network network = manager.getActiveNetwork();
            NetworkCapabilities caps = manager.getNetworkCapabilities(network);
            if (caps == null || !caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) || caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) {
                call.reject("Kết nối WiFi công ty và tắt VPN trước khi chấm công.", "WIFI_REQUIRED");
                return;
            }
            WifiInfo info = null;
            if (Build.VERSION.SDK_INT >= 29 && caps.getTransportInfo() instanceof WifiInfo) info = (WifiInfo) caps.getTransportInfo();
            if (info == null || info.getSSID() == null || info.getSSID().equals(WifiManager.UNKNOWN_SSID)) {
                WifiManager wifi = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                info = wifi.getConnectionInfo();
            }
            String ssid = info == null ? null : info.getSSID();
            String bssid = info == null ? null : info.getBSSID();
            if (ssid == null || ssid.equals(WifiManager.UNKNOWN_SSID) || bssid == null || bssid.equals("02:00:00:00:00:00") || bssid.equals("00:00:00:00:00:00")) {
                call.reject("Không đọc được WiFi. Kiểm tra quyền vị trí chính xác và kết nối WiFi công ty.", "WIFI_UNAVAILABLE");
                return;
            }
            if (ssid.startsWith("\"") && ssid.endsWith("\"")) ssid = ssid.substring(1, ssid.length() - 1);
            JSObject result = new JSObject();
            result.put("ssid", ssid);
            result.put("bssid", bssid.toUpperCase(java.util.Locale.ROOT));
            result.put("platform", "android");
            call.resolve(result);
        } catch (SecurityException e) {
            call.reject("Cần cấp quyền vị trí chính xác cho KHub.", "PERMISSION_DENIED");
        } catch (Exception e) {
            call.reject("Chưa lấy được thông tin WiFi. Vui lòng thử lại.", "WIFI_UNAVAILABLE");
        }
    }
}
