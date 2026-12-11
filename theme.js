/* Light / dark theme. Embedded on studio.pandamorphix.com the page follows the site's switch (the site sends {pmx:"theme", dark}).
   Opened directly: ?theme=dark or ?theme=light, otherwise the computer's setting. */
(function () {
  var h = document.documentElement;
  function set(d) { if (h.classList.contains("dark") === !!d) return; h.classList.toggle("dark", !!d); window.dispatchEvent(new Event("themechange")); }
  var q = new URLSearchParams(location.search).get("theme");
  if (q) set(q === "dark");
  else if (window.self === window.top && window.matchMedia) set(matchMedia("(prefers-color-scheme: dark)").matches);
  window.addEventListener("message", function (e) { var d = e.data; if (!d) return; if (d.pmx === "theme") set(d.dark); else if (d.smx === "theme") set(d.theme === "dark"); });
  if (window.self !== window.top) { h.classList.add("embedded"); parent.postMessage({ smx: "hello" }, "*"); }
})();
