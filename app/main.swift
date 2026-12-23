// 바탕화면 아이콘 바로 위에 게임 창을 깐다. 파일은 목록만 읽고 절대 고치지 않는다.
import AppKit
import WebKit

final class Desk: NSWindow { override var canBecomeKey: Bool { true }; override var canBecomeMain: Bool { true } }
final class Web: WKWebView { override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true } }

final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandler {
    var window: Desk!
    let keep = CommandLine.arguments.contains("--keep-windows") // 다른 앱 창을 숨기지 않는다

    // Finder가 알려주는 실제 아이콘 위치. 허용하지 않으면 빈 값이고, 기본 격자를 쓴다
    func finderPositions() -> [String: CGPoint] {
        let src = """
        with timeout of 30 seconds
        tell application "Finder" to return {name, desktop position} of every item of desktop
        end timeout
        """
        var err: NSDictionary?
        guard let r = NSAppleScript(source: src)?.executeAndReturnError(&err), err == nil, r.numberOfItems == 2,
              let names = r.atIndex(1), let pos = r.atIndex(2), names.numberOfItems > 0 else {
            NSLog("Finder 위치를 읽지 못해 격자를 씁니다: %@", err ?? [:]); return [:]
        }
        var out: [String: CGPoint] = [:]
        for i in 1...names.numberOfItems {
            guard let n = names.atIndex(i)?.stringValue, let p = pos.atIndex(i), p.numberOfItems == 2 else { continue }
            out[n] = CGPoint(x: Double(p.atIndex(1)!.int32Value), y: Double(p.atIndex(2)!.int32Value))
        }
        return out
    }

    func icons(_ screen: NSScreen) -> [[String: Any]] {
        let fm = FileManager.default, keys: Set<URLResourceKey> = [.isDirectoryKey, .isPackageKey, .fileSizeKey]
        let dir = fm.urls(for: .desktopDirectory, in: .userDomainMask)[0]
        let urls: [URL]
        do { urls = try fm.contentsOfDirectory(at: dir, includingPropertiesForKeys: Array(keys), options: .skipsHiddenFiles) }
        catch { NSLog("바탕화면 목록을 읽지 못했습니다: %@", "\(error)"); return [] }
        let pos = urls.isEmpty ? [:] : finderPositions(), size = screen.frame.size, rows = max(1, Int((size.height - 180) / 105))
        return urls.sorted { $0.lastPathComponent < $1.lastPathComponent }.prefix(80).enumerated().map { i, u in
            let v = try? u.resourceValues(forKeys: keys)
            var p = CGPoint(x: Double(size.width) - 60 - 100 * Double(i / rows), y: 90 + 105 * Double(i % rows))
            if let q = pos[u.lastPathComponent], q.x >= 0, q.y >= 0, q.x <= size.width, q.y <= size.height { p = q }
            return ["name": u.lastPathComponent, "folder": v?.isDirectory == true && v?.isPackage != true, "size": v?.fileSize ?? 0, "x": p.x, "y": p.y]
        }
    }

    func applicationDidFinishLaunching(_ note: Notification) {
        guard let screen = NSScreen.screens.first else { return NSApp.terminate(nil) }
        let f = screen.frame, v = screen.visibleFrame
        let data: [String: Any] = ["items": icons(screen), "inset": ["top": f.maxY - v.maxY, "bottom": v.minY - f.minY, "left": v.minX - f.minX, "right": f.maxX - v.maxX]]
        let json = String(data: try! JSONSerialization.data(withJSONObject: data), encoding: .utf8)!
        let cfg = WKWebViewConfiguration()
        cfg.userContentController.addUserScript(WKUserScript(source: "window.DESKTOP=\(json)", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.mediaTypesRequiringUserActionForPlayback = [] // 시작 화면부터 음악을 튼다
        cfg.userContentController.add(self, name: "quit")
        let web = Web(frame: NSRect(origin: .zero, size: f.size), configuration: cfg)
        let game = Bundle.main.resourceURL!.appendingPathComponent("game")
        web.loadFileURL(game.appendingPathComponent("index.html"), allowingReadAccessTo: game)

        window = Desk(contentRect: f, styleMask: .borderless, backing: .buffered, defer: false)
        // 바탕화면 위젯은 아이콘보다 두 층 위에 있다. 그 위에 깔아 위젯을 가린다. 위젯 설정은 건드리지 않는다
        window.level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopIconWindow)) + 8)
        window.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
        window.isReleasedWhenClosed = false
        window.contentView = web
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(web)
        NSApp.activate()
        if !keep { NSWorkspace.shared.hideOtherApplications() }
        NSLog("AGI WAR 시작: 아이콘 %d개", (data["items"] as! [Any]).count)
    }
    func applicationWillTerminate(_ n: Notification) {
        guard !keep else { return }
        for a in NSWorkspace.shared.runningApplications where a.activationPolicy == .regular { a.unhide() }
    }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { NSApp.terminate(nil) }
}

let app = NSApplication.shared, delegate = App()
app.setActivationPolicy(.regular)
let bar = NSMenu(), item = NSMenuItem(), sub = NSMenu()
sub.addItem(withTitle: "AGI WAR 종료", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
item.submenu = sub; bar.addItem(item); app.mainMenu = bar
app.delegate = delegate
app.run()
