// Sets (or clears with ?off) the cookie that lets the owner see the full site
// while www.thorellesurete.fr shows the holding page (see vercel.json).
(function () {
  var off = /[?&]off\b/.test(location.search);
  document.cookie = "apercu=" + (off ? "; Max-Age=0" : "1; Max-Age=7776000") + "; Path=/; Secure; SameSite=Lax";
  location.replace("/");
})();
