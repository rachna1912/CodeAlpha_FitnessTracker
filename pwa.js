// ===== Makes the app installable on phones & computers (PWA) =====
(function () {
  const script = document.currentScript;
  const appName = script.dataset.app || "this app";
  const offset = script.dataset.offset || "24px";
  const DISMISS_KEY = "pwa_install_dismissed";

  // 1. Register the service worker (needs https, e.g. GitHub Pages – not file://)
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }

  // Already running as an installed app? Then no install button is needed.
  const isInstalled =
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  if (isInstalled) return;

  let dismissed = false;
  try { dismissed = localStorage.getItem(DISMISS_KEY) === "1"; } catch (e) {}

  // 2. Build the small "Install app" banner
  const style = document.createElement("style");
  style.textContent = `
    .pwa-banner{position:fixed;left:50%;bottom:${offset};transform:translate(-50%,160%);z-index:999;
      display:flex;align-items:center;gap:10px;background:#111827;color:#fff;padding:10px 10px 10px 16px;
      border-radius:16px;box-shadow:0 12px 30px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.18);white-space:nowrap;font:600 14px/1.3 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
      max-width:calc(100% - 24px);visibility:hidden;pointer-events:none;transition:transform .4s cubic-bezier(.2,.8,.2,1),visibility .4s}
    .pwa-banner.show{transform:translate(-50%,0);visibility:visible;pointer-events:auto}
    .pwa-banner button{border:none;border-radius:10px;font:inherit;cursor:pointer;padding:8px 14px}
    .pwa-install{background:#fff;color:#111827}
    .pwa-close{background:transparent;color:#9ca3af;padding:8px!important}`;
  document.head.appendChild(style);

  const banner = document.createElement("div");
  banner.className = "pwa-banner";
  banner.innerHTML = `<span class="pwa-text">📲 Install ${appName}</span>
    <button class="pwa-install">Install</button><button class="pwa-close" aria-label="Close">✕</button>`;
  document.body.appendChild(banner);

  const hide = () => banner.classList.remove("show");
  banner.querySelector(".pwa-close").addEventListener("click", () => {
    hide();
    try { localStorage.setItem(DISMISS_KEY, "1"); } catch (e) {}
  });

  // 3a. Android / Chrome / Edge: the browser offers a real install prompt
  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!dismissed) setTimeout(() => banner.classList.add("show"), 1500);
  });
  banner.querySelector(".pwa-install").addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    hide();
  });
  window.addEventListener("appinstalled", hide);

  // 3b. iPhone / iPad (Safari has no install prompt): show instructions instead
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIOS && !dismissed) {
    banner.querySelector(".pwa-text").textContent = "📲 Install: tap Share ⬆️ then “Add to Home Screen”";
    banner.querySelector(".pwa-install").remove();
    setTimeout(() => banner.classList.add("show"), 1500);
  }
})();
