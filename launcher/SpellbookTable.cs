// Spellbook Table desktop app.
// Runs the same local server as server.ps1 (static files, deck-site proxy, Comprehensive Rules cache,
// exit endpoint) inside this program, opens the game in its own browser window (never Microsoft Edge), and shuts
// everything down when that window closes. A tray icon offers Open and Exit as a fallback.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Management;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;

[assembly: System.Reflection.AssemblyTitle("Spellbook Table")]
[assembly: System.Reflection.AssemblyProduct("Spellbook Table")]
[assembly: System.Reflection.AssemblyDescription("Watch AI pilots play Magic: The Gathering Commander")]
[assembly: System.Reflection.AssemblyVersion("1.0.0.0")]

static class SpellbookTable
{
    // (item 204) An honest client name for every site: the game never poses as a web browser
    const string UA = "SpellbookTable/1.0 (local deck viewer; no browser)";
    // (item 201) What the game's pages may load and call: their own files, Scryfall, Commander Spellbook and MTGJSON
    const string CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.scryfall.io; media-src 'self' data: blob:; connect-src 'self' https://api.scryfall.com https://*.scryfall.io https://backend.commanderspellbook.com https://mtgjson.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
    // (item 202) The most a friend's page may send in one request (a 200,000-character decklist fits)
    const int FriendBodyMax = 262144;
    static readonly HashSet<string> AllowedHosts = new HashSet<string>(StringComparer.OrdinalIgnoreCase) {
        "archidekt.com", "www.archidekt.com",
        "api2.moxfield.com", "api.moxfield.com", "moxfield.com", "www.moxfield.com",
        "www.mtggoldfish.com", "mtggoldfish.com",
        "tappedout.net", "deckstats.net",
        "magic.wizards.com", "media.wizards.com",
        "cedh-decklist-database.com", "www.cedh-decklist-database.com",
        "cubecobra.com", "www.cubecobra.com",
    };
    static readonly Dictionary<string, string> Mime = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase) {
        { ".html", "text/html; charset=utf-8" }, { ".js", "text/javascript; charset=utf-8" },
        { ".css", "text/css; charset=utf-8" }, { ".json", "application/json" }, { ".svg", "image/svg+xml" },
        { ".png", "image/png" }, { ".ico", "image/x-icon" }, { ".txt", "text/plain; charset=utf-8" },
        { ".jpg", "image/jpeg" }, { ".jpeg", "image/jpeg" }, { ".webp", "image/webp" },
    };

    static string AppDir, Root, Cache, DataDir, ProfileDir, Url;

    // Portable: the window's saved settings and the internet-play tool live in a "data" folder next to
    // the program, so copying the whole folder to another PC (or a USB stick) brings everything along.
    // If that folder can't be written (a read-only drive), fall back to this user's AppData.
    static string FindDataDir()
    {
        var local = Path.Combine(AppDir, "data");
        try
        {
            Directory.CreateDirectory(local);
            var probe = Path.Combine(local, ".write-test");
            File.WriteAllText(probe, "");
            File.Delete(probe);
            return local;
        }
        catch
        {
            var appData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            var fallback = Path.Combine(appData, "SpellbookTable");
            // (before 1.69.0 this folder was called CommanderTable: keep using it so nothing is lost)
            var older = Path.Combine(appData, "CommanderTable");
            if (!Directory.Exists(fallback) && Directory.Exists(older)) return older;
            Directory.CreateDirectory(fallback);
            return fallback;
        }
    }

    // WMI's LIKE treats [ ] _ % as wildcards; escape them so any folder name works
    static string LikeEscape(string s) { return s.Replace("[", "[[]").Replace("_", "[_]").Replace("%", "[%]").Replace("\\", "\\\\").Replace("'", "''"); }
    static HttpListener Listener;
    static NotifyIcon Tray;
    static volatile bool Quitting;

    [STAThread]
    static void Main(string[] args)
    {
        // --no-window: run just the server and tray icon (open the game in any browser yourself)
        var noWindow = Array.Exists(args, a => a.Equals("--no-window", StringComparison.OrdinalIgnoreCase));
        AppDir = AppDomain.CurrentDomain.BaseDirectory;
        Root = Path.GetFullPath(Path.Combine(AppDir, "public"));
        Cache = Path.Combine(AppDir, "cache");
        DataDir = FindDataDir();
        // Left behind by an update (the old program renames itself so the new one can be written)
        try { var old = Application.ExecutablePath + ".old"; if (File.Exists(old)) File.Delete(old); } catch { }
        var forced = Array.Find(args, a => a.StartsWith("--browser=", StringComparison.OrdinalIgnoreCase));
        if (forced != null) ForcedBrowser = forced.Substring("--browser=".Length).Trim('"');
        ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
        Application.EnableVisualStyles();

        if (!Directory.Exists(Root))
        {
            MessageBox.Show("The \"public\" folder wasn't found next to Spellbook Table.exe.\n\nKeep the program in the same folder as the game files. If you opened it from inside a .zip file, extract the whole zip first (right-click it, then Extract All…) and run Spellbook Table.exe from the extracted folder.", "Spellbook Table", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return;
        }
        // On a read-only drive the rules cache can't be refreshed, but the copy that came with the folder still works
        try { Directory.CreateDirectory(Cache); } catch { }

        // Only one copy at a time: a second launch just opens another window on the running game
        bool first;
        using (var mutex = new Mutex(true, "SpellbookTable.SingleInstance", out first))
        {
            if (!first) { OpenWindow(FindRunningUrl()); return; }

            if (!StartServer())
            {
                MessageBox.Show("Spellbook Table couldn't start its local server (ports 8777–8790 are all busy).", "Spellbook Table", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return;
            }
            try { File.WriteAllText(Path.Combine(DataDir, "running-url.txt"), Url); } catch { }
            SetupTray();
            if (!noWindow && OpenWindow(Url)) new Thread(WatchWindow) { IsBackground = true }.Start();
            Application.Run();
            Shutdown();
        }
    }

    // ---------- the game window (never Microsoft Edge)
    // The game opens in your default browser, unless that's Microsoft Edge, in which case another installed
    // browser is used. Chrome-family browsers (Chrome, Brave, Vivaldi, Chromium) open a tab-free app window
    // and Firefox opens its own window, each with a private profile kept in the data folder, separate from
    // your everyday browsing. --browser="C:\path\to\browser.exe" picks one yourself.
    static string ForcedBrowser;
    static readonly string[] Chromium = { "chrome.exe", "brave.exe", "vivaldi.exe", "chromium.exe" };

    static string DefaultBrowser()
    {
        try
        {
            var progId = Microsoft.Win32.Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\http\UserChoice", "ProgId", null) as string;
            if (progId == null) return null;
            var cmd = Microsoft.Win32.Registry.GetValue(@"HKEY_CLASSES_ROOT\" + progId + @"\shell\open\command", "", null) as string;
            if (cmd == null) return null;
            var m = Regex.Match(cmd, "^\\s*\"([^\"]+)\"|^\\s*(\\S+)");
            var exe = m.Groups[1].Success ? m.Groups[1].Value : m.Groups[2].Value;
            return File.Exists(exe) ? exe : null;
        }
        catch { return null; }
    }

    static bool IsEdge(string exe) { return Path.GetFileName(exe).Equals("msedge.exe", StringComparison.OrdinalIgnoreCase); }

    static string PickBrowser()
    {
        if (ForcedBrowser != null && File.Exists(ForcedBrowser) && !IsEdge(ForcedBrowser)) return ForcedBrowser;
        var def = DefaultBrowser();
        if (def != null && !IsEdge(def)) return def;
        var pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        var pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
        var local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        foreach (var p in new[] {
            Path.Combine(pf, @"Google\Chrome\Application\chrome.exe"), Path.Combine(pf86, @"Google\Chrome\Application\chrome.exe"), Path.Combine(local, @"Google\Chrome\Application\chrome.exe"),
            Path.Combine(pf, @"Mozilla Firefox\firefox.exe"), Path.Combine(pf86, @"Mozilla Firefox\firefox.exe"),
            Path.Combine(pf, @"BraveSoftware\Brave-Browser\Application\brave.exe"), Path.Combine(local, @"BraveSoftware\Brave-Browser\Application\brave.exe"),
            Path.Combine(local, @"Vivaldi\Application\vivaldi.exe"), Path.Combine(local, @"Chromium\Application\chrome.exe"),
        })
            if (File.Exists(p)) return p;
        return null;
    }

    // Returns true when the window can be watched (closing it quits the app)
    static bool OpenWindow(string url)
    {
        var browser = PickBrowser();
        if (browser == null)
        {
            try { Clipboard.SetText(url); } catch { }
            MessageBox.Show("Spellbook Table runs in a web browser, and the only one found is Microsoft Edge, which it doesn't use.\n\nOpen " + url + " in any other browser (the address is on your clipboard), or install a free browser such as Firefox or Chrome and start Spellbook Table again.\n\nTo quit, use Exit in the game or the tray icon by the clock.", "Spellbook Table", MessageBoxButtons.OK, MessageBoxIcon.Information);
            return false;
        }
        var name = Path.GetFileName(browser).ToLowerInvariant();
        if (Array.IndexOf(Chromium, name) >= 0)
        {
            ProfileDir = Path.Combine(DataDir, "BrowserProfile");
            Directory.CreateDirectory(ProfileDir);
            var args = string.Format("--app=\"{0}\" --user-data-dir=\"{1}\" --no-first-run --no-default-browser-check --disable-background-mode --window-size=1440,900", url, ProfileDir);
            Process.Start(new ProcessStartInfo(browser, args) { UseShellExecute = false });
            return true;
        }
        if (name == "firefox.exe")
        {
            ProfileDir = Path.Combine(DataDir, "FirefoxProfile");
            Directory.CreateDirectory(ProfileDir);
            // Quiet, private profile: no welcome pages, default-browser nagging or data reporting
            var prefs = Path.Combine(ProfileDir, "user.js");
            if (!File.Exists(prefs)) File.WriteAllText(prefs, string.Join("\n", new[] {
                "user_pref(\"browser.aboutwelcome.enabled\", false);",
                "user_pref(\"trailhead.firstrun.didSeeAboutWelcome\", true);",
                "user_pref(\"browser.startup.homepage_override.mstone\", \"ignore\");",
                "user_pref(\"startup.homepage_welcome_url\", \"\");",
                "user_pref(\"browser.shell.checkDefaultBrowser\", false);",
                "user_pref(\"datareporting.policy.dataSubmissionEnabled\", false);",
                "user_pref(\"datareporting.healthreport.uploadEnabled\", false);",
                "user_pref(\"toolkit.telemetry.enabled\", false);",
                "user_pref(\"toolkit.telemetry.reportingpolicy.firstRun\", false);",
                "user_pref(\"browser.newtabpage.activity-stream.feeds.telemetry\", false);",
                "user_pref(\"browser.tabs.warnOnClose\", false);",
            }) + "\n");
            Process.Start(new ProcessStartInfo(browser, string.Format("-profile \"{0}\" -no-remote -new-instance \"{1}\"", ProfileDir, url)) { UseShellExecute = false });
            return true;
        }
        // Any other browser: open the game in it normally (quit with Exit or the tray icon)
        Process.Start(new ProcessStartInfo(browser, "\"" + url + "\"") { UseShellExecute = false });
        return false;
    }

    // Browser processes running on our private profile
    static string WindowQuery() { return "SELECT ProcessId FROM Win32_Process WHERE CommandLine LIKE '%" + LikeEscape(ProfileDir) + "%'"; }

    static int WindowsOpen()
    {
        try { using (var q = new ManagementObjectSearcher(WindowQuery())) return q.Get().Count; }
        catch { return 1; } // if we can't tell, assume it's still open (the tray icon can always exit)
    }

    // When the game window (every browser process using our profile) is gone, quit
    static void WatchWindow()
    {
        Thread.Sleep(8000); // give the browser time to start
        int gone = 0;
        while (!Quitting)
        {
            gone = WindowsOpen() == 0 ? gone + 1 : 0;
            if (gone >= 2) { Quit(); return; }
            Thread.Sleep(1500);
        }
    }

    static void CloseWindow()
    {
        if (ProfileDir == null) return;
        try
        {
            using (var q = new ManagementObjectSearcher(WindowQuery()))
                foreach (ManagementObject m in q.Get())
                    try { Process.GetProcessById(Convert.ToInt32(m["ProcessId"])).Kill(); } catch { }
        }
        catch { }
    }

    static string FindRunningUrl()
    {
        try { return File.ReadAllText(Path.Combine(DataDir, "running-url.txt")).Trim(); } catch { return "http://localhost:8777/"; }
    }

    // ---------- tray icon
    static void SetupTray()
    {
        var menu = new ContextMenuStrip();
        menu.Items.Add("Open Spellbook Table", null, (s, e) => OpenWindow(Url));
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("Exit", null, (s, e) => Quit());
        Tray = new NotifyIcon
        {
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath) ?? SystemIcons.Application,
            Text = "Spellbook Table",
            ContextMenuStrip = menu,
            Visible = true,
        };
        Tray.DoubleClick += (s, e) => OpenWindow(Url);
    }

    static void Quit()
    {
        if (Quitting) return;
        Quitting = true;
        Application.Exit();
    }

    static void Shutdown()
    {
        Quitting = true;
        if (Tray != null) { Tray.Visible = false; Tray.Dispose(); }
        CloseWindow();
        try { Listener.Stop(); Listener.Close(); } catch { }
        try { if (Lan != null) Lan.Stop(); } catch { }
        try { if (Tunnel != null && !Tunnel.HasExited) Tunnel.Kill(); } catch { }
        try { File.Delete(Path.Combine(DataDir, "running-url.txt")); } catch { }
    }

    // ---------- local server (same endpoints as server.ps1)
    static bool StartServer()
    {
        for (int port = 8777; port <= 8790; port++)
        {
            var l = new HttpListener();
            l.Prefixes.Add("http://localhost:" + port + "/");
            try { l.Start(); } catch { l.Close(); continue; }
            Listener = l;
            Url = "http://localhost:" + port + "/";
            new Thread(ServeLoop) { IsBackground = true }.Start();
            return true;
        }
        return false;
    }

    static void ServeLoop()
    {
        while (!Quitting && Listener.IsListening)
        {
            HttpListenerContext ctx;
            try { ctx = Listener.GetContext(); } catch { return; }
            ThreadPool.QueueUserWorkItem(_ => Handle(ctx));
        }
    }

    static void Handle(HttpListenerContext ctx)
    {
        var req = ctx.Request;
        var path = Uri.UnescapeDataString(req.Url.AbsolutePath);
        try
        {
            // Other websites' pages can send simple requests to localhost; only the game's own page may use /api/
            // (the browser marks cross-site requests with Origin and Sec-Fetch-Site; HttpListener already
            // refuses Host headers other than localhost, which stops DNS rebinding)
            if (path.StartsWith("/api/") && Foreign(req)) { SendText(ctx, 403, "Only the Spellbook Table page on this computer can use this."); return; }
            if (path.StartsWith("/api/room/"))
            {
                var r = Room(req.HttpMethod, path, req.QueryString["seat"], req.QueryString["code"], ReadBody(req.InputStream, req.ContentLength64), true);
                Send(ctx, r.Status, r.Type, Encoding.UTF8.GetBytes(r.Body));
            }
            else if (path == "/api/fetch") Proxy(ctx);
            else if (path == "/api/img") CardImage(ctx);
            else if (path == "/api/imgcache") ImageCacheInfo(ctx);
            else if (path == "/api/library") Library(ctx);
            else if (path == "/api/backups") Backups(ctx);
            else if (path == "/api/update") Update(ctx);
            else if (path == "/api/edhtop16" && req.HttpMethod == "POST")
            {
                // EDHTop16's public GraphQL API only answers its own registered queries; we pass them through
                int status; string type;
                var body = PostRemote("https://edhtop16.com/api/graphql", ReadBody(req.InputStream, req.ContentLength64), out status, out type);
                Send(ctx, status, type, body);
            }
            else if (path == "/api/rules")
            {
                string source;
                var body = GetRules(out source);
                Send(ctx, 200, "text/plain", body, "X-Rules-Source", source ?? "");
            }
            else if (path == "/api/exit")
            {
                // The custom header forces a CORS preflight, so other websites can't shut the app down
                if (req.HttpMethod != "POST" || req.Headers["X-Spellbook-Table"] != "exit") SendText(ctx, 400, "Use the Exit button in the app.");
                else
                {
                    SendText(ctx, 200, "Spellbook Table has shut down.");
                    // Let the page show its goodbye message, then close the window and quit
                    new Thread(() => { Thread.Sleep(1200); Quit(); }) { IsBackground = true }.Start();
                }
            }
            else ServeFile(ctx, path);
        }
        catch (Exception e)
        {
            try { SendText(ctx, 502, e.Message); } catch { }
        }
    }

    static bool Foreign(HttpListenerRequest req)
    {
        var port = req.Url.Port;
        var origin = (req.Headers["Origin"] ?? "").ToLowerInvariant();
        if (origin != "" && origin != "http://localhost:" + port && origin != "http://127.0.0.1:" + port) return true;
        var site = (req.Headers["Sec-Fetch-Site"] ?? "").ToLowerInvariant();
        return site == "cross-site" || site == "same-site";
    }

    static void ServeFile(HttpListenerContext ctx, string path)
    {
        if (path == "/") path = "/index.html";
        // (Round 15, Phase 10) no drive letters, file streams (index.html::$DATA) or control characters
        if (Regex.IsMatch(path, "[:\\x00-\\x1f]")) { SendText(ctx, 404, "Not found"); return; }
        var full = Path.GetFullPath(Path.Combine(Root, path.TrimStart('/').Replace('/', '\\')));
        if (!full.StartsWith(Root.TrimEnd('\\') + "\\", StringComparison.OrdinalIgnoreCase) || !File.Exists(full)) { SendText(ctx, 404, "Not found"); return; }
        string type;
        if (!Mime.TryGetValue(Path.GetExtension(full), out type)) type = "application/octet-stream";
        Send(ctx, 200, type, File.ReadAllBytes(full));
    }

    static void Proxy(HttpListenerContext ctx)
    {
        Uri u;
        var target = ctx.Request.QueryString["url"];
        if (!Uri.TryCreate(target, UriKind.Absolute, out u) || u.Scheme != "https" || !AllowedHosts.Contains(u.Host))
        {
            SendText(ctx, 400, "That URL is not on the allowed deck-site list.");
            return;
        }
        int status; string type;
        var body = GetRemote(u.AbsoluteUri, out status, out type, true);
        Send(ctx, status, type, body, "X-Upstream-Status", status.ToString());
    }

    // (Round 15, Phase 11) Automatic backups the page makes, in data\backups: GET lists them, GET ?name= gives one,
    // POST ?name= saves, DELETE ?name= removes. The names are the page's own pattern, so nothing else can be read or written here.
    const int BackupMax = 60 * 1024 * 1024;
    static void Backups(HttpListenerContext ctx)
    {
        var dir = Path.Combine(DataDir, "backups");
        var req = ctx.Request;
        var name = req.QueryString["name"] ?? "";
        if ((name != "" || req.HttpMethod != "GET") && !Regex.IsMatch(name, @"\A(auto|before)-[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-z0-9]{4}\z")) { SendText(ctx, 400, "That isn't the name of a backup."); return; }
        var file = Path.Combine(dir, name + ".json");
        lock (LibraryLock)
        {
            if (req.HttpMethod == "GET")
            {
                if (name != "") { if (File.Exists(file)) Send(ctx, 200, "application/json", File.ReadAllBytes(file)); else SendText(ctx, 404, "Not found"); return; }
                var parts = new List<string>();
                if (Directory.Exists(dir))
                {
                    var files = new DirectoryInfo(dir).GetFiles("*.json");
                    Array.Sort(files, (a, b) => b.LastWriteTimeUtc.CompareTo(a.LastWriteTimeUtc));
                    foreach (var f in files) parts.Add("{\"name\":" + Js(Path.GetFileNameWithoutExtension(f.Name)) + ",\"bytes\":" + f.Length + ",\"modified\":" + Js(f.LastWriteTimeUtc.ToString("o")) + "}");
                }
                Send(ctx, 200, "application/json", Encoding.UTF8.GetBytes("[" + string.Join(",", parts) + "]"));
                return;
            }
            if (req.Headers["X-Spellbook-Table"] != "backups") { SendText(ctx, 400, "Use Backup in the app."); return; }
            if (req.HttpMethod == "POST")
            {
                if (req.ContentLength64 > BackupMax) { SendText(ctx, 413, "That backup is too big."); return; }
                var body = ReadBody(req.InputStream, req.ContentLength64);
                if (!body.StartsWith("{", StringComparison.Ordinal) || !body.EndsWith("}", StringComparison.Ordinal)) { SendText(ctx, 400, "That backup is cut off, so it was not saved."); return; }
                Directory.CreateDirectory(dir);
                var tmp = file + ".tmp";
                File.WriteAllText(tmp, body, new UTF8Encoding(false));
                if (File.Exists(file)) File.Replace(tmp, file, null); else File.Move(tmp, file);
                foreach (var kind in new[] { "auto", "before" })
                {
                    var old = new DirectoryInfo(dir).GetFiles(kind + "-*.json");
                    Array.Sort(old, (a, b) => b.LastWriteTimeUtc.CompareTo(a.LastWriteTimeUtc));
                    for (int i = kind == "auto" ? 10 : 3; i < old.Length; i++) old[i].Delete();
                }
                Send(ctx, 200, "application/json", Encoding.UTF8.GetBytes("{\"name\":" + Js(name) + "}"));
                return;
            }
            if (req.HttpMethod == "DELETE") { if (File.Exists(file)) File.Delete(file); Send(ctx, 200, "application/json", Encoding.UTF8.GetBytes("{}")); return; }
        }
        SendText(ctx, 405, "Use GET, POST or DELETE.");
    }

    // Deck library: plain-text decklists in data\decks, one file per deck, so they travel with the folder.
    // GET lists them (name, modified, text); POST ?name= saves the body; DELETE ?name= removes one.
    static readonly object LibraryLock = new object();
    static void Library(HttpListenerContext ctx)
    {
        var dir = Path.Combine(DataDir, "decks");
        var req = ctx.Request;
        var name = (req.QueryString["name"] ?? "").Trim();
        // File names: letters, digits, spaces and a few safe marks only
        var safe = Regex.Replace(name, "[^\\w ,.'&+()-]", "").Trim().TrimStart('.');
        if (safe.Length > 80) safe = safe.Substring(0, 80).Trim();
        // (Phase 10) names Windows keeps for devices can't be files
        if (Regex.IsMatch(safe, "^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\\..*)?$", RegexOptions.IgnoreCase)) safe = "";
        lock (LibraryLock)
        {
            if (req.HttpMethod == "GET")
            {
                var parts = new List<string>();
                if (Directory.Exists(dir))
                    foreach (var f in new DirectoryInfo(dir).GetFiles("*.txt"))
                        parts.Add("{\"name\":" + Js(Path.GetFileNameWithoutExtension(f.Name)) + ",\"modified\":" + Js(f.LastWriteTimeUtc.ToString("o")) + ",\"text\":" + Js(File.ReadAllText(f.FullName).Replace("\t", " ")) + "}");
                Send(ctx, 200, "application/json", Encoding.UTF8.GetBytes("[" + string.Join(",", parts) + "]"));
                return;
            }
            // The custom header forces a CORS preflight, so other websites can't change the library
            if (req.Headers["X-Spellbook-Table"] != "library") { SendText(ctx, 400, "Use the deck library in the app."); return; }
            if (safe.Length == 0) { SendText(ctx, 400, "The deck needs a name."); return; }
            var file = Path.Combine(dir, safe + ".txt");
            if (req.HttpMethod == "POST")
            {
                var body = ReadBody(req.InputStream, req.ContentLength64);
                if (body.Length > 200000) { SendText(ctx, 400, "That decklist is too long."); return; }
                Directory.CreateDirectory(dir);
                // (Phase 2O) a temporary file swapped in, so a save that fails part way leaves the last saved deck whole
                var tmp = file + ".tmp";
                File.WriteAllText(tmp, body, new UTF8Encoding(false));
                if (File.Exists(file)) File.Replace(tmp, file, null); else File.Move(tmp, file);
                Send(ctx, 200, "application/json", Encoding.UTF8.GetBytes("{\"name\":" + Js(safe) + "}"));
                return;
            }
            if (req.HttpMethod == "DELETE")
            {
                if (File.Exists(file)) File.Delete(file);
                Send(ctx, 200, "application/json", Encoding.UTF8.GetBytes("{}"));
                return;
            }
        }
        SendText(ctx, 405, "Use GET, POST or DELETE.");
    }

    // ---------- updates, only when asked: download a zip of a newer version from an address the user
    // chose (a GitHub release, for example), then copy its files over this folder. data\ is never touched,
    // every replaced file is first backed up to data\update\backup-<time>, and the running program is
    // renamed to "Spellbook Table.exe.old" so the new one can take its place after a restart.
    static readonly object UpdateLock = new object();
    static string LocalVersion() { var f = Path.Combine(AppDir, "VERSION"); return File.Exists(f) ? File.ReadAllText(f).Trim() : "unknown"; }
    static void Update(HttpListenerContext ctx)
    {
        var req = ctx.Request;
        var dir = Path.Combine(DataDir, "update");
        var urlFile = Path.Combine(dir, "source-url.txt");
        var zipFile = Path.Combine(dir, "download.zip");
        if (req.HttpMethod == "GET")
        {
            var saved = File.Exists(urlFile) ? File.ReadAllText(urlFile).Trim() : "";
            Send(ctx, 200, "application/json", Encoding.UTF8.GetBytes("{\"version\":" + Js(LocalVersion()) + ",\"url\":" + Js(saved) + "}"));
            return;
        }
        if (req.HttpMethod != "POST" || req.Headers["X-Spellbook-Table"] != "update") { SendText(ctx, 400, "Use the Updates window in the app."); return; }
        lock (UpdateLock)
        {
            var step = req.QueryString["step"];
            if (step == "check")
            {
                Uri u;
                var url = ReadBody(req.InputStream, req.ContentLength64).Trim();
                // (a plain http address only on this computer itself, 127.0.0.1: tests/servers.mjs serves its test zips there)
                if (!Uri.TryCreate(url, UriKind.Absolute, out u) || !(u.Scheme == "https" || (u.Scheme == "http" && u.Host == "127.0.0.1"))) { SendText(ctx, 400, "The update address must start with https://"); return; }
                int status; string type;
                var body = GetRemote(u.AbsoluteUri, out status, out type);
                if (status != 200) { SendText(ctx, 502, "The update address answered HTTP " + status + "."); return; }
                if (body.Length < 4 || body[0] != 'P' || body[1] != 'K') { SendText(ctx, 400, "That address didn't give a .zip file."); return; }
                // (item 183, item 203) the zip's SHA-256 must match the "<address>.sha256" published next to it: a missing or
                // different checksum is refused. That file comes from the same host, so it only proves the download is whole
                // and the one that host published; the Updates window shows the full SHA-256 and the host so the person can
                // compare it with the checksum in the release notes before Install.
                string digest;
                using (var sha = System.Security.Cryptography.SHA256.Create()) digest = BitConverter.ToString(sha.ComputeHash(body)).Replace("-", "").ToLowerInvariant();
                int sStatus; string sType;
                var sBody = GetRemote(u.AbsoluteUri + ".sha256", out sStatus, out sType);
                var sm = sStatus == 200 ? Regex.Match(Encoding.UTF8.GetString(sBody), @"\b[0-9a-fA-F]{64}\b") : Match.Empty;
                var published = sm.Success ? sm.Value.ToLowerInvariant() : "";
                if (published.Length == 0) { SendText(ctx, 400, "No checksum is published next to that update (" + u.AbsoluteUri + ".sha256), so it was not installed. SHA-256 of the download: " + digest + "."); return; }
                if (published != digest) { SendText(ctx, 400, "The download doesn't match its published checksum (SHA-256 " + digest + ", expected " + published + "). Nothing was installed."); return; }
                Directory.CreateDirectory(dir);
                File.WriteAllBytes(zipFile, body);
                string prefix, version; int count;
                var err = InspectUpdate(zipFile, out prefix, out version, out count);
                if (err != null) { File.Delete(zipFile); SendText(ctx, 400, err); return; }
                File.WriteAllText(urlFile, u.AbsoluteUri);
                Send(ctx, 200, "application/json", Encoding.UTF8.GetBytes("{\"version\":" + Js(version) + ",\"current\":" + Js(LocalVersion()) + ",\"files\":" + count + ",\"size\":" + body.Length + ",\"sha256\":" + Js(digest) + ",\"verified\":true,\"host\":" + Js(u.Host.ToLowerInvariant()) + ",\"checksumUrl\":" + Js(u.AbsoluteUri + ".sha256") + "}"));
                return;
            }
            if (step == "apply")
            {
                if (!File.Exists(zipFile)) { SendText(ctx, 400, "Check for an update first."); return; }
                string prefix, version; int count;
                var err = InspectUpdate(zipFile, out prefix, out version, out count);
                if (err != null) { SendText(ctx, 400, err); return; }
                var stamp = DateTime.Now.ToString("yyyyMMdd-HHmmss");
                var backup = Path.Combine(dir, "backup-" + stamp);
                int changed = 0;
                var root = Path.GetFullPath(AppDir);
                using (var zip = System.IO.Compression.ZipFile.OpenRead(zipFile))
                {
                    foreach (var e in zip.Entries)
                    {
                        var rel = e.FullName.Replace('\\', '/');
                        if (!rel.StartsWith(prefix) || rel.EndsWith("/")) continue;
                        rel = rel.Substring(prefix.Length);
                        if (rel.Length == 0 || rel.StartsWith("data/", StringComparison.OrdinalIgnoreCase)) continue;
                        var target = Path.GetFullPath(Path.Combine(root, rel.Replace('/', '\\')));
                        if (!target.StartsWith(root.TrimEnd('\\') + "\\", StringComparison.OrdinalIgnoreCase)) continue;
                        byte[] bytes;
                        using (var s = e.Open()) using (var ms = new MemoryStream()) { s.CopyTo(ms); bytes = ms.ToArray(); }
                        if (File.Exists(target))
                        {
                            var old = File.ReadAllBytes(target);
                            if (old.Length == bytes.Length && System.Linq.Enumerable.SequenceEqual(old, bytes)) continue;
                            var b = Path.Combine(backup, rel.Replace('/', '\\'));
                            Directory.CreateDirectory(Path.GetDirectoryName(b));
                            File.WriteAllBytes(b, old);
                            // A running program can't be overwritten, but it can be renamed out of the way
                            if (target.Equals(Application.ExecutablePath, StringComparison.OrdinalIgnoreCase))
                            {
                                var moved = target + ".old";
                                if (File.Exists(moved)) File.Delete(moved);
                                File.Move(target, moved);
                            }
                        }
                        Directory.CreateDirectory(Path.GetDirectoryName(target));
                        File.WriteAllBytes(target, bytes);
                        changed++;
                    }
                }
                File.Delete(zipFile);
                Send(ctx, 200, "application/json", Encoding.UTF8.GetBytes("{\"changed\":" + changed + ",\"version\":" + Js(LocalVersion()) + ",\"backup\":" + Js(changed > 0 ? "data\\update\\backup-" + stamp : "") + "}"));
                return;
            }
        }
        SendText(ctx, 400, "Unknown step.");
    }
    // A usable update zip has the game's files (public/index.html at least), possibly inside one top folder
    static string InspectUpdate(string zipFile, out string prefix, out string version, out int count)
    {
        prefix = null; version = "unknown"; count = 0;
        try
        {
            using (var zip = System.IO.Compression.ZipFile.OpenRead(zipFile))
            {
                foreach (var e in zip.Entries)
                {
                    var n = e.FullName.Replace('\\', '/');
                    if (n.EndsWith("public/index.html") && (prefix == null || n.Length < prefix.Length + 17)) prefix = n.Substring(0, n.Length - "public/index.html".Length);
                }
                if (prefix == null || prefix.Split('/').Length > 2) return "That zip doesn't look like Spellbook Table (no public/index.html in it).";
                foreach (var e in zip.Entries)
                {
                    var n = e.FullName.Replace('\\', '/');
                    if (!n.StartsWith(prefix) || n.EndsWith("/")) continue;
                    if (n.Contains("../") || n.Contains(":")) return "That zip contains unsafe file paths, so it wasn't used.";
                    if (n.Substring(prefix.Length).StartsWith("data/", StringComparison.OrdinalIgnoreCase)) continue;
                    count++;
                    if (n == prefix + "VERSION") using (var r = new StreamReader(e.Open())) version = r.ReadToEnd().Trim();
                }
            }
            return null;
        }
        catch (Exception ex) { return "That zip couldn't be read: " + ex.Message; }
    }

    // Card images from Scryfall's image servers, kept in data\images after the first download so the
    // table has its art offline (and the folder carries them to another PC). Oldest are dropped past 400 MB.
    const long ImageCacheMax = 400L * 1024 * 1024;
    static int ImagesSaved;
    static void CardImage(HttpListenerContext ctx)
    {
        Uri u;
        var target = ctx.Request.QueryString["u"];
        if (!Uri.TryCreate(target, UriKind.Absolute, out u) || u.Scheme != "https" || (u.Host != "cards.scryfall.io" && u.Host != "svgs.scryfall.io"))
        {
            SendText(ctx, 400, "Only Scryfall card images are served here.");
            return;
        }
        var ext = Path.GetExtension(u.AbsolutePath).ToLowerInvariant();
        string type;
        if (!Mime.TryGetValue(ext, out type) || !type.StartsWith("image/")) { ext = ".jpg"; type = "image/jpeg"; }
        string name;
        using (var sha = System.Security.Cryptography.SHA1.Create())
            name = BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(u.AbsoluteUri))).Replace("-", "").ToLowerInvariant();
        var dir = Path.Combine(DataDir, "images");
        var file = Path.Combine(dir, name + ext);
        const string keep = "public, max-age=2592000";
        if (File.Exists(file)) { Send(ctx, 200, type, File.ReadAllBytes(file), "Cache-Control", keep); return; }
        int status; string remoteType;
        var body = GetRemote(u.AbsoluteUri, out status, out remoteType);
        if (status == 200 && body.Length > 0)
        {
            try
            {
                Directory.CreateDirectory(dir);
                File.WriteAllBytes(file, body);
                if (Interlocked.Increment(ref ImagesSaved) % 200 == 0) new Thread(TrimImages) { IsBackground = true }.Start();
            }
            catch { /* read-only drive: still show the image */ }
            Send(ctx, 200, remoteType.StartsWith("image/") ? remoteType : type, body, "Cache-Control", keep);
        }
        else Send(ctx, status, remoteType, body);
    }
    // The image folder's cap: data\image-cache-mb.txt (set in the app), else 400 MB
    static long ImageCap()
    {
        try { int mb; if (int.TryParse(File.ReadAllText(Path.Combine(DataDir, "image-cache-mb.txt")).Trim(), out mb)) return Math.Max(100, Math.Min(20000, mb)) * 1024L * 1024; } catch { }
        return ImageCacheMax;
    }
    // GET: how much the image folder holds; POST (from the app only, X-Spellbook-Table: images) a new cap in MB
    static void ImageCacheInfo(HttpListenerContext ctx)
    {
        var req = ctx.Request;
        if (req.HttpMethod == "POST")
        {
            if (req.Headers["X-Spellbook-Table"] != "images") { SendText(ctx, 400, "Use the Updates window in the app."); return; }
            int mb;
            if (!int.TryParse(ReadBody(req.InputStream, req.ContentLength64).Trim(), out mb)) { SendText(ctx, 400, "The cap is a number of MB."); return; }
            try { Directory.CreateDirectory(DataDir); File.WriteAllText(Path.Combine(DataDir, "image-cache-mb.txt"), Math.Max(100, Math.Min(20000, mb)).ToString()); } catch { }
        }
        long total = 0; int n = 0;
        try { foreach (var f in new DirectoryInfo(Path.Combine(DataDir, "images")).GetFiles()) { total += f.Length; n++; } } catch { }
        Send(ctx, 200, "application/json", Encoding.UTF8.GetBytes("{\"files\":" + n + ",\"bytes\":" + total + ",\"capMB\":" + (ImageCap() / (1024 * 1024)) + "}"));
    }
    static void TrimImages()
    {
        try
        {
            var files = new DirectoryInfo(Path.Combine(DataDir, "images")).GetFiles();
            long total = 0, cap = ImageCap();
            foreach (var f in files) total += f.Length;
            if (total <= cap) return;
            Array.Sort(files, (a, b) => a.LastWriteTimeUtc.CompareTo(b.LastWriteTimeUtc));
            foreach (var f in files) { if (total <= cap * 0.8) break; total -= f.Length; try { f.Delete(); } catch { } }
        }
        catch { }
    }

    static byte[] GetRemote(string url, out int status, out string type) { return GetRemote(url, out status, out type, false); }

    // listedOnly (item 202): the deck-site proxy follows a redirect only to another https address on the allowed list
    static byte[] GetRemote(string url, out int status, out string type, bool listedOnly)
    {
        for (int hop = 0; listedOnly && hop < 5; hop++)
        {
            var probe = (HttpWebRequest)WebRequest.Create(url);
            probe.UserAgent = UA; probe.Method = "HEAD"; probe.AllowAutoRedirect = false; probe.Timeout = 30000;
            HttpWebResponse pr;
            try { pr = (HttpWebResponse)probe.GetResponse(); }
            catch (WebException we) { pr = we.Response as HttpWebResponse; if (pr == null) break; }
            using (pr)
            {
                int code = (int)pr.StatusCode;
                var loc = pr.Headers["Location"];
                if (code < 300 || code > 399 || string.IsNullOrEmpty(loc)) break;
                Uri next;
                if (!Uri.TryCreate(new Uri(url), loc, out next) || next.Scheme != "https" || !AllowedHosts.Contains(next.Host))
                {
                    status = 400; type = "text/plain; charset=utf-8";
                    return Encoding.UTF8.GetBytes("That site sent the request to an address that is not on the allowed deck-site list.");
                }
                url = next.AbsoluteUri;
            }
        }
        var req = (HttpWebRequest)WebRequest.Create(url);
        if (listedOnly) req.AllowAutoRedirect = false;
        req.UserAgent = UA;
        req.Accept = "application/json, text/plain, text/html;q=0.9, */*;q=0.8";
        req.Headers.Add("Accept-Language", "en-US,en;q=0.9");
        req.Timeout = 30000;
        req.AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate;
        HttpWebResponse resp;
        try { resp = (HttpWebResponse)req.GetResponse(); }
        catch (WebException we)
        {
            resp = we.Response as HttpWebResponse;
            if (resp == null) throw;
        }
        using (resp)
        using (var ms = new MemoryStream())
        {
            resp.GetResponseStream().CopyTo(ms);
            status = (int)resp.StatusCode;
            type = string.IsNullOrEmpty(resp.ContentType) ? "application/octet-stream" : resp.ContentType;
            return ms.ToArray();
        }
    }

    static byte[] PostRemote(string url, string json, out int status, out string type)
    {
        var req = (HttpWebRequest)WebRequest.Create(url);
        req.Method = "POST";
        req.UserAgent = UA;
        req.ContentType = "application/json";
        req.Accept = "application/json";
        req.Timeout = 30000;
        req.AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate;
        var bytes = Encoding.UTF8.GetBytes(json);
        using (var s = req.GetRequestStream()) s.Write(bytes, 0, bytes.Length);
        HttpWebResponse resp;
        try { resp = (HttpWebResponse)req.GetResponse(); }
        catch (WebException we) { resp = we.Response as HttpWebResponse; if (resp == null) throw; }
        using (resp)
        using (var ms = new MemoryStream())
        {
            resp.GetResponseStream().CopyTo(ms);
            status = (int)resp.StatusCode;
            type = string.IsNullOrEmpty(resp.ContentType) ? "application/json" : resp.ContentType;
            return ms.ToArray();
        }
    }

    // The Comprehensive Rules, downloaded from Wizards and cached for a week
    static readonly object RulesLock = new object();
    static byte[] GetRules(out string source)
    {
        lock (RulesLock)
        {
            var file = Path.Combine(Cache, "MagicCompRules.txt");
            var srcFile = Path.Combine(Cache, "rules-source.txt");
            source = File.Exists(srcFile) ? File.ReadAllText(srcFile).Trim() : null;
            if (File.Exists(file) && (DateTime.Now - File.GetLastWriteTime(file)).TotalDays < 7) return File.ReadAllBytes(file);
            try
            {
                int status; string type;
                var html = Encoding.UTF8.GetString(GetRemote("https://magic.wizards.com/en/rules", out status, out type));
                var m = Regex.Match(html, "https://media\\.wizards\\.com/[^\"'<>]+?\\.txt");
                if (!m.Success) throw new Exception("Could not find the Comprehensive Rules .txt link on magic.wizards.com/en/rules");
                var txtUrl = m.Value.Replace(" ", "%20");
                var body = GetRemote(txtUrl, out status, out type);
                if (status != 200) throw new Exception("Rules download failed with HTTP " + status);
                File.WriteAllBytes(file, body);
                File.WriteAllText(srcFile, txtUrl);
                source = txtUrl;
                return body;
            }
            catch
            {
                if (File.Exists(file)) return File.ReadAllBytes(file);
                throw;
            }
        }
    }

    // ---------- online seats
    // The game runs in the host's window. For each seat a friend plays, the host posts that seat's view of
    // the board and any question waiting for them; the friend's page polls for it and posts an answer.
    // Host-only calls are accepted only from this PC; friends need the room code.
    class Seat { public string State = "null", Question = "null", Answer = null, Name = "", UndoReply = null, Deck = null, Key = SeatKey(); public DateTime Seen = DateTime.MinValue, LastChat = DateTime.MinValue, UndoAsk = DateTime.MinValue;
        // (Phase 6) Ver: a number that changes with every view, so an unchanged one isn't sent again; Qid: the id of the
        // question that is waiting; Late/Fast: answers refused as out of date, calls refused as too many (for the host's
        // connection history); Win/Calls: this second's calls
        public long Ver = NextVer(), Win; public string Qid; public int Late, Fast, Calls; }
    // (one seat's page asks about twice a second; the spectators' link is shared by everyone watching)
    const int SeatRate = 30, WatchRate = 300;
    static long LastVer = (long)(DateTime.UtcNow - new DateTime(1970, 1, 1)).TotalMilliseconds;
    static long NextVer() { return Interlocked.Increment(ref LastVer); }
    static string QuestionId(string s) { var m = Regex.Match(s ?? "", "^\\{\"id\":\"([^\"]{1,100})\""); return m.Success ? m.Groups[1].Value : null; }
    static DateTime HostSeen = DateTime.MinValue;
    // Each seat (and the spectators' view) has its own secret join code, so a friend can't open another
    // seat's view (and see that hand) by changing the seat number in their link. 10 characters from 32
    // letters and digits (no 0/O, 1/I) is about 50 bits; wrong codes are also limited to 30 a minute.
    const string KeyChars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    static readonly System.Security.Cryptography.RandomNumberGenerator Rng = System.Security.Cryptography.RandomNumberGenerator.Create();
    static string SeatKey()
    {
        var b = new byte[10];
        lock (Rng) Rng.GetBytes(b);
        var sb = new StringBuilder();
        foreach (var x in b) sb.Append(KeyChars[x % 32]);
        return sb.ToString();
    }
    static List<DateTime> Fails = new List<DateTime>();
    static bool SameKey(string a, string b)
    {
        if (a == null || b == null || a.Length != b.Length) return false;
        int d = 0;
        for (int i = 0; i < a.Length; i++) d |= a[i] ^ b[i];
        return d == 0;
    }
    static List<string> Chat = new List<string>();
    static int ChatId;
    class Reply { public int Status = 200; public string Type = "application/json"; public string Body = "{}"; }
    static readonly object RoomLock = new object();
    static string RoomCode;
    static Dictionary<int, Seat> Seats = new Dictionary<int, Seat>();
    static TcpListener Lan;
    static int LanPort;

    static string ReadBody(Stream s, long len)
    {
        if (len <= 0) return "";
        using (var r = new StreamReader(s, Encoding.UTF8)) return r.ReadToEnd();
    }

    // (item 202: every control character is escaped, so a tab in a name can't break the JSON)
    static string Js(string s)
    {
        var sb = new StringBuilder("\"");
        foreach (var ch in s ?? "")
        {
            if (ch == '\\') sb.Append("\\\\");
            else if (ch == '"') sb.Append("\\\"");
            else if (ch == '\n') sb.Append("\\n");
            else if (ch == '\r') { }
            else if (ch < ' ') sb.Append("\\u").Append(((int)ch).ToString("x4"));
            else sb.Append(ch);
        }
        return sb.Append('"').ToString();
    }

    static Reply Room(string method, string path, string seatStr, string code, string body, bool local, string have = null)
    {
        var r = new Reply();
        int seat;
        int.TryParse(seatStr, out seat);
        var action = path.Substring("/api/room/".Length);
        lock (RoomLock)
        {
            // Friend calls: need the room code (seat -1 is the spectators' view)
            if (action == "view" || action == "answer" && method == "POST" || action == "hello" || action == "chat" && method == "POST" || action == "undo" && method == "POST" || action == "deck" && method == "POST")
            {
                Seat s;
                if (RoomCode == null || !Seats.TryGetValue(seat, out s) || !SameKey((code ?? "").ToUpperInvariant(), s.Key))
                {
                    Fails.RemoveAll(t => (DateTime.Now - t).TotalSeconds >= 60);
                    Fails.Add(DateTime.Now);
                    if (Fails.Count > 30) { r.Status = 429; r.Body = "{\"error\":\"Too many wrong join codes. Wait a minute and try again.\"}"; return r; }
                    r.Status = 403; r.Body = "{\"error\":\"This game isn't open, or the link is out of date.\"}"; return r; }
                var sec = DateTime.UtcNow.Ticks / TimeSpan.TicksPerSecond;
                if (sec != s.Win) { s.Win = sec; s.Calls = 0; }
                if (++s.Calls > (seat >= 0 ? SeatRate : WatchRate)) { s.Fast++; r.Status = 429; r.Body = "{\"error\":\"Too many requests. Slow down.\"}"; return r; }
                if (seat >= 0) s.Seen = DateTime.Now;
                if (action == "view")
                {
                    var same = have == s.Ver.ToString();
                    r.Body = "{\"state\":" + (same ? "null" : s.State) + ",\"same\":" + (same ? "true" : "false") + ",\"ver\":" + s.Ver
                        + ",\"host\":" + (HostSeen == DateTime.MinValue ? -1 : (int)(DateTime.Now - HostSeen).TotalSeconds) + ",\"question\":" + s.Question + ",\"undoReply\":" + (s.UndoReply == null ? "null" : Js(s.UndoReply)) + "}";
                    s.UndoReply = null;
                }
                else if (action == "undo") { if (seat >= 0) { s.UndoAsk = DateTime.Now; s.UndoReply = null; } }
                // Lobby: the friend's own deck (a pasted list, or "library:Name" from the host's library)
                else if (action == "deck") { if (seat >= 0 && body.Length <= 200000) s.Deck = body; }
                else if (action == "hello") { if (seat >= 0) s.Name = body.Length > 40 ? body.Substring(0, 40) : body; }
                else if (action == "chat")
                {
                    // "name\ntext", at most one message a second per seat
                    if ((DateTime.Now - s.LastChat).TotalSeconds < 1) { r.Status = 429; r.Body = "{\"error\":\"Slow down\"}"; return r; }
                    s.LastChat = DateTime.Now;
                    var nl = body.IndexOf('\n');
                    var who = Regex.Replace(nl > 0 ? body.Substring(0, Math.Min(nl, 24)) : "", "[\\x00-\\x1f]", " ");
                    var text = Regex.Replace(nl >= 0 ? body.Substring(nl + 1) : body, "[\\x00-\\x1f]", " ").Trim();
                    if (text.Length > 200) text = text.Substring(0, 200);
                    if (text.Length > 0)
                    {
                        Chat.Add("{\"id\":" + (++ChatId) + ",\"seat\":" + seat + ",\"name\":" + Js(who) + ",\"text\":" + Js(text) + "}");
                        if (Chat.Count > 50) Chat.RemoveAt(0);
                    }
                }
                // (Phase 6) an answer counts only for the question that is waiting, and the first one stands: a delayed or
                // repeated message can't replace a good answer. (The manual tabletop numbers its moves and has no question)
                else if (!body.StartsWith("{\"manual\":true", StringComparison.Ordinal))
                {
                    if (s.Qid == null || QuestionId(body) != s.Qid) { s.Late++; r.Status = 409; r.Body = "{\"error\":\"That question is over.\"}"; }
                    else if (s.Answer == null) s.Answer = body;
                }
                else s.Answer = body;
                return r;
            }
            if (!local) { r.Status = 403; r.Body = "{\"error\":\"Only the host can do that.\"}"; return r; }
            // Host calls
            HostSeen = DateTime.Now;
            switch (action)
            {
                // which room is open: after a restart there is none, and the host's page opens it again
                case "info": r.Body = "{\"code\":" + (RoomCode == null ? "null" : Js(RoomCode)) + ",\"protocol\":2}"; return r;
                case "open":
                {
                    if (!StartLan()) { r.Status = 500; r.Body = "{\"error\":\"Couldn't open a port for other players (8800–8820 are busy).\"}"; return r; }
                    RoomCode = Guid.NewGuid().ToString("N").Substring(0, 6).ToUpper();
                    Seats = new Dictionary<int, Seat>();
                    Chat.Clear();
                    Fails.Clear();
                    // ("seat" or "seat=KEY": a resumed game reopens its room with the same keys, so friends' links still work)
                    foreach (var part in body.Split(new[] { ',' }, StringSplitOptions.RemoveEmptyEntries))
                    {
                        var bits = part.Trim().Split('='); int i;
                        if (!int.TryParse(bits[0], out i)) continue;
                        var ns = new Seat();
                        if (bits.Length > 1 && Regex.IsMatch(bits[1], "^[" + KeyChars + "]{10}$")) ns.Key = bits[1];
                        Seats[i] = ns;
                    }
                    var keys = new List<string>();
                    foreach (var kv in Seats) keys.Add(Js(kv.Key.ToString()) + ":" + Js(kv.Value.Key));
                    var ips = new List<string>();
                    foreach (var a in Dns.GetHostAddresses(Dns.GetHostName()))
                        // (169.254.x.x addresses are self-assigned and never reachable from other devices)
                        if (a.AddressFamily == AddressFamily.InterNetwork && !IPAddress.IsLoopback(a) && !a.ToString().StartsWith("169.254.")) ips.Add(Js(a.ToString()));
                    r.Body = "{\"code\":" + Js(RoomCode) + ",\"keys\":{" + string.Join(",", keys) + "},\"port\":" + LanPort + ",\"ips\":[" + string.Join(",", ips) + "]}";
                    return r;
                }
                case "close": RoomCode = null; Seats.Clear(); Chat.Clear(); return r;
                // Chat messages from friends newer than ?seat=<last id seen> (the host polls this)
                case "chat":
                {
                    var newer = new List<string>();
                    foreach (var c in Chat) { var m = Regex.Match(c, "^\\{\"id\":(\\d+)"); if (m.Success && int.Parse(m.Groups[1].Value) > seat) newer.Add(c); }
                    r.Body = "[" + string.Join(",", newer) + "]";
                    return r;
                }
                case "tunnel":
                {
                    if (method == "POST") StartTunnel();
                    r.Body = "{\"status\":" + Js(TunnelStatus) + ",\"url\":" + Js(TunnelUrl) + ",\"error\":" + Js(TunnelError) + "}";
                    return r;
                }
                // (hand a seat to someone else: a new key, so the old link stops working)
                case "rekey":
                {
                    Seat s;
                    if (!Seats.TryGetValue(seat, out s)) { r.Status = 404; r.Body = "{\"error\":\"No such seat.\"}"; return r; }
                    s.Key = SeatKey(); s.Name = ""; s.Seen = DateTime.MinValue; s.Answer = null;
                    r.Body = "{\"key\":" + Js(s.Key) + "}";
                    return r;
                }
                case "state": { Seat s; if (Seats.TryGetValue(seat, out s)) { s.State = body == "" ? "null" : body; s.Ver = NextVer(); } return r; }
                case "deck": { Seat s; if (Seats.TryGetValue(seat, out s) && s.Deck != null) { r.Type = "text/plain; charset=utf-8"; r.Body = s.Deck; s.Deck = null; } else r.Body = ""; return r; }
                case "undoack": { Seat s; if (Seats.TryGetValue(seat, out s)) { s.UndoAsk = DateTime.MinValue; s.UndoReply = body == "yes" ? "allowed" : "declined"; } return r; }
                case "ask": { Seat s; if (Seats.TryGetValue(seat, out s)) { s.Question = body == "" ? "null" : body; s.Answer = null; s.Qid = QuestionId(body); } return r; }
                case "answer":
                {
                    Seat s;
                    if (!Seats.TryGetValue(seat, out s) || s.Answer == null) { r.Body = "null"; return r; }
                    r.Body = s.Answer;
                    s.Answer = null;
                    return r;
                }
                case "status":
                {
                    var parts = new List<string>();
                    foreach (var kv in Seats)
                        if (kv.Key >= 0) parts.Add("\"" + kv.Key + "\":{\"name\":" + Js(kv.Value.Name) + ",\"seen\":" + (kv.Value.Seen == DateTime.MinValue ? "-1" : ((int)(DateTime.Now - kv.Value.Seen).TotalSeconds).ToString())
                            + ",\"undo\":" + (kv.Value.UndoAsk == DateTime.MinValue ? "-1" : ((int)(DateTime.Now - kv.Value.UndoAsk).TotalSeconds).ToString())
                            + ",\"deck\":" + (kv.Value.Deck != null ? "true" : "false") + ",\"late\":" + kv.Value.Late + ",\"fast\":" + kv.Value.Fast + "}");
                    r.Body = "{" + string.Join(",", parts) + "}";
                    return r;
                }
            }
        }
        r.Status = 404; r.Body = "{\"error\":\"unknown\"}";
        return r;
    }

    // ---------- internet play: a free Cloudflare quick tunnel (no account, no payment)
    // It gives the friends-only server above a public https address like https://word-word.trycloudflare.com.
    // cloudflared.exe is Cloudflare's official tool; it's downloaded once from Cloudflare's GitHub releases,
    // its digital signature is checked, and it only runs while Spellbook Table does.
    static string TunnelStatus = "off", TunnelUrl = "", TunnelError = "";
    static Process Tunnel;
    const string CloudflaredAsset = "cloudflared-windows-amd64.exe";
    const string CloudflaredDownload = "https://github.com/cloudflare/cloudflared/releases/download/";

    // (item 203, S-5) Cloudflare's latest release and the SHA-256 GitHub publishes for its Windows asset (GitHub works out
    // each asset's digest when it is uploaded; Cloudflare also lists the checksums in the release notes)
    static void CloudflaredPublished(out string tag, out string sha)
    {
        int status; string type;
        var json = Encoding.UTF8.GetString(GetRemote("https://api.github.com/repos/cloudflare/cloudflared/releases/latest", out status, out type));
        if (status != 200) throw new Exception("Couldn't ask GitHub which tunnel tool Cloudflare published (HTTP " + status + "), so none was used.");
        var t = Regex.Match(json, "\"tag_name\"\\s*:\\s*\"([0-9A-Za-z._-]{1,40})\"");
        if (!t.Success) throw new Exception("GitHub's answer about the tunnel tool had no usable release name, so none was used.");
        // the asset's own digest: it comes before that asset's download address, so the search can't run into the next asset
        var d = Regex.Match(json, "\"name\"\\s*:\\s*\"" + Regex.Escape(CloudflaredAsset) + "\"(?:(?!\"browser_download_url\").)*?\"digest\"\\s*:\\s*\"sha256:([0-9a-fA-F]{64})\"", RegexOptions.Singleline);
        if (!d.Success) throw new Exception("GitHub lists no SHA-256 for " + CloudflaredAsset + " in Cloudflare's release " + t.Groups[1].Value + ", so the tunnel tool wasn't downloaded or run.");
        tag = t.Groups[1].Value; sha = d.Groups[1].Value.ToLowerInvariant();
    }

    // (item 203, S-5) A real Authenticode check: WinVerifyTrust (the signature matches the file, the chain leads to a trusted
    // root, the certificate is for code signing), then the signer must be Cloudflare, Inc. (its common name or organization,
    // punctuation and case ignored). Reading the certificate alone (CreateFromSignedFile) proves nothing about the file.
    [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
    class WinTrustFileInfo
    {
        public uint cbStruct = (uint)System.Runtime.InteropServices.Marshal.SizeOf(typeof(WinTrustFileInfo));
        public string pcwszFilePath;
        public IntPtr hFile = IntPtr.Zero;
        public IntPtr pgKnownSubject = IntPtr.Zero;
    }
    [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential)]
    class WinTrustData
    {
        public uint cbStruct = (uint)System.Runtime.InteropServices.Marshal.SizeOf(typeof(WinTrustData));
        public IntPtr pPolicyCallbackData = IntPtr.Zero;
        public IntPtr pSIPClientData = IntPtr.Zero;
        public uint dwUIChoice = 2;            // WTD_UI_NONE
        public uint fdwRevocationChecks = 0;   // WTD_REVOKE_NONE (as Get-AuthenticodeSignature in server.ps1)
        public uint dwUnionChoice = 1;         // WTD_CHOICE_FILE
        public IntPtr pFile = IntPtr.Zero;
        public uint dwStateAction = 0;         // WTD_STATEACTION_IGNORE
        public IntPtr hWVTStateData = IntPtr.Zero;
        public IntPtr pwszURLReference = IntPtr.Zero;
        public uint dwProvFlags = 0;
        public uint dwUIContext = 0;
        public IntPtr pSignatureSettings = IntPtr.Zero;
    }
    [System.Runtime.InteropServices.DllImport("wintrust.dll", ExactSpelling = true, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
    static extern int WinVerifyTrust(IntPtr hwnd, [System.Runtime.InteropServices.MarshalAs(System.Runtime.InteropServices.UnmanagedType.LPStruct)] Guid action, WinTrustData data);
    static readonly Guid GenericVerifyV2 = new Guid("00AAC56B-CD44-11d0-8CC2-00C04FC295EE");

    static bool SignedByCloudflare(string file)
    {
        try
        {
            var info = new WinTrustFileInfo { pcwszFilePath = Path.GetFullPath(file) };
            var data = new WinTrustData();
            data.pFile = System.Runtime.InteropServices.Marshal.AllocHGlobal(System.Runtime.InteropServices.Marshal.SizeOf(typeof(WinTrustFileInfo)));
            int result;
            try
            {
                System.Runtime.InteropServices.Marshal.StructureToPtr(info, data.pFile, false);
                result = WinVerifyTrust(new IntPtr(-1), GenericVerifyV2, data);
            }
            finally
            {
                System.Runtime.InteropServices.Marshal.DestroyStructure(data.pFile, typeof(WinTrustFileInfo));
                System.Runtime.InteropServices.Marshal.FreeHGlobal(data.pFile);
            }
            if (result != 0) return false;
            var cert = new System.Security.Cryptography.X509Certificates.X509Certificate2(System.Security.Cryptography.X509Certificates.X509Certificate.CreateFromSignedFile(file));
            var cn = cert.GetNameInfo(System.Security.Cryptography.X509Certificates.X509NameType.SimpleName, false) ?? "";
            var o = Regex.Match(cert.Subject, "(?:^|,\\s*)O=(\"[^\"]*\"|[^,]*)");
            Func<string, string> norm = s => Regex.Replace(s ?? "", "[^A-Za-z]", "").ToLowerInvariant();
            return norm(cn) == "cloudflareinc" || (o.Success && norm(o.Groups[1].Value) == "cloudflareinc");
        }
        catch { return false; }
    }

    static void StartTunnel()
    {
        if (TunnelStatus == "starting" || TunnelStatus == "downloading" || (TunnelStatus == "on" && Tunnel != null && !Tunnel.HasExited)) return;
        if (Lan == null) { TunnelStatus = "error"; TunnelError = "Open a game with an online seat first."; return; }
        TunnelError = ""; TunnelUrl = "";
        new Thread(() =>
        {
            try
            {
                var exe = Path.Combine(DataDir, "cloudflared.exe");
                // Reuse a copy downloaded before the app became portable instead of downloading it again
                // (item 203, S-5: only if its Cloudflare signature checks out, like every copy below)
                var old = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "CommanderTable", "cloudflared.exe");
                if (!File.Exists(exe) && File.Exists(old) && !string.Equals(Path.GetFullPath(old), Path.GetFullPath(exe), StringComparison.OrdinalIgnoreCase) && SignedByCloudflare(old)) File.Copy(old, exe);
                // (item 203, S-5) a copy kept from before runs only while its Cloudflare signature still checks out
                if (File.Exists(exe) && !SignedByCloudflare(exe)) File.Delete(exe);
                if (!File.Exists(exe))
                {
                    TunnelStatus = "downloading";
                    var tmp = exe + ".download";
                    // (item 203, S-5) the release asset GitHub lists for Cloudflare's latest release, checked against the
                    // SHA-256 GitHub publishes for that asset, then against Cloudflare's Authenticode signature
                    string tag, want;
                    CloudflaredPublished(out tag, out want);
                    var req = (HttpWebRequest)WebRequest.Create(CloudflaredDownload + tag + "/" + CloudflaredAsset);
                    req.UserAgent = UA; req.Timeout = 300000; req.AllowAutoRedirect = true;
                    byte[] data;
                    using (var resp = req.GetResponse())
                    using (var src = resp.GetResponseStream())
                    using (var ms = new MemoryStream()) { src.CopyTo(ms); data = ms.ToArray(); }
                    string got;
                    using (var sha = System.Security.Cryptography.SHA256.Create()) got = BitConverter.ToString(sha.ComputeHash(data)).Replace("-", "").ToLowerInvariant();
                    if (got != want) throw new Exception("The downloaded tunnel tool doesn't match the SHA-256 GitHub lists for it (" + got.Substring(0, 16) + "…, expected " + want.Substring(0, 16) + "…), so it wasn't used.");
                    File.WriteAllBytes(tmp, data);
                    // Only run it if Cloudflare signed it
                    if (!SignedByCloudflare(tmp)) { File.Delete(tmp); throw new Exception("The downloaded tunnel tool isn't signed by Cloudflare, so it wasn't used."); }
                    File.Move(tmp, exe);
                }
                TunnelStatus = "starting";
                var psi = new ProcessStartInfo(exe, "tunnel --no-autoupdate --url http://localhost:" + LanPort)
                {
                    UseShellExecute = false, CreateNoWindow = true, RedirectStandardError = true, RedirectStandardOutput = true,
                };
                Tunnel = Process.Start(psi);
                KillWithUs(Tunnel);
                var found = new Regex("https://[a-z0-9-]+\\.trycloudflare\\.com");
                DataReceivedEventHandler watch = (s, e) =>
                {
                    if (e.Data == null || TunnelStatus == "on") return;
                    var m = found.Match(e.Data);
                    if (m.Success) { TunnelUrl = m.Value; TunnelStatus = "on"; }
                };
                Tunnel.ErrorDataReceived += watch;
                Tunnel.OutputDataReceived += watch;
                Tunnel.BeginErrorReadLine();
                Tunnel.BeginOutputReadLine();
                Tunnel.EnableRaisingEvents = true;
                Tunnel.Exited += (s, e) => { if (!Quitting) { TunnelStatus = "error"; TunnelError = "The internet tunnel stopped. Try again."; } };
                for (int i = 0; i < 60 && TunnelStatus == "starting"; i++) Thread.Sleep(500);
                if (TunnelStatus == "starting") { TunnelStatus = "error"; TunnelError = "Cloudflare didn't hand out an address in time. Check your internet connection and try again."; try { Tunnel.Kill(); } catch { } }
            }
            catch (Exception e) { TunnelStatus = "error"; TunnelError = e.Message; }
        }) { IsBackground = true }.Start();
    }

    // A Windows job object that ends the tunnel tool whenever Spellbook Table ends, even if it crashes
    // or is force-closed (JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE)
    [System.Runtime.InteropServices.DllImport("kernel32.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
    static extern IntPtr CreateJobObject(IntPtr attrs, string name);
    [System.Runtime.InteropServices.DllImport("kernel32.dll")]
    static extern bool SetInformationJobObject(IntPtr job, int infoClass, IntPtr info, uint length);
    [System.Runtime.InteropServices.DllImport("kernel32.dll")]
    static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
    static IntPtr Job = IntPtr.Zero;
    static void KillWithUs(Process p)
    {
        try
        {
            if (Job == IntPtr.Zero)
            {
                Job = CreateJobObject(IntPtr.Zero, null);
                // JOBOBJECT_EXTENDED_LIMIT_INFORMATION is 144 bytes on 64-bit (112 on 32-bit); LimitFlags sits at offset 16
                int size = IntPtr.Size == 8 ? 144 : 112;
                var info = System.Runtime.InteropServices.Marshal.AllocHGlobal(size);
                for (int i = 0; i < size; i++) System.Runtime.InteropServices.Marshal.WriteByte(info, i, 0);
                System.Runtime.InteropServices.Marshal.WriteInt32(info, 16, 0x2000);
                SetInformationJobObject(Job, 9, info, (uint)size);
                System.Runtime.InteropServices.Marshal.FreeHGlobal(info);
            }
            AssignProcessToJobObject(Job, p.Handle);
        }
        catch { }
    }

    // A small HTTP server on the local network, started only when you host. It serves the game files and
    // the friend calls above, nothing else (no deck proxy, no exit). Windows may ask to allow it through
    // the firewall the first time.
    static bool StartLan()
    {
        if (Lan != null) return true;
        for (int port = 8800; port <= 8820; port++)
        {
            try
            {
                var l = new TcpListener(IPAddress.Any, port);
                l.Start();
                Lan = l; LanPort = port;
                // (S-8) each friend's connection on its own thread, not the thread pool the host's page is served from, and
                // at most 64 at once; LanClient closes each one 10 seconds after it was accepted, finished or not
                new Thread(() =>
                {
                    while (!Quitting)
                    {
                        try
                        {
                            var c = Lan.AcceptTcpClient();
                            if (Interlocked.Increment(ref LanBusy) > LanMaxConns) { Interlocked.Decrement(ref LanBusy); c.Close(); continue; }
                            new Thread(() => { try { LanClient(c); } finally { Interlocked.Decrement(ref LanBusy); } }) { IsBackground = true }.Start();
                        }
                        catch { return; }
                    }
                }) { IsBackground = true }.Start();
                return true;
            }
            catch { }
        }
        return false;
    }

    const int LanDeadlineMs = 10000, LanMaxConns = 64;
    static int LanBusy;
    static void LanClient(TcpClient client)
    {
        using (client)
        // (S-8) a total deadline: a device that sends a byte now and then (each read within its own time limit) is still
        // cut off 10 seconds after it connected; closing the connection ends any read or write waiting on it
        using (new System.Threading.Timer(_ => { try { client.Close(); } catch { } }, null, LanDeadlineMs, Timeout.Infinite))
        {
            try
            {
                client.ReceiveTimeout = LanDeadlineMs; client.SendTimeout = LanDeadlineMs;
                var stream = client.GetStream();
                // Read the request head, then the body by Content-Length
                var head = new List<byte>();
                while (head.Count < 16384)
                {
                    int x = stream.ReadByte();
                    if (x == -1) break;
                    head.Add((byte)x);
                    int n = head.Count;
                    if (n >= 4 && head[n - 4] == '\r' && head[n - 3] == '\n' && head[n - 2] == '\r' && head[n - 1] == '\n') break;
                }
                var lines = Encoding.ASCII.GetString(head.ToArray()).Split(new[] { "\r\n" }, StringSplitOptions.None);
                var first = lines[0].Split(' ');
                if (first.Length < 2) return;
                int len = 0;
                foreach (var l in lines) if (l.StartsWith("Content-Length:", StringComparison.OrdinalIgnoreCase)) int.TryParse(l.Substring(15).Trim(), out len);
                // (item 202) the same limit on all three servers; too much is refused, never cut short
                if (len > FriendBodyMax || len < 0)
                {
                    var no = Encoding.ASCII.GetBytes("HTTP/1.1 413 Error\r\nContent-Type: text/plain\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
                    stream.Write(no, 0, no.Length);
                    return;
                }
                var buf = new byte[len];
                for (int read = 0; read < len;) { int n = stream.Read(buf, read, len - read); if (n <= 0) break; read += n; }
                var uri = new Uri("http://lan" + first[1]);
                var query = System.Web.HttpUtility.ParseQueryString(uri.Query);
                var path = Uri.UnescapeDataString(uri.AbsolutePath);
                int status; string type; byte[] body;
                if (path.StartsWith("/api/room/"))
                {
                    var r = Room(first[0], path, query["seat"], query["code"], Encoding.UTF8.GetString(buf), false, query["have"]);
                    status = r.Status; type = r.Type; body = Encoding.UTF8.GetBytes(r.Body);
                }
                else
                {
                    if (path == "/") path = "/play.html";
                    if (Regex.IsMatch(path, "[:\\x00-\\x1f]")) path = "/not found";   // (Phase 10, as in ServeFile)
                    var full = Path.GetFullPath(Path.Combine(Root, path.TrimStart('/').Replace('/', '\\')));
                    // Friends only get the join page and the files it uses, never the host's own page
                    // (item 202: compared as files, so "/INDEX.HTML" or "/./index.html" is the host's page too)
                    var hostPage = Path.GetFullPath(Path.Combine(Root, "index.html"));
                    if (path.StartsWith("/api/") || full.Equals(hostPage, StringComparison.OrdinalIgnoreCase) || !full.StartsWith(Root.TrimEnd('\\') + "\\", StringComparison.OrdinalIgnoreCase) || !File.Exists(full)) { status = 404; type = "text/plain"; body = Encoding.UTF8.GetBytes("Not found"); }
                    else { status = 200; if (!Mime.TryGetValue(Path.GetExtension(full), out type)) type = "application/octet-stream"; body = File.ReadAllBytes(full); }
                }
                var headBytes = Encoding.ASCII.GetBytes("HTTP/1.1 " + status + " " + (status == 200 ? "OK" : "Error") + "\r\nContent-Type: " + type + "\r\nContent-Length: " + body.Length + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff" + (type.StartsWith("text/html") ? "\r\nContent-Security-Policy: " + CSP : "") + "\r\nConnection: close\r\n\r\n");
                stream.Write(headBytes, 0, headBytes.Length);
                stream.Write(body, 0, body.Length);
            }
            catch { }
        }
    }

    static void Send(HttpListenerContext ctx, int status, string type, byte[] body, string header = null, string value = null)
    {
        var res = ctx.Response;
        try
        {
            res.StatusCode = status;
            res.ContentType = type;
            res.Headers["Cache-Control"] = "no-store";
            res.Headers["X-Content-Type-Options"] = "nosniff";
            if (type != null && type.StartsWith("text/html")) res.Headers["Content-Security-Policy"] = CSP;
            if (header != null) res.Headers[header] = value;
            res.ContentLength64 = body.Length;
            res.OutputStream.Write(body, 0, body.Length);
        }
        catch { }
        finally { try { res.Close(); } catch { } }
    }

    static void SendText(HttpListenerContext ctx, int status, string text)
    {
        Send(ctx, status, "text/plain; charset=utf-8", Encoding.UTF8.GetBytes(text));
    }
}
