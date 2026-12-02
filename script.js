// 1) 소식 불러오기: news.json을 읽어 날짜 최신순으로 표시하고, 가장 최근 소식을 맨 위 카드로 강조합니다.
// 2) 스크롤 등장 애니메이션: 화면에 처음 들어올 때 한 번만 아래에서 위로 나타납니다.
(function () {
  var TAGS = { "수상": "award", "논문": "paper", "출전": "event", "공지": "notice" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // **굵게**, ==파란 강조== 표시를 HTML로 바꿉니다. (그 외 HTML은 그대로 글자로 보입니다)
  function fmt(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/==(.+?)==/g, "<mark>$1</mark>");
  }

  var PIN = '<span class="npin"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/></svg>고정</span>';
  var PHOTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/></svg><span>사진</span>';

  function renderNews(list) {
    var box = document.getElementById("news-list");
    if (!box) return;
    // "pin": true 인 소식을 맨 앞에 두고, 그 안에서는 각각 날짜 최신순으로 정렬합니다.
    list = (list || []).slice().sort(function (a, b) {
      var pa = a.pin === true ? 1 : 0, pb = b.pin === true ? 1 : 0;
      if (pa !== pb) return pb - pa;
      return String(b.date).localeCompare(String(a.date));
    });
    if (!list.length) {
      box.innerHTML = '<p class="nempty">아직 등록된 소식이 없습니다.</p>';
      return;
    }
    box.innerHTML = list.map(function (n) {
      var cls = TAGS[n.tag] || "notice";
      var img = n.image
        ? '<img src="' + esc(n.image) + '" alt="' + esc(String(n.alt || n.title).replace(/\*\*|==/g, "")) + '" loading="lazy">'
        : PHOTO;
      var title = n.link
        ? '<a class="nlink" href="' + esc(n.link) + '" target="_blank" rel="noopener">' + fmt(n.title) + "</a>"
        : fmt(n.title);
      return '<article class="ncard' + (n.pin === true ? " pinned" : "") + '">' +
        '<div class="nimg">' + img + "</div>" +
        '<div class="nbody">' +
        '<p class="nmeta">' + (n.pin === true ? PIN : "") + '<span class="ntag ' + cls + '">' + esc(n.tag) + '</span><span class="date">' + esc(n.date) + "</span></p>" +
        "<h3>" + title + "</h3>" +
        (n.desc ? '<p class="ndesc">' + fmt(n.desc) + "</p>" : "") +
        "</div></article>";
    }).join("");
  }

  function setupCarousel() {
    var g = document.getElementById("news-list");
    var c = document.querySelector(".ncontrols");
    if (!g || !c) return;
    var b = c.querySelectorAll(".narrow");
    var smooth = !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    function update() {
      var max = g.scrollWidth - g.clientWidth;
      c.hidden = max <= 2;
      b[0].disabled = g.scrollLeft <= 2;
      b[1].disabled = g.scrollLeft >= max - 2;
    }
    function stepWidth() {
      var card = g.querySelector(".ncard");
      if (!card) return g.clientWidth;
      var gap = parseFloat(getComputedStyle(g).columnGap) || 0;
      return card.getBoundingClientRect().width + gap;
    }
    Array.prototype.forEach.call(b, function (btn) {
      btn.addEventListener("click", function () {
        g.scrollBy({ left: Number(btn.getAttribute("data-dir")) * stepWidth(), behavior: smooth ? "smooth" : "auto" });
      });
    });
    var raf = 0;
    g.addEventListener("scroll", function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("load", update);
    update();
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
    root.querySelectorAll(".three, .four, .two, .ngrid, .cta .wrap").forEach(function (g) {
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
      if (ul) ul.innerHTML = '<p class="nempty">소식을 불러오지 못했습니다.</p>';
    })
    .then(function () { setupCarousel(); setupReveal(); });
})();
