/* زَاد – الإقلاع */
(function () {
  "use strict";
  var Z = window.ZAD;
  function boot() {
    if (!location.hash) location.hash = "#/home";
    Z.route();
    Z.syncReminders();
    try { if (window.ZadNative && window.ZadNative.appReady) window.ZadNative.appReady(); } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();


  /* تسجيل service worker (نسخة الويب فقط) + تنبيه لو فيه كتب ما اتحمّلتش أوفلاين */
  window.ZAD_CACHE_REPORT = null;
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.addEventListener("message", function (ev) {
      var d = ev.data || {};
      if (d.type === "zad-cache-report") {
        window.ZAD_CACHE_REPORT = d.report || null;
        try { if (window.ZAD_CACHE_SHOW) window.ZAD_CACHE_SHOW(); } catch (e) {}
        if (d.report && d.report.failed && d.report.failed.length) {
          try { Z.toast("تنبيه: " + d.report.failed.length + " من ملفات المكتبة لم تُحفظ للاستخدام بدون إنترنت"); } catch (e) {}
        }
      }
    });
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").then(function (reg) {
        return navigator.serviceWorker.ready.then(function () {
          if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: "zad-cache-report" });
        });
      }).catch(function () {});
    });
  }

  /* زر الرجوع في الأندرويد يستدعي هذه الدالة */
  window.zadHandleBack = window.zadHandleBack || function () {
    var h = (location.hash || "#/home").replace(/^#\/?/, "");
    var name = h.split("/")[0] || "home";
    if (name === "book") { location.hash = "#/library"; return true; }
    if (["home", "journey", "quran", "adhkar", "more"].indexOf(name) >= 0) return false;
    location.hash = "#/home";
    return true;
  };
})();
