# Build iOS qua xtool trên Windows —04/12/2026

Theo yêu cầu dùng https://github.com/xtool-org/xtool. Đã clone nhánh pre/2.x vào `.run/xtool-beta` để đọc source/documentation; chưa buildIPA hoặc đổi sourceapp. xtoolbuildapp chứ không buildraứngdụngXcode.

Repo chính mô tả SwiftPM build/sign/install trên Linux/WSL. Bản2beta hỗ trợ .xcodeproj/.xcworkspace, nhưng tác giả ghi Linux/WSL chưa hỗ trợ đầy đủ assetcatalog/storyboard/appintents (https://github.com/xtool-org/xtool/pull/449). KHub dùng CapacitorSwiftPM8.6.3, App.xcodeproj, Main/LaunchScreen.storyboard; cần kiểm chứng hoặc tạo entrypointcode riêng nếu tool không compile storyboard, không xóa storyboard để giảbuildpass.

Máy hiện chỉ có WSLdocker-desktop, chưa có Ubuntu/Swiftxtooldevelopment. Hướng dẫn nhánh đãđọc yêu cầu Swifttoolchain, usbmuxd, Appleauthentication và Xcode.xip từ https://developer.apple.com/download/all/?q=Xcode đểtríchSDK. FileXIP chưa tìmthấy trongDownloads. Người dùng phải đăng nhập/đồngýđiềukhoảnApple đểtảifile;không gửi mật khẩu/2FA vàochat. Cầnkiểm supportedSDK/toolchain đúngrelease đãchọn trước cài.

Tài khoản/signing/phêduyệtentitlementWiFi vẫn cần dùbuild bằngxtool; không coi sideload kýthànhcông là BSSID hoạtđộng. KHub nativeentitlementwifi-info vàpasskeyassociateddomains phải được provisioninghỗtrợ. USBiPhone cầnTrust/DeveloperMode/phươngthứckếtnốiWSL, kiểmthiếtbịkhônglogUDID/PII. URLHTTPS appcần cùngoriginbackend; chưasyncconfigkhi chưachốtorigin.

Tiếp: nhậnđườngdẫnXcode.xip→chuẩnbịUbuntuWSLhoặcDockerdevriêng→càiSwift/xtoolbeta/SDK→thửbuildunsigned và xửlýtươngthíchCapacitor/storyboard→ngườidùngtựauthsigning→cài vàtestiPhone. Không thaydocker-desktop distro hoặc cấuhìnhKHubđangchạyđểlàmdevLinux.
