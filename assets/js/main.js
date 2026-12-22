/* ------------------------------------------------------------------
   V-Lab shared script: header/nav, login guard, home page, about page,
   experiment-page shell (tabs, voice assistant, video, quiz), carousel.
   ------------------------------------------------------------------ */
(function () {
  "use strict";

  var CFG  = window.VLAB_CONFIG || {};
  var EXPS = window.VLAB_EXPERIMENTS || [];
  var base = document.body.getAttribute("data-base") || "";
  var page = document.body.getAttribute("data-page") || "";

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function expUrl(e) { return base + "experiments/" + e.slug + "/lab.html"; }

  function labAttr(e) { return ' target="_blank" rel="opener"'; }


  /* ---------------- session / login ---------------- */
  function getUser() {
    try { return JSON.parse(sessionStorage.getItem("vlab_user")); } catch (e) { return null; }
  }
  function signIn() {
    if (CFG.authMode === "google") {
      // TODO (production): run the Google sign-in with CFG.googleClientId here,
      // then store the verified profile below and continue to index.html.
      alert("Google sign-in is not configured yet. Set authMode to 'demo' in assets/js/config.js for preview.");
      return;
    }
    try { sessionStorage.setItem("vlab_user", JSON.stringify({ name: "Demo Student", mode: "demo" })); } catch (e) {}
    location.href = base + "index.html";
  }
  function signOut() {
    try { sessionStorage.removeItem("vlab_user"); } catch (e) {}
    location.href = base + "login.html";
  }
  if (page !== "login" && CFG.requireLogin && !getUser()) {
    location.replace(base + "login.html");
    return;
  }

  /* ---------------- header + nav ---------------- */
  function renderHeader() {
    var host = $("#site-header");
    if (!host) return;
    var groups = [], seen = {};
    EXPS.forEach(function (e) {
      if (!seen[e.domain]) { seen[e.domain] = []; groups.push({ d: e.domain, list: seen[e.domain] }); }
      seen[e.domain].push(e);
    });
    var menu = groups.map(function (g) {
      return '<div class="menu-group">' + esc(g.d) + "</div>" + g.list.map(function (e) {
        return '<a href="' + expUrl(e) + '"' + labAttr(e) + '><b>' + pad(e.no) + "</b>" + esc(e.name) + "</a>";
      }).join("");
    }).join("");

    host.innerHTML =
      '<div class="top-strip"></div>' +
      '<header class="site-header"><div class="header-inner">' +
        '<div class="logo-wrap"><img src="' + base + 'assets/img/logo.png" alt="PTU logo"></div>' +
        '<div class="header-text">' +
          '<h1 class="uni">' + esc(CFG.university) + "</h1>" +
          '<p class="dept">' + esc(CFG.department) + "</p>" +
          '<p class="lab">' + esc(CFG.labTitle) + "</p>" +
        "</div></div></header>" +
      '<nav class="main-nav" aria-label="Main"><ul>' +
        '<li><a href="' + base + 'index.html"' + (page === "home" ? ' class="active"' : "") + ">Home</a></li>" +
        '<li class="has-menu"><a href="#" id="expMenuBtn" aria-haspopup="true">Experiments <span class="caret">&#9662;</span></a>' +
          '<div class="menu">' + menu + "</div></li>" +
        '<li><a href="' + base + 'about.html"' + (page === "about" ? ' class="active"' : "") + ">About Team</a></li>" +
        '<li><a href="#" id="signOutBtn" class="pill-btn">Sign Out</a></li>' +
      "</ul></nav>";

    $("#signOutBtn").addEventListener("click", function (ev) { ev.preventDefault(); signOut(); });
    var li = $(".has-menu");
    $("#expMenuBtn").addEventListener("click", function (ev) { ev.preventDefault(); li.classList.toggle("open"); });
    document.addEventListener("click", function (ev) { if (!li.contains(ev.target)) li.classList.remove("open"); });
  }

  /* ---------------- home page ---------------- */
  function renderHome() {
    var tb = $("#exp-table-body");
    if (tb) {
      tb.innerHTML = EXPS.map(function (e) {
        return "<tr><td>" + pad(e.no) + "</td><td>" + esc(e.name) + "</td><td>" + esc(e.domain) +
               '</td><td><a class="act" href="' + expUrl(e) + '"' + labAttr(e) + '>Click Here</a></td></tr>';
      }).join("");
    }
    var co = $("#outcome-list");
    if (co) {
      co.innerHTML = (window.VLAB_OUTCOMES || []).map(function (c) {
        return '<div class="co-card"><div class="co-badge">' + esc(c.co) + "</div><p>" + esc(c.text) +
               '</p><div class="co-focus">Focus: ' + esc(c.focus) + "</div></div>";
      }).join("");
    }
  }

  /* ---------------- about page ---------------- */
  function renderAbout() {
    var host = $("#team-grid");
    if (!host) return;
    var batch = CFG.batch || "2028";
    var m = CFG.mentor || {};

    /* mentor's message */
    var mc = $("#mentor-card");
    if (mc) {
      mc.innerHTML =
        '<div class="mentor-text"><h2>Mentor\'s Message</h2>' +
          "<blockquote>&ldquo;" + esc(m.message || "") + "&rdquo;</blockquote></div>" +
        '<div class="mentor-side"><div class="mentor-photo">' +
          '<img src="' + base + esc(m.photo || "assets/img/mentor.jpg") + '" alt="' + esc(m.name || "Mentor") + '" ' +
          "onerror=\"this.onerror=null;this.src='" + base + "assets/img/mentor-placeholder.svg'\"></div>" +
          '<h3 class="mentor-name">' + esc(m.name || "") + "</h3>" +
          '<p class="mentor-role">' + esc(m.designation || "") + "<br>" + esc(m.department || "") + "</p></div>";
    }
    var sub = $("#teams-sub");
    if (sub) sub.innerHTML = "This Virtual Laboratory is the result of collaborative research and development by the ECE Batch of " +
      esc(batch) + ".<br>Click any card to view the specific team members and their contributions.";

    /* team cards */
    host.innerHTML = EXPS.map(function (e, i) {
      return '<article class="team-card" tabindex="0" role="button" data-i="' + i + '" aria-label="' + esc(e.teamName || "Team " + pad(e.team)) + ' - view details">' +
        '<div class="co-badge small">' + pad(e.team) + "</div>" +
        "<h3>" + esc(e.teamName || "Team " + pad(e.team)) + "</h3>" +
        '<p class="team-tag">' + esc(e.tagline || e.name) + "</p>" +
        '<span class="view-details">View Details</span></article>';
    }).join("");

    /* details pop-up */
    var modal = $("#team-modal");
    function close() { modal.hidden = true; document.body.classList.remove("modal-open"); }
    function open(i) {
      var e = EXPS[i], list = e.members || [], html = "";
      $("#tm-badge").textContent = pad(e.team);
      $("#tm-title").textContent = e.teamName || "Team " + pad(e.team);
      $("#tm-exp").textContent = "Experiment " + pad(e.no) + ": " + e.name + " (" + e.domain + ")";
      $("#tm-contrib").textContent = e.contribution || "";
      for (var k = 0; k < 6; k++) {
        var mem = list[k];
        html += mem ? "<li><b>" + esc(mem.name) + "</b>" + (mem.reg ? " <span>" + esc(mem.reg) + "</span>" : "") + "</li>"
                    : '<li class="todo">Student name ' + (k + 1) + " &middot; Reg. No.</li>";
      }
      $("#tm-members").innerHTML = html;
      $("#tm-link").setAttribute("href", expUrl(e));
      $("#tm-link").setAttribute("target", "_blank"); $("#tm-link").setAttribute("rel", "opener");
      modal.hidden = false; document.body.classList.add("modal-open");
      $("#tm-close").focus();
    }
    host.addEventListener("click", function (ev) {
      var c = ev.target.closest(".team-card"); if (c) open(+c.getAttribute("data-i"));
    });
    host.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      var c = ev.target.closest(".team-card"); if (c) { ev.preventDefault(); open(+c.getAttribute("data-i")); }
    });
    $("#tm-close").addEventListener("click", close);
    modal.addEventListener("click", function (ev) { if (ev.target === modal) close(); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !modal.hidden) close(); });
  }

  /* ---------------- login carousel ---------------- */
  function initCarousel() {
    var root = $("#carousel");
    if (!root) return;
    var slides = root.querySelectorAll(".slide"), dots = root.querySelectorAll(".dot"), i = 0, timer;
    function show(n) {
      i = (n + slides.length) % slides.length;
      for (var k = 0; k < slides.length; k++) {
        slides[k].classList.toggle("on", k === i);
        dots[k].classList.toggle("on", k === i);
      }
      $("#capTitle").textContent = slides[i].getAttribute("data-title");
      $("#capText").textContent  = slides[i].getAttribute("data-text");
    }
    function auto() { clearInterval(timer); timer = setInterval(function () { show(i + 1); }, 5000); }
    $("#prevSlide").addEventListener("click", function () { show(i - 1); auto(); });
    $("#nextSlide").addEventListener("click", function () { show(i + 1); auto(); });
    for (var d = 0; d < dots.length; d++) (function (n) {
      dots[n].addEventListener("click", function () { show(n); auto(); });
    })(d);
    show(0); auto();
  }

  /* ---------------- experiment page shell ---------------- */
  function renderExperiment() {
    var root = $("#exp-root");
    if (!root) return;
    var no = parseInt(document.body.getAttribute("data-exp"), 10);
    var e = EXPS.filter(function (x) { return x.no === no; })[0];
    if (!e) { root.innerHTML = "<p>Experiment not found.</p>"; return; }
    var prev = EXPS.filter(function (x) { return x.no === no - 1; })[0];
    var next = EXPS.filter(function (x) { return x.no === no + 1; })[0];

    document.title = "Experiment " + pad(e.no) + " - " + e.name + " | DCN V-Lab";

    /* The team's working virtual lab (already containing Aim, Theory, Procedure, Simulation,
       Demo Video, Quiz ...) is shown directly - the portal adds no tabs of its own. */
    root.innerHTML =
      '<div class="container exp-wrap">' +
        '<div class="crumb"><a href="' + base + 'index.html">Home</a> &rsaquo; ' + esc(e.domain) + " &rsaquo; " + esc(e.name) + "</div>" +
        '<h1 class="exp-title">Experiment ' + pad(e.no) + ": " + esc(e.name) + "</h1>" +
        '<div class="exp-meta"><span class="chip">' + esc(e.domain) + '</span><span class="chip alt">Team ' + pad(e.team) + "</span></div>" +
        '<div class="sim-area" id="sim-slot"></div>' +
        '<div class="exp-nav">' +
          (prev ? '<a class="btn ghost" href="' + expUrl(prev) + '"' + labAttr(prev) + '>&larr; ' + esc(prev.name) + "</a>" : "<span></span>") +
          (next ? '<a class="btn" href="' + expUrl(next) + '"' + labAttr(next) + '>' + esc(next.name) + " &rarr;</a>" : "<span></span>") +
        "</div>" +
      "</div>";

    /* move the team's own virtual-lab markup into the page */
    var teamSim = $("#team-simulation");
    if (teamSim && (teamSim.children.length || teamSim.textContent.replace(/\s+/g, ""))) {
      teamSim.hidden = false; $("#sim-slot").appendChild(teamSim);
    } else {
      $("#sim-slot").innerHTML = '<div class="empty-note"><p>This virtual lab will be published soon.</p></div>';
    }
  }

  /* ---------------- boot ---------------- */
  renderHeader();
  renderHome();
  renderAbout();
  renderExperiment();
  initCarousel();
  var gbtn = $("#googleBtn");
  if (gbtn) gbtn.addEventListener("click", signIn);
  if (page === "login" && getUser() && CFG.authMode === "demo") { /* stay on login; user may sign in again */ }
})();
