(() => {
  "use strict";

  const app = document.getElementById("app");
  const toastRegion = document.getElementById("toast-region");
  const apiBase = String(window.CAMPUSFIND_API_BASE_URL || "").replace(/\/+$/, "");
  const extraScreens = new Map();
  const state = {
    demo: null,
    adminDemo: null,
    items: [],
    queue: "claims",
    statusFilter: "all",
    search: "",
    category: "all",
    location: "all",
    submittedClaims: new Map()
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
  };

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

  function publicHeader(active = "browse", signedIn = false) {
    return `<header class="site-header">
      ${brand()}
      <nav class="site-nav" aria-label="Main navigation">
        <a href="#browse" ${active === "browse" ? 'aria-current="page"' : ""}>Browse</a>
        <a href="#how-it-works">How it works</a>
        <a href="#report">Report item</a>
        ${signedIn ? '<a href="#activity">My activity</a>' : ""}
      </nav>
      <div class="header-actions">
        ${signedIn
          ? '<a class="user-chip" href="#activity"><span class="user-avatar">A</span><span>Ama</span></a>'
          : '<a class="button-link" href="#login">Log in</a><a class="button" href="#signup">Sign up</a>'}
      </div>
    </header>`;
  }

  function itemVisual(item, extraClass = "") {
    return `<div class="item-visual ${extraClass}">
      ${statusBadge(item.status)}
      ${icon(item.icon)}
      <span class="category-chip">${escapeHTML(item.category)}</span>
    </div>`;
  }

  function itemAction(item) {
    if (item.status === "found") {
      return `<button class="item-action" type="button" data-action="open-claim" data-id="${escapeHTML(item.id)}">This might be mine ${icon("check")}</button>`;
    }
    if (item.status === "lost") {
      return `<a class="item-action" href="#report">I found this item →</a>`;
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
          <article class="step"><span class="step-number">01</span><span class="step-icon">${icon("camera")}</span><div><h3>Report it</h3><p>Staff or students post the item with a clear photo, location, and a private verification question only the real owner can answer.</p></div></article>
          <article class="step"><span class="step-number">02</span><span class="step-icon">${icon("search")}</span><div><h3>Find a match</h3><p>Browse or filter the community board by category, campus building, and status without needing an account first.</p></div></article>
          <article class="step"><span class="step-number">03</span><span class="step-icon">${icon("check")}</span><div><h3>Verify &amp; collect</h3><p>Answer the verification question. Once staff approve your claim, pick up your item at the security office with your student ID.</p></div></article>
        </div>
      </div>
    </section>`;
  }

  function renderHome() {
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
              <a class="button" href="#report">I found something ${icon("check")}</a>
              <a class="button-quiet" href="#report">I lost something</a>
            </div>
            <div class="trust-points">
              <span class="trust-point">${icon("shield")}Claims verified by staff</span>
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
        <section class="board-section" id="board" aria-labelledby="board-title">
          <div class="section-topline">
            <div><p class="eyebrow">Community board</p><h2 class="section-heading" id="board-title">Recently reported</h2></div>
          </div>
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
          <div class="view-all-row"><a class="button-quiet" href="#board">View all reports ${icon("check")}</a></div>
        </section>
      </main>
      ${howItWorks()}
      <footer class="site-footer">
        ${brand()}
        <nav class="site-footer-nav" aria-label="Footer navigation"><a href="#browse">Browse</a><a href="#how-it-works">How it works</a><a href="#report">Report item</a><span>© ${currentYear}</span></nav>
      </footer>`;

    document.getElementById("category-filter").value = state.category;
    document.getElementById("location-filter").value = state.location;
    updateBoard();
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
    app.innerHTML = `${publicHeader("browse", true)}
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
          ${submittedClaim ? confirmationMarkup(submittedClaim) : canClaim ? claimForm(item) : unavailableClaim(item)}
        </div>
      </main>`;

    const form = document.getElementById("claim-form");
    if (form) form.addEventListener("submit", (event) => submitClaim(event, item));
  }

  function claimForm(item) {
    return `<aside class="claim-panel" aria-labelledby="claim-panel-title">
      <div class="claim-panel-heading">
        <span class="claim-panel-icon">${icon("shield")}</span>
        <div><h2 id="claim-panel-title">Is this yours?</h2><p>Answer one private question to claim it.</p></div>
      </div>
      <div class="question-box"><span>Verification question</span><strong>${escapeHTML(item.verificationQuestion || "Describe a detail only the owner would know.")}</strong></div>
      <form id="claim-form" novalidate>
        <label class="form-field"><span>Your answer</span><input class="field" name="answer" type="text" autocomplete="off" maxlength="160" placeholder="Type your answer" required></label>
        <label class="form-field"><span>Phone number for pickup updates</span><input class="field" name="phone" type="tel" inputmode="tel" autocomplete="tel" minlength="7" maxlength="30" placeholder="024 000 0000" required><small class="form-help">Only authorised campus staff can see your number.</small></label>
        <button class="button claim-submit" type="submit">Submit claim ${icon("check")}</button>
      </form>
      <p class="privacy-note">${icon("lock")}Your answer is only visible to authorised campus staff.</p>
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
      <div><span class="claim-panel-icon">${icon("check")}</span><h2 id="claim-confirmation-title">Claim sent for review</h2><p>Your answer is private. Staff will review it and contact you about pickup.</p></div>
      <div class="timeline" aria-label="Claim status">
        <div class="timeline-step is-current"><span class="timeline-dot"></span><strong>Claim submitted</strong><span>${dateLabel(claim.submittedAt || localDateString())}</span></div>
        <div class="timeline-step"><span class="timeline-dot"></span><strong>Staff review</strong><span>In progress</span></div>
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
      button.innerHTML = `Submit claim ${icon("check")}`;
    }
  }

  async function renderAdmin() {
    app.innerHTML = '<div class="loading-state">Loading staff dashboard…</div>';
    try {
      state.admin = await api.getAdminDashboard();
      const { summary, claims, posts } = state.admin;
      const activeClaims = claims.filter((claim) => claim.status === "review" || claim.status === "pickup");
      const pendingPosts = posts.filter((post) => post.status === "pending");
      const queueItems = state.queue === "claims" ? activeClaims : pendingPosts;
      app.innerHTML = `<div class="admin-shell">
        <aside class="admin-sidebar">
          ${brand()}
          <nav class="admin-side-nav" aria-label="Staff navigation">
            <a class="admin-side-link" href="#admin" aria-current="page">${icon("grid")}Dashboard</a>
            <a class="admin-side-link" href="#browse">${icon("globe")}Public board</a>
            <a class="admin-side-link" href="#report">${icon("plus")}Add a found item</a>
          </nav>
          <div class="admin-account">
            <div class="admin-profile"><span class="user-avatar">SO</span><div><strong>Security Office</strong><span>Staff admin</span></div></div>
            <a class="admin-logout" href="#login">${icon("logout")} Log out</a>
          </div>
        </aside>
        <main class="admin-main" id="main-content">
          <div class="admin-topline">
            <div><p class="eyebrow">Admin dashboard</p><h1 class="admin-heading">Review &amp; confirm returns</h1></div>
            <a class="button" href="#report">${icon("plus")}New post</a>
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
          </section>
        </main>
      </div>`;
    } catch (error) {
      renderErrorPage("Staff dashboard unavailable", error.message || "The dashboard could not be loaded.");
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
    const item = post.item || {};
    const actions = status === "pending"
      ? `<button class="button" type="button" data-action="approve-post" data-id="${escapeHTML(post.id)}">Approve post</button><button class="button-quiet" type="button" data-action="delete-post" data-id="${escapeHTML(post.id)}">Delete</button>`
      : "";
    return `<article class="queue-card">
      <div class="queue-ident">
        <div class="queue-kicker">${escapeHTML(post.id)}${statusBadge(status, statusLabel(status))}</div>
        <h3>${escapeHTML(post.title || item.title || "New item post")}</h3>
        <p>${escapeHTML(post.location || item.location || "Campus")} · posted by ${escapeHTML(post.submittedBy || "Student")}</p>
      </div>
      <div></div>
      <div class="queue-actions">${actions}</div>
    </article>`;
  }

  async function handleAppClick(event) {
    const target = event.target.closest("[data-action]");
    if (!target || !app.contains(target)) return;
    const action = target.dataset.action;

    if (action === "open-claim") {
      window.location.hash = `#claim/${encodeURIComponent(target.dataset.id)}`;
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
    const actions = {
      "approve-claim": () => api.reviewClaim(id, "approved"),
      "reject-claim": () => api.reviewClaim(id, "rejected"),
      "confirm-return": () => api.confirmReturn(id),
      "approve-post": () => api.reviewPost(id, "approved"),
      "delete-post": () => api.reviewPost(id, "deleted")
    };
    if (!actions[action]) return;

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
    if (parts[0] === "admin") return { name: "admin" };
    if (parts[0] === "claim" && parts[1]) return { name: "claim", id: parts[1] };
    if (!parts.length || parts[0] === "browse" || parts[0] === "home" || parts[0] === "how-it-works" || parts[0] === "board") {
      return { name: "browse", scrollTo: parts[0] === "how-it-works" ? "how-it-works" : parts[0] === "board" ? "board" : "" };
    }
    return { name: parts[0], args: parts.slice(1) };
  }

  async function renderRoute() {
    const route = getRoute();
    if (route.name === "browse") {
      renderHome();
      if (route.scrollTo) requestAnimationFrame(() => document.getElementById(route.scrollTo)?.scrollIntoView());
      return;
    }
    if (route.name === "claim") {
      await renderClaim(route.id);
      return;
    }
    if (route.name === "admin") {
      await renderAdmin();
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
    const label = name.split("-").map(capitalize).join(" ");
    app.innerHTML = `${publicHeader()}<main id="main-content" class="screen-placeholder"><div><p class="eyebrow">CampusFind</p><h1>${escapeHTML(label)} screen</h1><p>This screen is not part of this frontend slice. A teammate can register it with <code>window.CampusFind.registerScreen()</code>.</p><a class="button" href="#browse">Back to browse</a></div></main>`;
  }

  function renderNotFound(title, message) {
    app.innerHTML = `${publicHeader()}<main id="main-content" class="screen-placeholder"><div><h1>${escapeHTML(title)}</h1><p>${escapeHTML(message)}</p><a class="button" href="#browse">Back to browse</a></div></main>`;
  }

  function renderErrorPage(title, message) {
    app.innerHTML = `${publicHeader()}<main id="main-content" class="error-page"><div><h1>${escapeHTML(title)}</h1><p>${escapeHTML(message)}</p><button class="button" type="button" data-action="retry">Try again</button></div></main>`;
  }

  function showToast(message, isError = false) {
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
    if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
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
      if (!response.ok) {
        throw new Error(payload?.message || `Request failed (${response.status}).`);
      }
      return payload;
    });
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
      const claim = {
        id: `C-${String(100 + state.demo.claims.length + 1)}`,
        itemId: item.id,
        studentName: "Ama Mensah",
        studentId: "2026-0200",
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
          if (!response.ok) throw new Error(`Could not load staff demo data (${response.status}).`);
          state.adminDemo = await response.json();
          state.demo.claims = [...clone(state.adminDemo.claims), ...state.demo.claims];
          state.demo.posts = clone(state.adminDemo.posts);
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
        throw new Error("The staff dashboard returned incomplete data.");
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
      return clone(post);
    }
  };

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