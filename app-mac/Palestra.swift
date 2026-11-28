// Palestra per Mac: una finestra WebKit che apre l'app pubblicata su GitHub Pages.
// I dati (IndexedDB) restano in ~/Library/WebKit/it.palestra.mac, separati dai browser.
import AppKit
import WebKit

let indirizzo = URL(string: "https://amirmagliari-droid.github.io/palestra/")!

/// Registro in ~/Library/Logs/Palestra/stato.log: quale versione mostra la finestra, errori di caricamento.
func registra(_ testo: String) {
  let cartella = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Logs/Palestra", isDirectory: true)
  try? FileManager.default.createDirectory(at: cartella, withIntermediateDirectories: true)
  let file = cartella.appendingPathComponent("stato.log")
  let riga = "\(ISO8601DateFormatter().string(from: Date())) \(testo)\n"
  if let h = try? FileHandle(forWritingTo: file) {
    h.seekToEndOfFile(); h.write(riga.data(using: .utf8)!); try? h.close()
  } else {
    try? riga.write(to: file, atomically: true, encoding: .utf8)
  }
}

final class Controllore: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
  var finestra: NSWindow!
  var web: WKWebView!
  var errore: NSTextField?

  func applicationDidFinishLaunching(_ notification: Notification) {
    registra("avvio app \(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "")")
    costruisciMenu()
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .default()
    config.preferences.setValue(true, forKey: "developerExtrasEnabled")
    web = WKWebView(frame: .zero, configuration: config)
    web.navigationDelegate = self
    web.uiDelegate = self
    web.allowsBackForwardNavigationGestures = false
    web.setValue(false, forKey: "drawsBackground")

    finestra = NSWindow(
      contentRect: NSRect(x: 0, y: 0, width: 430, height: 880),
      styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
      backing: .buffered, defer: false)
    finestra.title = "Palestra"
    finestra.titlebarAppearsTransparent = true
    finestra.titleVisibility = .hidden
    finestra.backgroundColor = NSColor(red: 11 / 255, green: 11 / 255, blue: 12 / 255, alpha: 1)
    finestra.appearance = NSAppearance(named: .darkAqua)
    finestra.minSize = NSSize(width: 360, height: 560)
    finestra.contentView = web
    finestra.delegate = self
    finestra.center()
    finestra.setFrameAutosaveName("FinestraPalestra")
    finestra.makeKeyAndOrderFront(nil)
    NSApp.activate(ignoringOtherApps: true)
    carica()
  }

  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

  @objc func carica() {
    errore?.removeFromSuperview()
    errore = nil
    web.load(URLRequest(url: indirizzo, cachePolicy: .useProtocolCachePolicy))
  }

  // Senza rete: messaggio chiaro invece di una finestra vuota.
  func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
    registra("errore di caricamento: \(error.localizedDescription)")
    mostraErrore()
  }

  // Dopo il caricamento annota quale versione dell'app è sullo schermo.
  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak webView] in
      let js = "JSON.stringify({versione: window.__palestraVersione || 'vecchia (senza numero)', titolo: (document.querySelector('h1')||{}).textContent || null, grafica3: !!document.querySelector('.settimana, .eroe-allenamento, .testata-allenamento'), sw: !!(navigator.serviceWorker && navigator.serviceWorker.controller)})"
      webView?.evaluateJavaScript(js) { r, e in registra("mostrata: \((r as? String) ?? e?.localizedDescription ?? "?")") }
    }
  }

  /// Svuota solo la memoria della pagina (cache e service worker) e ricarica: allenamenti e misure restano.
  @objc func aggiornaForzato() {
    let tipi: Set<String> = [WKWebsiteDataTypeDiskCache, WKWebsiteDataTypeMemoryCache, WKWebsiteDataTypeFetchCache, WKWebsiteDataTypeServiceWorkerRegistrations]
    WKWebsiteDataStore.default().removeData(ofTypes: tipi, modifiedSince: .distantPast) { [weak self] in
      registra("aggiornamento forzato: cache svuotata")
      self?.carica()
    }
  }
  func mostraErrore() {
    guard errore == nil else { return }
    let t = NSTextField(wrappingLabelWithString: "Non riesco ad aprire Palestra.\nControlla la connessione e premi ⌘R per riprovare.")
    t.alignment = .center
    t.textColor = .secondaryLabelColor
    t.font = .systemFont(ofSize: 15)
    t.translatesAutoresizingMaskIntoConstraints = false
    web.addSubview(t)
    NSLayoutConstraint.activate([
      t.centerXAnchor.constraint(equalTo: web.centerXAnchor),
      t.centerYAnchor.constraint(equalTo: web.centerYAnchor),
      t.widthAnchor.constraint(lessThanOrEqualToConstant: 320),
    ])
    errore = t
  }

  // Link esterni nel browser, il resto dentro l'app.
  func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    if action.shouldPerformDownload { decisionHandler(.download); return }
    if let url = action.request.url, let host = url.host, host != indirizzo.host, url.scheme?.hasPrefix("http") == true {
      NSWorkspace.shared.open(url)
      decisionHandler(.cancel)
      return
    }
    decisionHandler(.allow)
  }

  func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
    decisionHandler(response.canShowMIMEType ? .allow : .download)
  }

  // Backup: «Salva backup» scarica un file → chiede dove salvarlo.
  func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
  func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
  func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
    let pannello = NSSavePanel()
    pannello.nameFieldStringValue = suggestedFilename
    pannello.directoryURL = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first
    pannello.beginSheetModal(for: finestra) { scelta in
      completionHandler(scelta == .OK ? pannello.url : nil)
    }
  }

  // «Ripristina» e «Aggiungi foto»: scelta dei file.
  func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
    let pannello = NSOpenPanel()
    pannello.allowsMultipleSelection = parameters.allowsMultipleSelection
    pannello.canChooseDirectories = false
    pannello.beginSheetModal(for: finestra) { scelta in
      completionHandler(scelta == .OK ? pannello.urls : nil)
    }
  }

  func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
    let a = NSAlert(); a.messageText = message
    a.beginSheetModal(for: finestra) { _ in completionHandler() }
  }

  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { carica() }

  func costruisciMenu() {
    let principale = NSMenu()
    let app = NSMenuItem(); principale.addItem(app)
    let menuApp = NSMenu()
    menuApp.addItem(withTitle: "Informazioni su Palestra", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
    menuApp.addItem(.separator())
    menuApp.addItem(withTitle: "Nascondi Palestra", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
    menuApp.addItem(.separator())
    menuApp.addItem(withTitle: "Esci da Palestra", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
    app.submenu = menuApp

    let modifica = NSMenuItem(); principale.addItem(modifica)
    let menuModifica = NSMenu(title: "Modifica")
    menuModifica.addItem(withTitle: "Annulla", action: Selector(("undo:")), keyEquivalent: "z")
    menuModifica.addItem(withTitle: "Ripeti", action: Selector(("redo:")), keyEquivalent: "Z")
    menuModifica.addItem(.separator())
    menuModifica.addItem(withTitle: "Taglia", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
    menuModifica.addItem(withTitle: "Copia", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
    menuModifica.addItem(withTitle: "Incolla", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
    menuModifica.addItem(withTitle: "Seleziona tutto", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
    modifica.submenu = menuModifica

    let vista = NSMenuItem(); principale.addItem(vista)
    let menuVista = NSMenu(title: "Vista")
    let ricarica = NSMenuItem(title: "Ricarica", action: #selector(carica), keyEquivalent: "r")
    ricarica.target = self
    menuVista.addItem(ricarica)
    let aggiorna = NSMenuItem(title: "Aggiorna all'ultima versione", action: #selector(aggiornaForzato), keyEquivalent: "R")
    aggiorna.target = self
    menuVista.addItem(aggiorna)
    vista.submenu = menuVista

    let finestre = NSMenuItem(); principale.addItem(finestre)
    let menuFinestre = NSMenu(title: "Finestra")
    menuFinestre.addItem(withTitle: "Riduci nel Dock", action: #selector(NSWindow.miniaturize(_:)), keyEquivalent: "m")
    menuFinestre.addItem(withTitle: "Chiudi", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
    finestre.submenu = menuFinestre
    NSApp.windowsMenu = menuFinestre
    NSApp.mainMenu = principale
  }
}

let app = NSApplication.shared
let controllore = Controllore()
app.delegate = controllore
app.setActivationPolicy(.regular)
app.run()
