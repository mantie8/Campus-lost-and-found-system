(() => {
  "use strict";

  const app = document.getElementById("app");
  const toastRegion = document.getElementById("toast-region");
  const apiBase = String(window.CAMPUSFIND_API_BASE_URL || "").replace(/\/+$/, "");
  const extraScreens = new Map();
  const SESSION_KEY = "campusfind.session";
  const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
  const reportCategories = ["Bags", "Electronics", "Accessories", "ID & Cards", "Books & Stationery", "Clothing", "Keys", "Other"];
  const categoryIcons = { Bags: "bag", Electronics: "phone", Accessories: "bottle", "ID & Cards": "id" };
  const campusLocations = [
    { building: "Main Library", detail: "Ground floor" },
    { building: "Main Library", detail: "2nd floor" },
    { building: "Student Center", detail: "" },
    { building: "Engineering Block", detail: "" },
    { building: "Science Lab 3", detail: "" },
    { building: "Arts Courtyard", detail: "" },
    { building: "Sports Complex", detail: "" },
    { building: "Halls of Residence", detail: "" }
  ];
  const reportTips = {
    found: [
      "Take the photo in even lighting against a plain surface.",
      "Hold back one detail (like a wallpaper or sticker) for the verification question.",
      "Drop found items at the security office within 24 hours.",
      "Pick the closest campus building so filters work accurately."
    ],
    lost: [
      "Describe marks, stickers, or damage that make the item yours.",
      "Check the community board for matching found items first.",
      "Add a photo of the same model if you have one.",
      "Pick the closest campus building so filters work accurately."
    ]
  };
  const state = {
    demo: null,
    adminDemo: null,
    activityDemo: null,
    items: [],
    queue: "claims",
    statusFilter: "all",
    search: "",
    category: "all",
    location: "all",
    submittedClaims: new Map(),
    user: readSession(),
    authRole: "student",
    returnTo: "",
    photoUrl: "",
    boardMode: "public"
  };

  const iconPaths = {
    search: '<circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4 4"></path>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect>',
    globe: '<circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"></path>',
    plus: '<path d="M12 5v14M5 12h14"></path>',
    shield: '<path d="M12 3 19 6v5c0 4.7-3 8-7 10-4-2-7-5.3-7-10V6l7-3Z"></path><path d="m9 12 2 2 4-4"></path>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3"></path>',
    phone: '<rect x="6" y="2.5" width="12" height="19" rx="2"></rect><path d="M10 5h4M11 18.5h2"></path>',
    bag: '<path d="M5 8h14l1 13H4L5 8Z"></path><path d="M9 8V6a3 3 0 0 1 6 0v2"></path>',
    headphones: '<path d="M4 13v-2a8 8 0 0 1 16 0v2"></path><path d="M4 13h4v7H6a2 2 0 0 1-2-2v-5ZM20 13h-4v7h2a2 2 0 0 0 2-2v-5Z"></path>',
    bottle: '<path d="M9 3h6v3l1 2v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l1-2V3Z"></path><path d="M9 6h6M8 11h8"></path>',
    id: '<rect x="3" y="5" width="18" height="15" rx="2"></rect><circle cx="9" cy="11" r="2"></circle><path d="M6 17c.7-2 5.3-2 6 0M14 10h4M14 14h4"></path>',
    pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"></path><circle cx="12" cy="10" r="2.5"></circle>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"></path><circle cx="12" cy="13" r="3"></circle>',
    check: '<path d="m5 12 4 4L19 6"></path>',
    logout: '<path d="M10 17l5-5-5-5M15 12H3"></path><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"></path>',
    reset: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"></path><path d="M3 3v5h5"></path>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"></path><path d="M4 6h.01M4 12h.01M4 18h.01"></path>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>',
    imagePlus: '<path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7"></path><path d="M16 5h6M19 2v6"></path><circle cx="9" cy="9" r="2"></circle><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"></path>'
  };

  function readSession() {
    try {
      const user = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) || "null");
      return isValidUser(user) ? user : null;
    } catch {
      return null;
    }
  }

  function saveSession(user) {
    // Claims shown as "sent for review" belong to the signed-in person: forget them on
    // logout, session expiry, or when a different account signs in.
    if (!user || user.email !== state.user?.email) state.submittedClaims.clear();
    state.user = user;
    try {
      if (user) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
      else window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Storage can be unavailable (private mode); the session then lasts until reload.
    }
  }

  function isValidUser(user) {
    return Boolean(user) && typeof user.name === "string" && user.name.trim() !== "" && (user.role === "student" || user.role === "admin");
  }

  function firstName(name) {
    return String(name || "").trim().split(/\s+/)[0] || "Student";
  }

  function initials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "A";
  }

  // ---------- Settings menu & theme ----------

  const THEME_KEY = "campusfind.theme";

  function currentTheme() {
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Storage unavailable: the choice lasts for this page view only.
    }
    document.querySelectorAll("[data-action='toggle-theme']").forEach((item) => {
      item.setAttribute("aria-checked", String(theme === "dark"));
    });
  }

  function settingsMenu(direction = "down") {
    return `<div class="settings${direction === "up" ? " opens-up" : ""}">
      <button class="icon-button" type="button" data-action="toggle-settings" aria-label="Settings" aria-haspopup="menu" aria-expanded="false">${icon("settings")}</button>
      <div class="settings-menu" role="menu" aria-label="Settings" hidden>
        <button class="settings-item" type="button" role="menuitemcheckbox" data-action="toggle-theme" aria-checked="${currentTheme() === "dark"}">${icon("moon")}<span>Dark mode</span><span class="switch" aria-hidden="true"></span></button>
        ${state.user ? `<button class="settings-item" type="button" role="menuitem" data-action="logout">${icon("logout")}<span>Log out</span></button>` : ""}
      </div>
    </div>`;
  }

  function closeSettingsMenus(except = null) {
    document.querySelectorAll(".settings").forEach((settings) => {
      if (settings === except) return;
      settings.querySelector(".settings-menu").hidden = true;
      settings.querySelector("[data-action='toggle-settings']").setAttribute("aria-expanded", "false");
    });
  }

  function toggleSettingsMenu(button) {
    const settings = button.closest(".settings");
    const menu = settings.querySelector(".settings-menu");
    const opening = menu.hidden;
    closeSettingsMenus(settings);
    menu.hidden = !opening;
    button.setAttribute("aria-expanded", String(opening));
    if (opening) menu.querySelector(".settings-item")?.focus();
  }

  function icon(name, className = "") {
    const path = iconPaths[name] || iconPaths.list;
    return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function dateLabel(value) {
    const date = new Date(`${value}T12:00:00`);
    if (Number.isNaN(date.getTime())) return escapeHTML(value);
    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric"
    }).format(date);
  }

  function localDateString() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${month}-${day}`;
  }

  function statusLabel(status) {
    const labels = {
      found: "Found",
      lost: "Lost",
      claimed: "Claimed",
      review: "Needs review",
      pending: "Awaiting approval",
      pickup: "Approved, awaiting pickup",
      approved: "Approved",
      rejected: "Rejected",
      returned: "Returned"
    };
    return labels[status] || status;
  }

  function statusBadge(status, label = statusLabel(status)) {
    const className = ["found", "lost", "claimed", "review", "pending", "approved", "returned"].includes(status)
      ? `status-${status}`
      : status === "pickup" ? "status-approved" : "status-claimed";
    return `<span class="status-badge ${className}">${escapeHTML(label)}</span>`;
  }

  function brand() {
    return `<a class="brand" href="#browse" aria-label="CampusFind home"><span class="brand-mark">${icon("search")}</span><span>CampusFind</span></a>`;
  }

  function publicHeader(active = "browse") {
    const user = state.user;
    const isAdmin = user?.role === "admin";
    const home = isAdmin ? "#admin" : "#activity";
    const current = (name) => active === name ? 'aria-current="page"' : "";
    const name = firstName(user?.name);
    return `<header class="site-header">
      ${brand()}
      <nav class="site-nav" aria-label="Main navigation">
        <a href="#browse" ${current("browse")}>Browse</a>
        <a href="#how-it-works">How it works</a>
        <a href="#report/found" ${current("report")}>Report item</a>
        ${user ? `<a href="${home}" ${current("activity")}>${isAdmin ? "Dashboard" : "My activity"}</a>` : ""}
      </nav>
      <div class="header-actions">
        ${user
          ? `<a class="user-chip" href="${home}" aria-label="Signed in as ${escapeHTML(user.name)}"><span class="user-avatar">${escapeHTML(name.charAt(0).toUpperCase())}</span><span>${escapeHTML(name)}</span></a>`
          : '<a class="button-link" href="#login">Log in</a><a class="button" href="#signup">Sign up</a>'}
        ${settingsMenu()}
      </div>
    </header>`;
  }

  // Only show photos from same-origin paths, http(s) URLs, or image data URLs.
  function safePhotoUrl(value) {
    const url = String(value || "").trim();
    if (!url) return "";
    if (/^data:image\/(png|jpeg);base64,/i.test(url)) return url;
    if (/^https?:\/\//i.test(url) || url.startsWith("/") || !/^[a-z][a-z0-9+.-]*:/i.test(url)) return url;
    return "";
  }

  function itemVisual(item, extraClass = "") {
    const photo = safePhotoUrl(item.photo);
    return `<div class="item-visual ${extraClass}${photo ? " has-photo" : ""}">
      ${photo ? `<img class="item-photo" src="${escapeHTML(photo)}" alt="Photo of ${escapeHTML(item.title)}" loading="lazy">` : icon(item.icon)}
      ${statusBadge(item.status)}
      <span class="category-chip">${escapeHTML(item.category)}</span>
    </div>`;
  }

  function itemAction(item) {
    if (state.boardMode === "admin") {
      if (item.status === "lost") {
        return `<button class="item-action item-action-danger" type="button" data-action="remove-item" data-id="${escapeHTML(item.id)}">Remove</button>`;
      }
      const labels = { found: "Awaiting owner", claimed: "Returned to owner" };
      return `<span class="item-action item-action-static">${labels[item.status] || statusLabel(item.status)}</span>`;
    }
    if (item.status === "found") {
      return `<button class="item-action" type="button" data-action="open-claim" data-id="${escapeHTML(item.id)}">This might be mine</button>`;
    }
    if (item.status === "lost") {
      return `<a class="item-action" href="#report/found">I found this item</a>`;
    }
    return '<span class="item-action item-action-static">Successfully returned</span>';
  }

  function itemCard(item) {
    return `<article class="item-card">
      ${itemVisual(item)}
      <div class="item-meta"><span>${dateLabel(item.date)}</span><span class="item-number">#${escapeHTML(item.id)}</span></div>
      <h3>${escapeHTML(item.title)}</h3>
      <p class="item-description">${escapeHTML(item.description)}</p>
      <div class="item-location">
        <span>${icon("pin")}${escapeHTML(item.location)}</span>
        ${itemAction(item)}
      </div>
    </article>`;
  }

  function heroPreviewCard(item) {
    return `<article class="preview-item">
      ${itemVisual(item)}
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.location)}${item.locationDetail ? ` · ${escapeHTML(item.locationDetail)}` : ""}</p>
    </article>`;
  }

  function howItWorks() {
    return `<section class="how-section" id="how-it-works" aria-labelledby="how-title">
      <div class="how-inner">
        <div>
          <p class="eyebrow">Simple &amp; secure</p>
          <h2 id="how-title">From missing to found in three steps.</h2>
          <p class="how-copy">Every handover goes through the campus security office so neither finder nor owner has to share personal contact details publicly.</p>
          <div class="how-assurance">${icon("shield")}<span>Claims are privately verified</span></div>
        </div>
        <div class="steps">
          <article class="step"><span class="step-number">01</span><span class="step-icon">${icon("camera")}</span><div><h3>Report it</h3><p>Admins or students post the item with a clear photo, location, and a private verification question only the real owner can answer.</p></div></article>
          <article class="step"><span class="step-number">02</span><span class="step-icon">${icon("search")}</span><div><h3>Find a match</h3><p>Browse or filter the community board by category, campus building, and status without needing an account first.</p></div></article>
          <article class="step"><span class="step-number">03</span><span class="step-icon">${icon("check")}</span><div><h3>Verify &amp; collect</h3><p>Answer the verification question. Once an admin approves your claim, pick up your item at the security office with your student ID.</p></div></article>
        </div>
      </div>
    </section>`;
  }

  function boardSection({ admin = false } = {}) {
    return `<section class="board-section${admin ? " admin-board" : ""}" id="board" aria-labelledby="board-title">
          ${admin ? "" : `<div class="section-topline">
            <div><p class="eyebrow">Community board</p><h2 class="section-heading" id="board-title">Recently reported</h2></div>
          </div>`}
          <div class="board-controls" role="search" aria-label="Filter reports">
            <label class="control-wrap">
              ${icon("search")}
              <span class="visually-hidden">Search items</span>
              <input class="field" id="item-search" type="search" value="${escapeHTML(state.search)}" placeholder="Search by item, colour, or keyword...">
            </label>
            <label><span class="visually-hidden">Category</span><select class="select-field" id="category-filter"><option value="all">All categories</option>${categoryOptions()}</select></label>
            <label><span class="visually-hidden">Location</span><select class="select-field" id="location-filter"><option value="all">All locations</option>${locationOptions()}</select></label>
            <button class="button" type="button" data-action="reset-filters">${icon("reset")}Reset</button>
          </div>
          <div class="filter-tabs" role="group" aria-label="Filter by item status">
            ${["all", "found", "lost", "claimed"].map((filter) => `<button class="filter-tab" type="button" data-action="status-filter" data-status="${filter}" aria-pressed="${state.statusFilter === filter}">${capitalize(filter)}</button>`).join("")}
            <span class="result-count" id="result-count"></span>
          </div>
          <div class="item-grid" id="item-grid" aria-live="polite"></div>
        </section>`;
  }

  function initBoard() {
    document.getElementById("category-filter").value = state.category;
    document.getElementById("location-filter").value = state.location;
    updateBoard();
  }

  function renderHome() {
    state.boardMode = "public";
    const previewItems = state.items.filter((item) => item.status === "found").slice(0, 2);
    const currentYear = new Date().getFullYear();
    app.innerHTML = `${publicHeader("browse")}
      <main id="main-content" class="home-main">
        <section class="hero" aria-labelledby="hero-title">
          <div>
            <p class="eyebrow">Campus lost &amp; found</p>
            <h1 id="hero-title">Lost something?<br>Let&rsquo;s bring it home.</h1>
            <p class="hero-copy">Items handed in at campus reception are photographed and listed here. Spot yours, answer one private question, and collect it from the security office.</p>
            <div class="hero-actions">
              <a class="button" href="#report/found">I found something</a>
              <a class="button-quiet" href="#report/lost">I lost something</a>
            </div>
            <div class="trust-points">
              <span class="trust-point">${icon("shield")}Claims verified by admins</span>
              <span class="trust-point">${icon("lock")}Personal details stay private</span>
            </div>
          </div>
          <div class="hero-preview" aria-label="Recently found items">
            ${previewItems.map(heroPreviewCard).join("")}
            <div class="preview-banner">
              <span class="preview-banner-copy">${icon("shield")}<span>${state.demo ? `${state.demo.returnedCount} items returned to owners this week at the security office` : "Items are returned to owners each week at the security office"}</span></span>
              <strong>Student ID required</strong>
            </div>
          </div>
        </section>
        ${boardSection()}
      </main>
      ${howItWorks()}
      <footer class="site-footer">
        ${brand()}
        <nav class="site-footer-nav" aria-label="Footer navigation"><a href="#browse">Browse</a><a href="#how-it-works">How it works</a><a href="#report">Report item</a><span>© ${currentYear}</span></nav>
      </footer>`;

    initBoard();
  }

  function capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function categoryOptions() {
    return uniqueValues(state.items.map((item) => item.category))
      .map((category) => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
  }

  function locationOptions() {
    return uniqueValues(state.items.map((item) => item.location))
      .map((location) => `<option value="${escapeHTML(location)}">${escapeHTML(location)}</option>`).join("");
  }

  function uniqueValues(values) {
    return [...new Set(values)].sort((a, b) => a.localeCompare(b));
  }

  function filteredItems() {
    const query = state.search.trim().toLocaleLowerCase();
    return state.items.filter((item) => {
      const matchesStatus = state.statusFilter === "all" || item.status === state.statusFilter;
      const matchesCategory = state.category === "all" || item.category === state.category;
      const matchesLocation = state.location === "all" || item.location === state.location;
      const haystack = `${item.title} ${item.category} ${item.location} ${item.locationDetail || ""} ${item.description}`.toLocaleLowerCase();
      return matchesStatus && matchesCategory && matchesLocation && (!query || haystack.includes(query));
    });
  }

  function updateBoard() {
    const grid = document.getElementById("item-grid");
    const count = document.getElementById("result-count");
    if (!grid || !count) return;
    const matches = filteredItems();
    count.textContent = `Showing ${matches.length} of ${state.items.length} items`;
    grid.innerHTML = matches.length
      ? matches.map(itemCard).join("")
      : '<div class="empty-results">No items match these filters. Try changing your search or resetting the filters.</div>';
  }

  async function renderClaim(itemId) {
    let item = state.items.find((candidate) => candidate.id === itemId);
    if (!item && apiBase) item = await api.getItem(itemId);
    if (!item) {
      renderNotFound("We couldn’t find that item.", "It may have been removed or the link may be incorrect.");
      return;
    }

    const submittedClaim = state.submittedClaims.get(itemId);
    const canClaim = item.status === "found";
    app.innerHTML = `${publicHeader("browse")}
      <main id="main-content" class="detail-main">
        <a class="back-link" href="#browse">← Back to the board</a>
        <div class="detail-layout">
          <section aria-labelledby="claim-item-title">
            ${itemVisual(item, "detail-visual")}
            <div class="detail-meta"><span>Reported ${dateLabel(item.date)}</span><span class="item-number">#${escapeHTML(item.id)}</span></div>
            <h1 class="claim-title" id="claim-item-title">${escapeHTML(item.title)}</h1>
            <p class="detail-description">${escapeHTML(item.description)}</p>
            <div class="detail-facts">
              <div class="detail-fact"><span>Location found</span><strong>${escapeHTML(item.location)}</strong></div>
              <div class="detail-fact"><span>Date found</span><strong>${dateLabel(item.date)}</strong></div>
              <div class="detail-fact"><span>Collect from</span><strong>Campus security office, with your student ID</strong></div>
            </div>
          </section>
          ${submittedClaim ? confirmationMarkup(submittedClaim) : canClaim ? (state.user?.role === "admin" ? adminClaimNote() : claimForm(item)) : unavailableClaim(item)}
        </div>
      </main>`;

    const form = document.getElementById("claim-form");
    if (form) form.addEventListener("submit", (event) => submitClaim(event, item));
  }

  function claimForm(item) {
    if (!state.user) {
      return `<aside class="claim-panel" aria-labelledby="claim-panel-title">
        <div class="claim-panel-heading">
          <span class="claim-panel-icon">${icon("shield")}</span>
          <div><h2 id="claim-panel-title">Is this yours?</h2><p>Log in with your student account to answer the verification question.</p></div>
        </div>
        <a class="button claim-submit" href="#login" data-action="login-to-claim">Log in to claim</a>
        <p class="privacy-note">${icon("lock")}Your answer is only visible to authorised admins.</p>
      </aside>`;
    }
    return `<aside class="claim-panel" aria-labelledby="claim-panel-title">
      <div class="claim-panel-heading">
        <span class="claim-panel-icon">${icon("shield")}</span>
        <div><h2 id="claim-panel-title">Is this yours?</h2><p>Answer one private question to claim it.</p></div>
      </div>
      <div class="question-box"><span>Verification question</span><strong>${escapeHTML(item.verificationQuestion || "Describe a detail only the owner would know.")}</strong></div>
      <form id="claim-form" novalidate>
        <label class="form-field"><span>Your answer</span><input class="field" name="answer" type="text" autocomplete="off" maxlength="160" placeholder="Type your answer" required></label>
        <label class="form-field"><span>Phone number for pickup updates</span><input class="field" name="phone" type="tel" inputmode="tel" autocomplete="tel" minlength="7" maxlength="30" placeholder="024 000 0000" required><small class="form-help">Only authorised admins can see your number.</small></label>
        <button class="button claim-submit" type="submit">Submit claim</button>
      </form>
      <p class="privacy-note">${icon("lock")}Your answer is only visible to authorised admins.</p>
    </aside>`;
  }

  function adminClaimNote() {
    return `<aside class="claim-panel" aria-labelledby="claim-panel-title">
      <div class="claim-panel-heading">
        <span class="claim-panel-icon">${icon("shield")}</span>
        <div><h2 id="claim-panel-title">Admin view</h2><p>Students claim this item from this page by answering its verification question. Claims they submit appear in your review queue.</p></div>
      </div>
      <a class="button claim-submit" href="#admin">Go to the review queue</a>
    </aside>`;
  }

  function unavailableClaim(item) {
    const message = item.status === "claimed"
      ? "This item has already been returned to its owner."
      : "This item is listed as lost. It cannot be claimed until it has been handed in.";
    return `<aside class="claim-panel"><div class="claim-panel-heading"><span class="claim-panel-icon">${icon("shield")}</span><div><h2>Claim unavailable</h2><p>${escapeHTML(message)}</p></div></div><a class="button" href="#browse">Back to the board</a></aside>`;
  }

  function confirmationMarkup(claim) {
    return `<section class="confirmation-card" aria-labelledby="claim-confirmation-title">
      <div><span class="claim-panel-icon">${icon("check")}</span><h2 id="claim-confirmation-title">Claim sent for review</h2><p>Your answer is private. An admin will review it and contact you about pickup.</p></div>
      <div class="timeline" aria-label="Claim status">
        <div class="timeline-step is-current"><span class="timeline-dot"></span><strong>Claim submitted</strong><span>${dateLabel(claim.submittedAt || localDateString())}</span></div>
        <div class="timeline-step"><span class="timeline-dot"></span><strong>Admin review</strong><span>In progress</span></div>
        <div class="timeline-step"><span class="timeline-dot"></span><strong>Collect from the security office</strong></div>
        <a class="button-quiet" href="#browse">Back to the board</a>
      </div>
    </section>`;
  }

  async function submitClaim(event, item) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const button = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);
    button.disabled = true;
    button.textContent = "Submitting…";
    try {
      const claim = await api.submitClaim({
        itemId: item.id,
        answer: String(formData.get("answer") || "").trim(),
        phone: String(formData.get("phone") || "").trim()
      });
      state.submittedClaims.set(item.id, claim);
      renderClaim(item.id);
    } catch (error) {
      showToast(error.message || "Your claim could not be submitted. Please try again.", true);
      button.disabled = false;
      button.textContent = "Submit claim";
    }
  }

  function requireSignIn() {
    if (state.user) return true;
    state.returnTo = window.location.hash;
    showToast("Log in to continue.");
    window.location.replace("#login");
    return false;
  }

  function choiceCard(name, value, label, checked, hint = "") {
    return `<label class="choice-card${hint ? " has-hint" : ""}">
      <input type="radio" name="${name}" value="${value}" ${checked ? "checked" : ""}>
      <span class="choice-dot" aria-hidden="true"></span>
      <span class="choice-text"><strong>${escapeHTML(label)}</strong>${hint ? `<small>${escapeHTML(hint)}</small>` : ""}</span>
    </label>`;
  }

  // ---------- Log in / Sign up ----------

  function renderAuth(mode) {
    if (state.user) {
      window.location.replace(state.user.role === "admin" ? "#admin" : "#activity");
      return;
    }
    const isSignup = mode === "signup";
    const isAdmin = state.authRole === "admin";
    app.innerHTML = `<div class="auth-shell">
      <aside class="auth-aside">
        ${brand()}
        <div>
          <p class="auth-display">Everything lost<br>on campus,<br>in one place.</p>
          <p class="auth-lede">Sign in to report a found item, flag something you lost, or follow your claim with the campus security office.</p>
        </div>
        <div class="auth-assurance">${icon("shield")}<div><strong>Claims are privately verified</strong><span>Your student ID and phone number are only visible to authorised admins.</span></div></div>
      </aside>
      <main id="main-content" class="auth-main">
        <div class="auth-toolbar">${settingsMenu()}</div>
        <div class="auth-panel">
          <h1 class="auth-title">${isSignup ? "Create your account" : "Welcome back"}</h1>
          <p class="auth-subtitle">${isSignup ? "Sign up to report items and track your claims." : "Log in to report items or check your claims."}</p>
          <nav class="auth-tabs" aria-label="Account">
            <a class="auth-tab" href="#login" ${!isSignup ? 'aria-current="page"' : ""}>Log in</a>
            <a class="auth-tab" href="#signup" ${isSignup ? 'aria-current="page"' : ""}>Sign up</a>
          </nav>
          <form id="auth-form" class="auth-form" novalidate>
            ${isSignup
              // Sign-up is for students only: admin accounts are created by the backend, never self-registered.
              ? `<input type="hidden" name="role" value="student">
            <label class="form-field"><span>Full name</span><input class="field" name="name" type="text" autocomplete="name" maxlength="80" placeholder="e.g. Ama Mensah" required></label>
            <label class="form-field"><span>Student ID</span><input class="field" name="studentId" type="text" autocomplete="off" maxlength="20" placeholder="e.g. 2026-0200" required></label>`
              : `<fieldset class="choice-group">
              <legend>I am a</legend>
              <div class="choice-row">
                ${choiceCard("role", "student", "Student", !isAdmin)}
                ${choiceCard("role", "admin", "Administrator", isAdmin)}
              </div>
            </fieldset>`}
            <label class="form-field"><span>Email</span><input class="field" name="email" type="email" autocomplete="email" placeholder="you@campus.edu" required></label>
            <label class="form-field"><span>Password</span><input class="field" name="password" type="password" autocomplete="${isSignup ? "new-password" : "current-password"}" minlength="8" placeholder="At least 8 characters" required></label>
            <button class="button auth-submit" type="submit">${isSignup ? "Create account" : "Log in"}</button>
          </form>
          <p class="auth-switch">${isSignup ? 'Already have an account? <a href="#login">Log in</a>' : 'New to CampusFind? <a href="#signup">Create an account</a>'}</p>
          <a class="auth-back" href="#browse">← Back to the community board</a>
        </div>
      </main>
    </div>`;
    document.getElementById("auth-form").addEventListener("submit", (event) => submitAuth(event, isSignup ? "signup" : "login"));
  }

  function updateAuthRole(role) {
    state.authRole = role === "admin" ? "admin" : "student";
    const isAdmin = state.authRole === "admin";
    const idField = document.getElementById("student-id-field");
    if (idField) {
      idField.hidden = isAdmin;
      idField.querySelector("input").disabled = isAdmin;
    }
  }

  async function submitAuth(event, mode) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = {};
    new FormData(form).forEach((value, key) => {
      data[key] = key === "password" ? String(value) : String(value).trim();
    });
    const button = form.querySelector('button[type="submit"]');
    const label = button.textContent;
    button.disabled = true;
    button.textContent = mode === "signup" ? "Creating account…" : "Logging in…";
    try {
      const user = await (mode === "signup" ? api.signup(data) : api.login(data));
      if (!isValidUser(user)) throw new Error("The account service returned an invalid session.");
      saveSession(user);
      const next = state.returnTo;
      state.returnTo = "";
      showToast(mode === "signup" ? `Welcome to CampusFind, ${firstName(user.name)}.` : `Welcome back, ${firstName(user.name)}.`);
      window.location.hash = next || (user.role === "admin" ? "#admin" : "#activity");
    } catch (error) {
      showToast(error.message || "We couldn’t sign you in. Please try again.", true);
      button.disabled = false;
      button.textContent = label;
    }
  }

  // ---------- My activity ----------

  const reportStatuses = {
    pending: { tone: "review", label: "Pending approval", detail: (r) => `Submitted ${dateLabel(r.date)}` },
    live: { tone: "found", label: "Live on the board", detail: (r) => `Posted ${dateLabel(r.statusDate || r.date)}` },
    claimed: { tone: "claimed", label: "Claimed", detail: (r) => `Returned ${dateLabel(r.statusDate || r.date)}` },
    rejected: { tone: "lost", label: "Not approved", detail: () => "Not approved by an admin" },
    removed: { tone: "lost", label: "Removed", detail: () => "Removed from the board by an admin" }
  };

  const claimStatuses = {
    review: { tone: "review", label: "In review", detail: (c) => `Submitted ${dateLabel(c.date)} · An admin is checking your answer.` },
    pickup: { tone: "found", label: "Ready to collect", detail: () => "Approved! Bring your student ID to the campus security office." },
    returned: { tone: "claimed", label: "Returned", detail: (c) => `Collected ${dateLabel(c.statusDate || c.date)} from the campus security office.` },
    rejected: { tone: "lost", label: "Not approved", detail: () => "Your answer didn’t match. Visit the security office if you think this is a mistake." }
  };

  function toneBadge(tone, label) {
    return `<span class="status-badge status-${tone}">${escapeHTML(label)}</span>`;
  }

  function countLabel(count, noun) {
    return `${count} ${noun}${count === 1 ? "" : "s"}`;
  }

  function reportActivityCard(report) {
    const status = reportStatuses[report.status] || reportStatuses.pending;
    return `<article class="activity-card">
      <div class="activity-kicker"><span>Post #${escapeHTML(report.id)} · ${report.kind === "lost" ? "Lost" : "Found"}</span>${toneBadge(status.tone, status.label)}</div>
      <h3>${escapeHTML(report.title)}</h3>
      <p>${escapeHTML(report.location)} · ${escapeHTML(status.detail(report))}</p>
    </article>`;
  }

  function claimActivityCard(claim) {
    const status = claimStatuses[claim.status] || claimStatuses.review;
    return `<article class="activity-card${claim.status === "pickup" ? " is-highlight" : ""}">
      <div class="activity-kicker"><span>${escapeHTML(claim.id)} · Item #${escapeHTML(claim.itemId)}</span>${toneBadge(status.tone, status.label)}</div>
      <h3>${escapeHTML(claim.title)}</h3>
      <p>${escapeHTML(status.detail(claim))}</p>
    </article>`;
  }

  async function renderActivity() {
    if (!requireSignIn()) return;
    if (state.user.role === "admin") {
      window.location.replace("#admin");
      return;
    }
    app.innerHTML = `${publicHeader("activity")}<main id="main-content" class="page-main"><div class="loading-state">Loading your activity…</div></main>`;
    let activity;
    try {
      activity = await api.getActivity();
    } catch (error) {
      renderErrorPage("Activity unavailable", error.message || "Your activity could not be loaded.");
      return;
    }
    if (getRoute().name !== "activity") return;
    const { reports, claims } = activity;
    app.innerHTML = `${publicHeader("activity")}
      <main id="main-content" class="page-main">
        <div class="page-topline">
          <div><p class="eyebrow eyebrow-muted">Student panel</p><h1 class="page-heading">My activity</h1><p class="page-intro">Track items you reported and follow the status of your claims.</p></div>
          <a class="button" href="#report/found">${icon("plus")}Report a new item</a>
        </div>
        <div class="activity-columns">
          <section aria-labelledby="reports-title">
            <div class="activity-column-head"><h2 id="reports-title">My reports</h2><span>${countLabel(reports.length, "post")}</span></div>
            <div class="activity-list">${reports.length ? reports.map(reportActivityCard).join("") : '<div class="activity-empty">You haven’t reported any items yet.</div>'}</div>
          </section>
          <section aria-labelledby="claims-title">
            <div class="activity-column-head"><h2 id="claims-title">My claims</h2><span>${countLabel(claims.length, "claim")}</span></div>
            <div class="activity-list">${claims.length ? claims.map(claimActivityCard).join("") : '<div class="activity-empty">No claims yet. Spot your item on the <a href="#board">board</a> to start one.</div>'}</div>
          </section>
        </div>
      </main>`;
  }

  // ---------- Report an item ----------

  function tipsMarkup(kind) {
    return reportTips[kind].map((tip) => `<li>${icon("check")}<span>${escapeHTML(tip)}</span></li>`).join("");
  }

  function renderReport(kindArg, { admin = false } = {}) {
    if (!requireSignIn()) return;
    const isAdmin = state.user.role === "admin";
    // Admins always add items from inside the admin layout; students never see it.
    if (isAdmin !== admin) {
      window.location.replace(isAdmin ? "#admin/report" : "#report/found");
      return;
    }
    const kind = !admin && kindArg === "lost" ? "lost" : "found";
    const isFound = kind === "found";
    const categories = uniqueValues([...reportCategories, ...state.items.map((item) => item.category)]);
    const heading = admin
      ? '<div><p class="eyebrow">New item</p><h1 class="admin-heading">Add a found item</h1><p class="page-intro">Log an item handed in at the security office. It goes straight onto the public board.</p></div>'
      : '<div><p class="eyebrow eyebrow-muted">New report</p><h1 class="page-heading">Report an item</h1><p class="page-intro">Share clear details so the owner or finder can spot a match quickly.</p></div>';
    const content = `
        <div class="${admin ? "admin-topline" : "page-topline"}">
          ${heading}
        </div>
        <div class="report-layout">
          <form class="report-card" id="report-form" novalidate>
            ${admin ? '<input type="hidden" name="kind" value="found">' : `<fieldset class="choice-group">
              <legend>What happened?</legend>
              <div class="choice-row">
                ${choiceCard("kind", "found", "I found something", isFound, "Hand it to security, post it here")}
                ${choiceCard("kind", "lost", "I lost something", !isFound, "Let the campus know to look")}
              </div>
            </fieldset>`}
            <div class="form-field">
              <span>Photo</span>
              <label class="photo-drop">
                <input class="visually-hidden" id="report-photo" name="photo" type="file" accept="image/jpeg,image/png" aria-describedby="photo-help">
                <span class="photo-drop-empty" id="photo-empty">${icon("imagePlus")}<strong>Add a clear photo</strong><small id="photo-help">JPG or PNG, up to 5 MB</small></span>
                <img class="photo-preview" id="photo-preview" alt="" hidden>
              </label>
              <button class="button-link photo-remove" id="photo-remove" type="button" data-action="remove-photo" hidden>Remove photo</button>
            </div>
            <label class="form-field"><span>Item name</span><input class="field" name="title" type="text" maxlength="80" placeholder="e.g. Midnight blue backpack" required></label>
            <div class="form-row">
              <label class="form-field"><span>Category</span><select class="select-field" name="category" required><option value="">Choose a category</option>${categories.map((category) => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("")}</select></label>
              <label class="form-field"><span id="date-label">${isFound ? "Date found" : "Date lost"}</span><input class="field" name="date" type="date" max="${localDateString()}" required></label>
            </div>
            <label class="form-field"><span id="location-label">${isFound ? "Where did you find it?" : "Where did you lose it?"}</span><select class="select-field" name="location" required><option value="">Choose a campus location</option>${campusLocations.map((place) => `<option value="${escapeHTML(`${place.building}|${place.detail}`)}">${escapeHTML(place.detail ? `${place.building}, ${place.detail}` : place.building)}</option>`).join("")}</select></label>
            <label class="form-field"><span>Description</span><textarea class="field textarea-field" name="description" rows="4" maxlength="500" placeholder="Colour, brand, condition…"></textarea></label>
            <section class="verify-box" id="verify-box" aria-labelledby="verify-title" ${isFound ? "" : "hidden"}>
              <div class="verify-heading">${icon("shield")}<h2 id="verify-title">Verification question</h2></div>
              <p>Only the real owner should know the answer. Never shown publicly.</p>
              <label class="form-field"><span>Question</span><input class="field" name="question" type="text" maxlength="160" placeholder="e.g. What sticker is on the front pocket?" required ${isFound ? "" : "disabled"}></label>
              <label class="form-field"><span>Correct answer (admins only)</span><input class="field" name="answer" type="text" maxlength="160" autocomplete="off" placeholder="e.g. A small yellow star" required ${isFound ? "" : "disabled"}></label>
            </section>
            <div class="report-footer">
              <p id="report-note">${admin ? "Items you add appear on the public board right away." : reportNote(kind)}</p>
              <div class="report-footer-actions">
                <a class="button-quiet" href="${admin ? "#admin" : "#activity"}">Cancel</a>
                <button class="button" id="report-submit" type="submit">${admin ? "Add found item" : isFound ? "Post found item" : "Post lost item"}</button>
              </div>
            </div>
          </form>
          <aside class="report-aside">
            <section class="tips-card" aria-labelledby="tips-title">
              <p class="eyebrow" id="tips-title">Tips for a good report</p>
              <ul class="tips-list" id="report-tips">${tipsMarkup(kind)}</ul>
            </section>
            ${admin
              ? `<section class="privacy-card">${icon("lock")}<div><strong>Answers stay private</strong><p>The correct answer is only visible to admins. Students see the question only.</p></div></section>`
              : `<section class="privacy-card">${icon("lock")}<div><strong>Your details stay private</strong><p>Your name and student ID are never displayed on the public board.</p></div></section>`}
          </aside>
        </div>`;
    app.innerHTML = admin
      ? adminShell("report", content)
      : `${publicHeader("report")}<main id="main-content" class="page-main">${content}</main>`;
    document.getElementById("report-form").addEventListener("submit", submitReport);
  }

  function reportNote(kind) {
    return kind === "lost"
      ? "Lost reports appear on the board right away."
      : "Found items are checked by an admin before they appear.";
  }

  function updateReportKind(kindValue) {
    const kind = kindValue === "lost" ? "lost" : "found";
    const isFound = kind === "found";
    const set = (id, text) => {
      const element = document.getElementById(id);
      if (element) element.textContent = text;
    };
    set("date-label", isFound ? "Date found" : "Date lost");
    set("location-label", isFound ? "Where did you find it?" : "Where did you lose it?");
    set("report-submit", isFound ? "Post found item" : "Post lost item");
    set("report-note", reportNote(kind));
    const verifyBox = document.getElementById("verify-box");
    if (verifyBox) {
      verifyBox.hidden = !isFound;
      verifyBox.querySelectorAll("input").forEach((input) => { input.disabled = !isFound; });
    }
    const tips = document.getElementById("report-tips");
    if (tips) tips.innerHTML = tipsMarkup(kind);
    history.replaceState(null, "", `#report/${kind}`);
  }

  function photoError(file) {
    if (!["image/jpeg", "image/png"].includes(file.type)) return "Choose a JPG or PNG photo.";
    if (file.size > MAX_PHOTO_BYTES) return "That photo is larger than 5 MB. Please choose a smaller one.";
    return "";
  }

  function releasePhotoPreview() {
    if (state.photoUrl) URL.revokeObjectURL(state.photoUrl);
    state.photoUrl = "";
  }

  function updatePhotoPreview(input) {
    const preview = document.getElementById("photo-preview");
    const empty = document.getElementById("photo-empty");
    const remove = document.getElementById("photo-remove");
    releasePhotoPreview();
    let file = input.files?.[0];
    const error = file ? photoError(file) : "";
    if (error) {
      showToast(error, true);
      input.value = "";
      file = null;
    }
    if (!file) {
      preview.hidden = true;
      preview.removeAttribute("src");
      empty.hidden = false;
      remove.hidden = true;
      return;
    }
    state.photoUrl = URL.createObjectURL(file);
    preview.src = state.photoUrl;
    preview.alt = `Preview of ${file.name}`;
    preview.hidden = false;
    empty.hidden = true;
    remove.hidden = false;
  }

  async function submitReport(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const formData = new FormData(form);
    const text = (name) => String(formData.get(name) || "").trim();
    const [building, detail = ""] = text("location").split("|");
    const kind = text("kind") === "lost" ? "lost" : "found";
    const photo = form.elements.photo.files[0] || null;
    const report = {
      kind,
      title: text("title"),
      category: text("category"),
      date: text("date"),
      building,
      locationDetail: detail,
      description: text("description"),
      question: kind === "found" ? text("question") : "",
      answer: kind === "found" ? text("answer") : "",
      photo
    };
    const button = document.getElementById("report-submit");
    button.disabled = true;
    button.textContent = "Posting…";
    try {
      const result = await api.submitReport(report);
      const isAdmin = state.user.role === "admin";
      const isLive = result?.status === "approved" || result?.status === "live";
      if (isLive) {
        try {
          state.items = await api.getItems();
        } catch {
          // The item was saved; the board simply refreshes on the next load.
        }
      }
      showToast(isAdmin
        ? "Item added. It’s now live on the public board."
        : isLive
          ? "Your lost report is now live on the board."
          : "Thanks! An admin will check your post before it appears on the board.");
      window.location.hash = isAdmin ? "#admin/board" : "#activity";
    } catch (error) {
      showToast(error.message || "Your report could not be posted. Please try again.", true);
      button.disabled = false;
      button.textContent = state.user.role === "admin" ? "Add found item" : kind === "found" ? "Post found item" : "Post lost item";
    }
  }

  function adminShell(active, mainContent) {
    const current = (name) => active === name ? 'aria-current="page"' : "";
    return `<div class="admin-shell">
        <aside class="admin-sidebar">
          ${brand()}
          <nav class="admin-side-nav" aria-label="Administrator navigation">
            <a class="admin-side-link" href="#admin" ${current("dashboard")}>${icon("grid")}Dashboard</a>
            <a class="admin-side-link" href="#admin/board" ${current("board")}>${icon("globe")}Public board</a>
            <a class="admin-side-link" href="#admin/report" ${current("report")}>${icon("plus")}Add a found item</a>
          </nav>
          <div class="admin-account">
            <div class="admin-profile">
              <span class="user-avatar">${escapeHTML(initials(state.user?.name || "Administrator"))}</span>
              <div><strong>${escapeHTML(state.user?.name || "Administrator")}</strong><span>Administrator</span></div>
              ${settingsMenu("up")}
            </div>
          </div>
        </aside>
        <main class="admin-main" id="main-content">
          ${mainContent}
        </main>
      </div>`;
  }

  function renderAdminBoard() {
    state.boardMode = "admin";
    app.innerHTML = adminShell("board", `
          <div class="admin-topline">
            <div><p class="eyebrow">Public board</p><h1 class="admin-heading">Community board</h1><p class="page-intro">This is exactly what students and visitors see on the public board.</p></div>
            <a class="button-quiet" href="#browse">${icon("globe")}Open public site</a>
          </div>
          ${boardSection({ admin: true })}`);
    initBoard();
  }

  async function renderAdmin(view = "") {
    // UX guard only: the backend must still refuse admin data to non-admins.
    if (!requireSignIn()) return;
    if (state.user.role !== "admin") {
      showToast("That page is for admins only.", true);
      window.location.replace("#activity");
      return;
    }
    if (view === "board") {
      renderAdminBoard();
      return;
    }
    if (view === "report") {
      renderReport("found", { admin: true });
      return;
    }
    app.innerHTML = '<div class="loading-state">Loading admin dashboard…</div>';
    try {
      state.admin = await api.getAdminDashboard();
      // The person may have navigated away while the dashboard was loading.
      const route = getRoute();
      if (route.name !== "admin" || route.view) return;
      const { summary, claims, posts } = state.admin;
      const activeClaims = claims.filter((claim) => claim.status === "review" || claim.status === "pickup");
      const pendingPosts = posts.filter((post) => post.status === "pending");
      const queueItems = state.queue === "claims" ? activeClaims : pendingPosts;
      app.innerHTML = adminShell("dashboard", `
          <div class="admin-topline">
            <div><p class="eyebrow">Admin dashboard</p><h1 class="admin-heading">Review &amp; confirm returns</h1></div>
          </div>
          <section class="admin-summary" aria-label="Dashboard summary">
            <article class="summary-card"><span>Claims to review</span><strong>${summary.claimsToReview}</strong></article>
            <article class="summary-card"><span>Posts awaiting approval</span><strong>${summary.postsAwaitingApproval}</strong></article>
            <article class="summary-card"><span>Awaiting pickup</span><strong>${summary.awaitingPickup}</strong></article>
            <article class="summary-card is-highlight"><span>Returned to owners</span><strong>${summary.returnedCount}</strong></article>
          </section>
          <div class="queue-tabs" role="group" aria-label="Review queues">
            <button class="queue-tab" type="button" data-action="queue-tab" data-queue="claims" aria-pressed="${state.queue === "claims"}">Claims (${activeClaims.length})</button>
            <button class="queue-tab" type="button" data-action="queue-tab" data-queue="posts" aria-pressed="${state.queue === "posts"}">Posts (${pendingPosts.length})</button>
          </div>
          <section class="queue-list" aria-label="${state.queue === "claims" ? "Claims" : "Posts"}">
            ${queueItems.length
              ? queueItems.map((item) => state.queue === "claims" ? claimQueueCard(item) : postQueueCard(item)).join("")
              : '<div class="queue-empty">There are no items in this review queue.</div>'}
          </section>`);
    } catch (error) {
      renderErrorPage("Admin dashboard unavailable", error.message || "The dashboard could not be loaded.");
    }
  }

  function claimQueueCard(claim) {
    const item = claim.item || {};
    const status = claim.status || "review";
    const statusText = status === "pickup" ? statusLabel("pickup") : statusLabel(status);
    const question = claim.question || item.verificationQuestion || "Verification question";
    const expected = claim.expectedAnswer ? escapeHTML(claim.expectedAnswer) : "Not available";
    const answer = claim.claimantAnswer ? escapeHTML(claim.claimantAnswer) : "Not provided";
    const actions = status === "review"
      ? `<button class="button" type="button" data-action="approve-claim" data-id="${escapeHTML(claim.id)}">Approve claim</button><button class="button-quiet" type="button" data-action="reject-claim" data-id="${escapeHTML(claim.id)}">Reject</button>`
      : status === "pickup"
        ? `<button class="button" type="button" data-action="confirm-return" data-id="${escapeHTML(claim.id)}">Confirm return</button>`
        : "";
    return `<article class="queue-card">
      <div class="queue-ident">
        <div class="queue-kicker">${escapeHTML(claim.id)} · Item #${escapeHTML(claim.itemId || item.id || "")}${statusBadge(status, statusText)}</div>
        <h3>${escapeHTML(item.title || claim.itemTitle || "Campus item")}</h3>
        <p>Claimed by ${escapeHTML(claim.studentName || "Student")}${claim.studentId ? ` (ID ${escapeHTML(claim.studentId)})` : ""}</p>
      </div>
      ${status === "review" || status === "pickup" ? `<div class="answer-comparison"><div><strong>Question:</strong> ${escapeHTML(question)}</div><div><strong>Expected:</strong> ${expected}</div><div class="claimant-answer"><strong>Claimant answered:</strong> ${answer}</div></div>` : '<div></div>'}
      <div class="queue-actions">${actions}</div>
    </article>`;
  }

  function postQueueCard(post) {
    const status = post.status || "pending";
    // Demo posts carry the full report in `draft`; API posts may send the fields directly.
    const details = { ...(post.item || {}), ...(post.draft || {}), ...post };
    const photo = safePhotoUrl(details.photo);
    const location = [details.location || "Campus", details.locationDetail].filter(Boolean).join(", ");
    const question = details.verificationQuestion || details.question;
    const actions = status === "pending"
      ? `<button class="button" type="button" data-action="approve-post" data-id="${escapeHTML(post.id)}">Approve post</button><button class="button-quiet" type="button" data-action="delete-post" data-id="${escapeHTML(post.id)}">Delete</button>`
      : "";
    return `<article class="queue-card post-card">
      <div class="queue-ident post-ident">
        <div class="post-thumb">${photo
          ? `<img src="${escapeHTML(photo)}" alt="Photo of ${escapeHTML(details.title || "the item")}">`
          : `${icon("camera")}<span>No photo</span>`}</div>
        <div>
          <div class="queue-kicker">${escapeHTML(post.id)}${statusBadge(status, statusLabel(status))}</div>
          <h3>${escapeHTML(details.title || "New item post")}</h3>
          <p>${escapeHTML(location)}${details.date ? ` · found ${dateLabel(details.date)}` : ""} · posted by ${escapeHTML(post.submittedBy || "Student")}</p>
        </div>
      </div>
      <div class="answer-comparison">
        <div><strong>Description:</strong> ${escapeHTML(details.description || "None given")}</div>
        <div><strong>Question:</strong> ${escapeHTML(question || "None given")}</div>
        <div><strong>Expected answer:</strong> ${escapeHTML(details.expectedAnswer || "None given")}</div>
      </div>
      <div class="queue-actions">${actions}</div>
    </article>`;
  }

  // Two-step confirm for destructive buttons: the first click arms the button, the second acts.
  // Returns true when this click only armed it.
  function armForConfirm(button, idleLabel, armedLabel) {
    if (button.dataset.armed === "true") return false;
    button.dataset.armed = "true";
    button.textContent = armedLabel;
    window.setTimeout(() => {
      if (button.isConnected && button.dataset.armed === "true") {
        button.dataset.armed = "false";
        button.textContent = idleLabel;
      }
    }, 4000);
    return true;
  }

  async function handleAppClick(event) {
    const target = event.target.closest("[data-action]");
    if (!target || !app.contains(target)) return;
    const action = target.dataset.action;

    if (action === "open-claim") {
      window.location.hash = `#claim/${encodeURIComponent(target.dataset.id)}`;
      return;
    }
    if (action === "toggle-settings") {
      toggleSettingsMenu(target);
      return;
    }
    if (action === "toggle-theme") {
      setTheme(currentTheme() === "dark" ? "light" : "dark");
      return;
    }
    if (action === "login-to-claim") {
      state.returnTo = window.location.hash;
      return;
    }
    if (action === "remove-photo") {
      const input = document.getElementById("report-photo");
      if (input) {
        input.value = "";
        updatePhotoPreview(input);
      }
      return;
    }
    if (action === "logout") {
      target.disabled = true;
      try {
        await api.logout();
      } catch (error) {
        target.disabled = false;
        showToast(error.message || "You could not be logged out. Please try again.", true);
        return;
      }
      saveSession(null);
      showToast("You’re logged out.");
      if (getRoute().name === "browse") renderRoute();
      else window.location.hash = "#browse";
      return;
    }
    if (action === "status-filter") {
      state.statusFilter = target.dataset.status;
      document.querySelectorAll("[data-action='status-filter']").forEach((tab) => {
        tab.setAttribute("aria-pressed", String(tab.dataset.status === state.statusFilter));
      });
      updateBoard();
      return;
    }
    if (action === "reset-filters") {
      state.search = "";
      state.category = "all";
      state.location = "all";
      state.statusFilter = "all";
      document.getElementById("item-search").value = "";
      document.getElementById("category-filter").value = "all";
      document.getElementById("location-filter").value = "all";
      document.querySelectorAll("[data-action='status-filter']").forEach((tab) => tab.setAttribute("aria-pressed", String(tab.dataset.status === "all")));
      updateBoard();
      return;
    }
    if (action === "queue-tab") {
      state.queue = target.dataset.queue;
      await renderAdmin();
      return;
    }

    const id = target.dataset.id;
    if (action === "remove-item") {
      if (armForConfirm(target, "Remove", "Click again to remove")) return;
      target.disabled = true;
      try {
        await api.removeItem(id);
        state.items = await api.getItems();
      } catch (error) {
        target.disabled = false;
        showToast(error.message || "The item could not be removed. Please try again.", true);
        return;
      }
      showToast("Report removed from the public board.");
      renderAdminBoard();
      return;
    }

    const actions = {
      "approve-claim": () => api.reviewClaim(id, "approved"),
      "reject-claim": () => api.reviewClaim(id, "rejected"),
      "confirm-return": () => api.confirmReturn(id),
      "approve-post": () => api.reviewPost(id, "approved"),
      "delete-post": () => api.reviewPost(id, "deleted")
    };
    if (!actions[action]) return;
    if (action === "delete-post" && armForConfirm(target, "Delete", "Click again to delete")) return;

    target.disabled = true;
    try {
      await actions[action]();
    } catch (error) {
      target.disabled = false;
      showToast(error.message || "The action could not be completed. Please try again.", true);
      return;
    }

    showToast(actionMessage(action));
    if (action === "confirm-return" || action === "approve-post") {
      try {
        state.items = await api.getItems();
      } catch (error) {
        showToast(`Action completed, but the public board could not be refreshed: ${error.message}`, true);
      }
    }
    await renderAdmin();
  }

  function actionMessage(action) {
    const messages = {
      "approve-claim": "Claim approved. The owner can collect the item.",
      "reject-claim": "Claim rejected.",
      "confirm-return": "Return confirmed. The item is now marked as claimed.",
      "approve-post": "Post approved and ready for the public board.",
      "delete-post": "Post removed from the review queue."
    };
    return messages[action] || "Update complete.";
  }

  function handleInput(event) {
    if (event.target.name === "role" && event.target.closest("#auth-form")) {
      updateAuthRole(event.target.value);
      return;
    }
    if (event.target.name === "kind" && event.target.closest("#report-form")) {
      updateReportKind(event.target.value);
      return;
    }
    if (event.target.id === "report-photo") {
      if (event.type === "change") updatePhotoPreview(event.target);
      return;
    }
    if (event.target.id === "item-search") {
      state.search = event.target.value;
      updateBoard();
    }
    if (event.target.id === "category-filter") {
      state.category = event.target.value;
      updateBoard();
    }
    if (event.target.id === "location-filter") {
      state.location = event.target.value;
      updateBoard();
    }
  }

  function getRoute() {
    const parts = decodeURIComponent(window.location.hash.slice(1)).split("/").filter(Boolean);
    if (parts[0] === "admin") return { name: "admin", view: parts[1] || "" };
    if (parts[0] === "claim" && parts[1]) return { name: "claim", id: parts[1] };
    if (!parts.length || parts[0] === "browse" || parts[0] === "home" || parts[0] === "how-it-works" || parts[0] === "board") {
      return { name: "browse", scrollTo: parts[0] === "how-it-works" ? "how-it-works" : parts[0] === "board" ? "board" : "" };
    }
    return { name: parts[0], args: parts.slice(1) };
  }

  async function renderRoute() {
    state.redirectingToLogin = false;
    const route = getRoute();
    releasePhotoPreview();
    if (route.name === "browse") {
      renderHome();
      if (route.scrollTo) requestAnimationFrame(() => document.getElementById(route.scrollTo)?.scrollIntoView());
      else window.scrollTo(0, 0);
      return;
    }
    window.scrollTo(0, 0);
    if (route.name === "login" || route.name === "signup") {
      renderAuth(route.name);
      return;
    }
    if (route.name === "activity") {
      await renderActivity();
      return;
    }
    if (route.name === "report") {
      renderReport(route.args?.[0]);
      return;
    }
    if (route.name === "claim") {
      await renderClaim(route.id);
      return;
    }
    if (route.name === "admin") {
      await renderAdmin(route.view);
      return;
    }
    const extension = extraScreens.get(route.name);
    if (extension) {
      try {
        await extension(route.args || [], app);
      } catch (error) {
        renderErrorPage("Screen unavailable", error.message || "This screen could not be loaded.");
      }
      return;
    }
    renderPlaceholder(route.name);
  }

  function renderPlaceholder(name) {
    app.innerHTML = `${publicHeader("")}<main id="main-content" class="screen-placeholder"><div><p class="eyebrow">Page not found</p><h1>We couldn’t find that page.</h1><p>The link may be broken or the page may have moved. Head back to the board to keep looking for your item.</p><a class="button" href="#browse">Back to the board</a></div></main>`;
  }

  function renderNotFound(title, message) {
    app.innerHTML = `${publicHeader()}<main id="main-content" class="screen-placeholder"><div><h1>${escapeHTML(title)}</h1><p>${escapeHTML(message)}</p><a class="button" href="#browse">Back to browse</a></div></main>`;
  }

  function renderErrorPage(title, message) {
    if (state.redirectingToLogin) return;
    app.innerHTML = `${publicHeader()}<main id="main-content" class="error-page"><div><h1>${escapeHTML(title)}</h1><p>${escapeHTML(message)}</p><button class="button" type="button" data-action="retry">Try again</button></div></main>`;
  }

  function showToast(message, isError = false) {
    if (isError && state.redirectingToLogin) return;
    const toast = document.createElement("div");
    toast.className = `toast${isError ? " is-error" : ""}`;
    toast.setAttribute("role", isError ? "alert" : "status");
    toast.textContent = message;
    toastRegion.replaceChildren(toast);
    window.setTimeout(() => {
      if (toast.parentNode === toastRegion) toastRegion.replaceChildren();
    }, 4200);
  }

  function request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (typeof options.body === "string" && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    return fetch(`${apiBase}${path}`, {
      ...options,
      headers,
      credentials: "include"
    }).then(async (response) => {
      const text = await response.text();
      let payload = null;
      if (text) {
        try {
          payload = JSON.parse(text);
        } catch {
          payload = { message: text };
        }
      }
      // A 401 outside the auth endpoints means the session expired: send the person back to log in.
      // (On /auth/login a 401 just means a wrong password, so it is shown as a normal error.)
      if (response.status === 401 && !path.startsWith("/auth/")) {
        handleSessionExpired();
        const error = new Error("Your session has expired. Please log in again.");
        error.sessionExpired = true;
        throw error;
      }
      if (!response.ok) {
        throw new Error(payload?.message || `Request failed (${response.status}).`);
      }
      return payload;
    });
  }

  function handleSessionExpired() {
    const wasSignedIn = Boolean(state.user);
    saveSession(null);
    // Already on the login screen: nothing to redirect (and no hashchange would clear the flag below).
    if (getRoute().name === "login") return;
    state.returnTo = window.location.hash;
    if (wasSignedIn) showToast("Your session has expired. Please log in again.", true);
    // Suppress the follow-up error from whichever screen made the request until the login screen renders.
    state.redirectingToLogin = true;
    window.location.hash = "#login";
  }

  const api = {
    async getItems() {
      const items = apiBase ? await request("/items") : clone(state.demo.items);
      if (!Array.isArray(items)) throw new Error("The item service returned an invalid list.");
      return items;
    },
    async getItem(id) {
      if (apiBase) return request(`/items/${encodeURIComponent(id)}`);
      return clone(state.demo.items.find((item) => item.id === id) || null);
    },
    async submitClaim(data) {
      if (apiBase) {
        return request("/claims", { method: "POST", body: JSON.stringify(data) });
      }
      const item = state.demo.items.find((candidate) => candidate.id === data.itemId);
      if (!item || item.status !== "found") throw new Error("This item is no longer available to claim.");
      // The answer the finder gave when posting the item, so the admin can compare.
      const post = state.demo.posts.find((candidate) => candidate.itemId === item.id && candidate.expectedAnswer);
      const claim = {
        id: nextDemoClaimId(),
        itemId: item.id,
        expectedAnswer: post?.expectedAnswer || "",
        studentName: state.user?.name || "Student",
        studentId: state.user?.studentId || "",
        claimantEmail: state.user?.email || "",
        status: "review",
        question: item.verificationQuestion || "Owner verification",
        claimantAnswer: data.answer,
        phone: data.phone,
        submittedAt: localDateString()
      };
      state.demo.claims.push(claim);
      return { id: claim.id, status: claim.status, submittedAt: claim.submittedAt };
    },
    async getAdminDashboard() {
      let dashboard;
      if (apiBase) {
        dashboard = await request("/admin/dashboard");
      } else {
        if (!state.adminDemo) {
          const response = await fetch("data/admin-demo.json");
          if (!response.ok) throw new Error(`Could not load admin demo data (${response.status}).`);
          state.adminDemo = await response.json();
          state.demo.claims = [...clone(state.adminDemo.claims), ...state.demo.claims];
          state.demo.posts = [...clone(state.adminDemo.posts), ...state.demo.posts];
          state.demo.returnedCount = state.adminDemo.returnedCount;
        }
        const claims = state.demo.claims.map((claim) => ({
          ...clone(claim),
          item: clone(state.demo.items.find((item) => item.id === claim.itemId) || {})
        }));
        const posts = state.demo.posts.map((post) => ({
          ...clone(post),
          item: clone(state.demo.items.find((item) => item.id === post.itemId) || {})
        }));
        dashboard = {
          summary: {
            claimsToReview: claims.filter((claim) => claim.status === "review" || claim.status === "pickup").length,
            postsAwaitingApproval: posts.filter((post) => post.status === "pending").length,
            awaitingPickup: claims.filter((claim) => claim.status === "pickup").length,
            returnedCount: state.demo.returnedCount
          },
          claims,
          posts
        };
      }
      const summaryFields = ["claimsToReview", "postsAwaitingApproval", "awaitingPickup", "returnedCount"];
      if (!dashboard?.summary || !Array.isArray(dashboard.claims) || !Array.isArray(dashboard.posts) ||
          summaryFields.some((field) => !Number.isInteger(dashboard.summary[field]) || dashboard.summary[field] < 0)) {
        throw new Error("The admin dashboard returned incomplete data.");
      }
      return dashboard;
    },
    async reviewClaim(id, status) {
      if (apiBase) {
        return request(`/admin/claims/${encodeURIComponent(id)}`, {
          method: "PATCH",
          body: JSON.stringify({ status })
        });
      }
      const claim = state.demo.claims.find((candidate) => candidate.id === id);
      if (!claim || claim.status !== "review") throw new Error("This claim is no longer awaiting review.");
      claim.status = status === "approved" ? "pickup" : "rejected";
      return clone(claim);
    },
    async confirmReturn(id) {
      if (apiBase) {
        return request(`/admin/claims/${encodeURIComponent(id)}/confirm-return`, { method: "POST" });
      }
      const claim = state.demo.claims.find((candidate) => candidate.id === id);
      if (!claim || claim.status !== "pickup") throw new Error("This claim is not awaiting pickup.");
      claim.status = "returned";
      const item = state.demo.items.find((candidate) => candidate.id === claim.itemId);
      if (item) item.status = "claimed";
      state.demo.returnedCount += 1;
      return clone(claim);
    },
    async removeItem(id) {
      if (apiBase) {
        return request(`/admin/items/${encodeURIComponent(id)}`, { method: "DELETE" });
      }
      const index = state.demo.items.findIndex((item) => item.id === id);
      if (index === -1) throw new Error("This item is no longer on the board.");
      state.demo.items.splice(index, 1);
      const post = state.demo.posts.find((candidate) => candidate.itemId === id);
      if (post) post.status = "removed";
      return { id, status: "removed" };
    },
    async reviewPost(id, status) {
      if (apiBase) {
        return request(`/admin/posts/${encodeURIComponent(id)}`, {
          method: "PATCH",
          body: JSON.stringify({ status })
        });
      }
      const post = state.demo.posts.find((candidate) => candidate.id === id);
      if (!post || post.status !== "pending") throw new Error("This post is no longer awaiting review.");
      post.status = status;
      if (status === "approved" && post.draft && !state.demo.items.some((item) => item.id === post.draft.id)) {
        state.demo.items.unshift(clone(post.draft));
      }
      return clone(post);
    },
    async login({ role, email, password }) {
      if (apiBase) {
        return request("/auth/login", { method: "POST", body: JSON.stringify({ role, email, password }) });
      }
      return demoUser({ role, email });
    },
    async signup({ name, studentId, email, password }) {
      // Always a student account; the backend must also reject any attempt to self-register as admin.
      if (apiBase) {
        return request("/auth/signup", { method: "POST", body: JSON.stringify({ role: "student", name, studentId, email, password }) });
      }
      return demoUser({ role: "student", name, studentId, email });
    },
    async logout() {
      if (apiBase) await request("/auth/logout", { method: "POST" });
    },
    async getActivity() {
      let activity;
      if (apiBase) {
        activity = await request("/me/activity");
      } else {
        const fixture = await loadActivityDemo();
        const email = state.user?.email || "";
        const reportStatus = { pending: "pending", approved: "live", deleted: "rejected", removed: "removed" };
        const reports = state.demo.posts
          .filter((post) => email && post.reporterEmail === email)
          .map((post) => {
            const item = state.demo.items.find((candidate) => candidate.id === post.itemId);
            return {
              id: post.itemId,
              kind: post.kind,
              title: post.title,
              location: post.locationLabel,
              status: item?.status === "claimed" ? "claimed" : reportStatus[post.status] || "pending",
              date: post.submittedAt
            };
          })
          .reverse();
        const claims = state.demo.claims
          .filter((claim) => email && claim.claimantEmail === email)
          .map((claim) => ({
            id: claim.id,
            itemId: claim.itemId,
            title: state.demo.items.find((item) => item.id === claim.itemId)?.title || "Campus item",
            status: claim.status,
            date: claim.submittedAt
          }))
          .reverse();
        activity = { reports: [...reports, ...clone(fixture.reports)], claims: [...claims, ...clone(fixture.claims)] };
      }
      if (!Array.isArray(activity?.reports) || !Array.isArray(activity?.claims)) {
        throw new Error("The activity service returned incomplete data.");
      }
      return activity;
    },
    async submitReport(report) {
      if (apiBase) {
        const body = new FormData();
        Object.entries(report).forEach(([key, value]) => {
          if (value !== null && value !== "") body.append(key, value);
        });
        return request("/reports", { method: "POST", body });
      }
      await loadActivityDemo();
      const itemId = nextDemoItemId();
      const draft = {
        id: itemId,
        title: report.title,
        status: report.kind,
        category: report.category,
        location: report.building,
        date: report.date,
        description: report.description || "No description provided.",
        icon: categoryIcons[report.category] || "list"
      };
      if (report.photo) draft.photo = await readFileAsDataUrl(report.photo);
      if (report.locationDetail) draft.locationDetail = report.locationDetail;
      if (report.kind === "found") draft.verificationQuestion = report.question;
      state.demo.posts.push({
        id: `P-${itemId}`,
        itemId,
        kind: report.kind,
        title: report.title,
        location: report.building,
        locationLabel: report.locationDetail ? `${report.building}, ${report.locationDetail}` : report.building,
        submittedBy: state.user?.name || "Student",
        reporterEmail: state.user?.email || "",
        status: "pending",
        submittedAt: localDateString(),
        expectedAnswer: report.answer,
        draft
      });
      if (state.user?.role === "admin" || report.kind === "lost") {
        // Admin additions and lost reports go live immediately; only found items
        // from students wait for approval (custody, verification, privacy checks).
        state.demo.posts[state.demo.posts.length - 1].status = "approved";
        state.demo.items.unshift(clone(draft));
        return { id: itemId, status: "approved" };
      }
      return { id: itemId, status: "pending" };
    }
  };

  function nameFromEmail(email) {
    const local = String(email || "").split("@")[0];
    return local.split(/[._-]+/).filter(Boolean).map(capitalize).join(" ") || "Student";
  }

  function demoUser({ role, name, studentId, email }) {
    const isAdmin = role === "admin";
    return {
      role: isAdmin ? "admin" : "student",
      name: name || (isAdmin ? "Security Office" : nameFromEmail(email)),
      email: String(email || "").toLowerCase(),
      studentId: isAdmin ? "" : studentId || "2026-0200"
    };
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("The photo could not be read. Please try another one."));
      reader.readAsDataURL(file);
    });
  }

  async function loadActivityDemo() {
    if (!state.activityDemo) {
      const response = await fetch("data/activity-demo.json");
      if (!response.ok) throw new Error(`Could not load activity demo data (${response.status}).`);
      state.activityDemo = await response.json();
    }
    return state.activityDemo;
  }

  // Claims created in this session start at C-201 so they can never reuse an ID from the
  // demo fixtures (C-0xx / C-1xx), even if those fixtures load after the claim is made.
  function nextDemoClaimId() {
    const numbers = [
      ...state.demo.claims,
      ...(state.adminDemo?.claims || []),
      ...(state.activityDemo?.claims || [])
    ].map((claim) => Number(String(claim.id).replace(/^C-/, ""))).filter(Number.isFinite);
    return `C-${Math.max(200, ...numbers) + 1}`;
  }

  function nextDemoItemId() {
    const ids = [
      ...state.demo.items.map((item) => item.id),
      ...state.demo.posts.map((post) => post.itemId),
      ...(state.activityDemo?.reports || []).map((report) => report.id)
    ].map(Number).filter(Number.isFinite);
    return String(Math.max(0, ...ids) + 1).padStart(4, "0");
  }

  window.CampusFind = Object.freeze({
    api,
    navigate(path) {
      window.location.hash = path.startsWith("#") ? path : `#${path}`;
    },
    registerScreen(name, render) {
      if (!/^[a-z][a-z0-9-]*$/.test(name) || typeof render !== "function") {
        throw new TypeError("Register a screen with a lowercase route name and a render function.");
      }
      extraScreens.set(name, render);
      if (getRoute().name === name) renderRoute();
    }
  });

  app.addEventListener("click", (event) => {
    if (event.target.closest("[data-action='retry']")) {
      renderRoute();
      return;
    }
    handleAppClick(event);
  });
  document.addEventListener("click", (event) => {
    closeSettingsMenus(event.target.closest(".settings"));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const open = document.querySelector(".settings-menu:not([hidden])");
    if (!open) return;
    closeSettingsMenus();
    open.closest(".settings").querySelector("[data-action='toggle-settings']").focus();
  });
  app.addEventListener("input", handleInput);
  app.addEventListener("change", handleInput);
  window.addEventListener("hashchange", renderRoute);

  async function start() {
    try {
      if (!apiBase) {
        const response = await fetch("data/db.json");
        if (!response.ok) throw new Error(`Could not load demo data (${response.status}).`);
        state.demo = await response.json();
        state.demo.claims = [];
        state.demo.posts = [];
      }
      state.items = await api.getItems();
      await renderRoute();
    } catch (error) {
      renderErrorPage("CampusFind could not start", error.message || "Please check your connection and try again.");
    }
  }

  start();
})();