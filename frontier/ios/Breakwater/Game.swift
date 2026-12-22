import UIKit
import WebKit
import AVFoundation
import os

@main final class App: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        try? AVAudioSession.sharedInstance().setCategory(.ambient, options: [.mixWithOthers])
        return true
    }
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name:"Breakwater", sessionRole:session.role)
        config.delegateClass = GameScene.self
        config.sceneClass = UIWindowScene.self
        return config
    }
}

final class GameScene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let screen = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene:screen)
        window.rootViewController = GameController()
        self.window = window
        window.makeKeyAndVisible()
    }
    func sceneWillResignActive(_ scene: UIScene) {
        (window?.rootViewController as? GameController)?.pause()
    }
}
final class GameController: UIViewController, WKScriptMessageHandler, WKNavigationDelegate {
    private var web: WKWebView!
    private let log = Logger(subsystem: "com.example.breakwater", category:"game")
    private let impact = UIImpactFeedbackGenerator(style:.medium)
    private let notice = UINotificationFeedbackGenerator()
    private let base = URL(string: "https://your-server.example.com/")!
    private var reloads = 0
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red:0.02, green:0.08, blue:0.11, alpha:1)
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.defaultWebpagePreferences.allowsContentJavaScript = true
        for key in ["feedback","invite"] { cfg.userContentController.add(self, name:key) }
        web = WKWebView(frame:view.bounds,configuration:cfg)
        web.navigationDelegate = self
        web.autoresizingMask = [.flexibleWidth,.flexibleHeight]
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.isOpaque = false
        web.isMultipleTouchEnabled = true
        web.allowsLinkPreview = false
        view.addSubview(web)
        openGame()
    }
    func openGame() {
        guard let path = Bundle.main.url(forResource:"Game", withExtension:"html"),
              let html = try? String(contentsOf:path, encoding:.utf8) else {
            log.error("Missing game bundle")
            return
        }
        web.loadHTMLString(html,baseURL:base)
    }
    func pause(){
        web?.evaluateJavaScript("window.dispatchEvent(new Event('blur'))")
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView){
        reloads += 1
        if reloads <= 2 { openGame() }
    }
    func userContentController(_ userContentController: WKUserContentController,didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let value = message.body as? String else {return}
        if message.name == "invite" {
            if value.hasPrefix(base.absoluteString + "#squad=") && value.count < 100 {
                UIPasteboard.general.string = value
                notice.notificationOccurred(.success)
            }
            return
        }
        switch value {
        case "ready":
            log.info("Breakwater ready")
            if let caches = FileManager.default.urls(for:.cachesDirectory, in:.userDomainMask).first {
                let version = Bundle.main.object(forInfoDictionaryKey:"CFBundleVersion") as? String ?? ""
                try? ("Game ready, build " + version).write(to:caches.appendingPathComponent("BreakwaterReady.txt"), atomically:true, encoding:.utf8)
            }
            impact.prepare()
            #if targetEnvironment(simulator)
            if ProcessInfo.processInfo.arguments.contains("-verifyRoom") {
                web.evaluateJavaScript("document.getElementById('online').click();document.getElementById('create').click()")
            }
            if ProcessInfo.processInfo.arguments.contains("-verifyMap") {
                web.evaluateJavaScript("""
                    document.getElementById('start').click();
                    window.advanceTime(120);
                    document.getElementById('chart').click();
                    document.getElementById('missionCard').innerText
                    """) { [weak self] result, _ in
                    if let mission = result as? String, mission.lowercased().contains("lifeboat seven") {
                        self?.log.info("Breakwater mission map OK")
                    }
                }
            } else if ProcessInfo.processInfo.arguments.contains("-verifyGame") {
                web.evaluateJavaScript("document.getElementById('start').click();window.advanceTime(120);JSON.parse(window.render_game_to_text()).mode") { [weak self] result,error in
                    if (result as? String) == "play" { self?.log.info("Breakwater gameplay OK") }
                }
            }
            #endif
        case "dash": impact.impactOccurred(intensity:0.55)
        case "success": notice.notificationOccurred(.success)
        case "hit": impact.impactOccurred(intensity:0.38)
        case "hurt": impact.impactOccurred(intensity:0.92)
        default: break
        }
    }
}
