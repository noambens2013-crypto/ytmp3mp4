/* one language = the device's language (he / fr / en), never mixed */
const LANG = (() => { const l = (navigator.languages || [navigator.language || "en"]).map(x => x.slice(0, 2).toLowerCase()).find(x => ["he", "fr", "en"].includes(x)); return l || "en"; })();
document.documentElement.lang = LANG; document.documentElement.dir = LANG === "he" ? "rtl" : "ltr";
const L = (he, fr, en) => LANG === "fr" ? fr : LANG === "en" ? en : he;
const DEVICE = /Android/i.test(navigator.userAgent) ? "android" : (/iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))) ? "ios"
  : /Windows/i.test(navigator.userAgent) ? "win" : /Macintosh|Mac OS/i.test(navigator.userAgent) ? "mac" : "";
const WORKER = "https://nexus-api.noambens2013.workers.dev";
