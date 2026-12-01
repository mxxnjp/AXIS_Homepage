// 1) 소식 불러오기: news.json을 읽어 날짜 최신순으로 표시하고, 가장 최근 소식을 맨 위 카드로 강조합니다.
// 2) 스크롤 등장 애니메이션: 화면에 처음 들어올 때 한 번만 아래에서 위로 나타납니다.
(function () {
  var TAGS = { "수상": "award", "출전": "event", "공지": "notice" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderNews(list) {
    var ul = document.getElementById("news-list");
    if (!ul) return;
    list = (list || []).slice().sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
    if (!list.length) {
      ul.innerHTML = '<li class="empty">아직 등록된 소식이 없습니다.</li>';
      return;
    }
    ul.innerHTML = list.map(function (n, i) {
      var cls = TAGS[n.tag] || "notice";
      var title = n.link
        ? '<a href="' + esc(n.link) + '" target="_blank" rel="noopener" style="color:inherit">' + esc(n.title) + "</a>"
        : esc(n.title);
      return '<li' + (i === 0 ? ' class="top"' : "") + '>' +
        '<span class="date">' + esc(n.date) + "</span>" +
        '<span class="ntag ' + cls + '">' + esc(n.tag) + "</span>" +
        '<p class="ntitle">' + title + "</p></li>";
    }).join("");
  }

  function setupReveal() {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var root = document.querySelector(".t");
    if (!root) return;
    var mobile = window.matchMedia("(max-width:640px)").matches;
    var step = mobile ? 70 : 110;
    var items = [];
    function mark(el, d) {
      if (el.classList.contains("rv")) return;
      el.classList.add("rv");
      el.style.setProperty("--d", d + "ms");
      items.push(el);
    }
    root.querySelectorAll(".hero .aff, .hero h1, .hero .intro, .hero .btns").forEach(function (el, i) { mark(el, i * step); });
    root.querySelectorAll(".head, .foot").forEach(function (el) { mark(el, 0); });
    root.querySelectorAll(".three, .news, .join").forEach(function (g) {
      Array.prototype.forEach.call(g.children, function (el, i) { mark(el, (mobile ? Math.min(i, 2) : Math.min(i, 5)) * step); });
    });
    root.classList.add("reveal-on");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  fetch("news.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(renderNews)
    .catch(function () {
      var ul = document.getElementById("news-list");
      if (ul) ul.innerHTML = '<li class="empty">소식을 불러오지 못했습니다.</li>';
    })
    .then(setupReveal);
})();
