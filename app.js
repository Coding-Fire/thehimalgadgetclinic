(() => {
  const STORAGE_KEY = "himal_custom_phones_v1";

  const state = {
    query: "",
    customEntries: loadCustomEntries()
  };

  // DOM Elements
  const searchForm = document.getElementById("searchForm");
  const searchInput = document.getElementById("searchInput");
  const clearSearchBtn = document.getElementById("clearSearchBtn");
  const statsSummaryEl = document.getElementById("statsSummary");
  const directAnswerEl = document.getElementById("directAnswerEl");
  const resultsGridEl = document.getElementById("resultsGrid");
  const emptyStateEl = document.getElementById("emptyState");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");

  // Modal Elements
  const addModal = document.getElementById("addModal");
  const openAddModalBtn = document.getElementById("openAddModalBtn");
  const emptyAddBtn = document.getElementById("emptyAddBtn");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const cancelModalBtn = document.getElementById("cancelModalBtn");
  const addPhoneForm = document.getElementById("addPhoneForm");
  const customGroupSelect = document.getElementById("customGroupSelect");
  const customBrandInput = document.getElementById("customBrandInput");
  const customFitSelect = document.getElementById("customFitSelect");
  const customModelInput = document.getElementById("customModelInput");
  const customNoteInput = document.getElementById("customNoteInput");

  // Glass Preview Modal Elements
  const glassModal = document.getElementById("glassModal");
  const glassModalTitle = document.getElementById("glassModalTitle");
  const glassModalBody = document.getElementById("glassModalBody");
  const closeGlassModalBtn = document.getElementById("closeGlassModalBtn");

  function loadCustomEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCustomEntries(entries) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getMergedGroups() {
    return COMPATIBILITY_GROUPS.map((group) => {
      const extras = state.customEntries
        .filter((entry) => entry.groupId === group.id)
        .map((entry) => ({
          brand: entry.brand,
          model: entry.model,
          fit: entry.fit,
          note: entry.note ? `${entry.note} (Custom)` : "Custom shop entry"
        }));
      return {
        ...group,
        models: [...group.models, ...extras]
      };
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function populateGroupSelect() {
    customGroupSelect.innerHTML = COMPATIBILITY_GROUPS.map(
      (g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.code)} — ${escapeHtml(g.title)}</option>`
    ).join("");
  }

  function matchesTypeFilter(group, typeFilter) {
    if (typeFilter === "ALL") return true;
    const combined = `${group.edgeType} ${group.cutout}`.toLowerCase();
    if (typeFilter === "Flat") return combined.includes("flat");
    if (typeFilter === "Curved") return combined.includes("curved");
    if (typeFilter === "Waterdrop") return combined.includes("waterdrop") || combined.includes("v-notch") || combined.includes("u-notch");
    if (typeFilter === "Punch-Hole") return combined.includes("punch");
    if (typeFilter === "Notch") return combined.includes("wide notch") || combined.includes("dynamic island");
    return true;
  }

  const BRAND_TYPO_MAP = {
    redmie: "redmi",
    redmee: "redmi",
    remide: "redmi",
    remdi: "redmi",
    xiomi: "xiaomi",
    xaomi: "xiaomi",
    samung: "samsung",
    samsang: "samsung",
    samsng: "samsung",
    iphon: "iphone",
    ipone: "iphone",
    ifone: "iphone",
    relme: "realme",
    realmi: "realme",
    poko: "poco",
    honour: "honor",
    huwei: "huawei",
    huwaei: "huawei",
    onepluse: "oneplus",
    techno: "tecno",
    infinx: "infinix",
    nothng: "nothing"
  };

  function normalizeTerm(term) {
    const clean = term.toLowerCase().trim();
    return BRAND_TYPO_MAP[clean] || clean;
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 2) return 99;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] =
          a[i - 1] === b[j - 1]
            ? dp[i - 1][j - 1]
            : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[a.length][b.length];
  }

  function termMatchesText(rawTerm, haystack) {
    const term = normalizeTerm(rawTerm);
    if (!term) return true;
    if (haystack.includes(term)) return true;
    const compactHaystack = haystack.replace(/[\s\-_/]+/g, "");
    const compactTerm = term.replace(/[\s\-_/]+/g, "");
    if (compactHaystack.includes(compactTerm)) return true;

    // Allow 1-character typo for 4-char words, 2-character typo for 5+ char words
    if (term.length >= 4) {
      const maxDist = term.length >= 5 ? 2 : 1;
      const words = haystack.split(/[\s\-_/(),.]+/);
      return words.some((w) => w.length >= 4 && levenshtein(term, w) <= maxDist);
    }
    return false;
  }

  function modelMatchesQuery(modelObj, queryTerms) {
    if (!queryTerms.length) return false;
    const haystack = `${modelObj.brand} ${modelObj.model} ${modelObj.note || ""}`.toLowerCase();
    return queryTerms.every((term) => termMatchesText(term, haystack));
  }

  function groupMatchesQuery(group, queryTerms) {
    if (!queryTerms.length) return true;
    const groupText = `${group.code} ${group.boxLabel || ""} ${group.title} ${group.glassType || ""} ${group.screenSize} ${group.edgeType} ${group.cutout} ${group.notes}`.toLowerCase();
    if (queryTerms.every((term) => termMatchesText(term, groupText))) return true;
    return group.models.some((m) => modelMatchesQuery(m, queryTerms));
  }

  function scoreGroupMatch(group, queryTerms) {
    if (!queryTerms.length) return 0;
    const normalizedQuery = queryTerms.map(normalizeTerm).join(" ");
    let bestScore = 0;

    group.models.forEach((m) => {
      const mText = `${m.brand} ${m.model}`.toLowerCase();
      const modelOnly = m.model.toLowerCase();
      if (modelOnly === normalizedQuery || mText === normalizedQuery) {
        bestScore = Math.max(bestScore, 100);
      } else if (modelMatchesQuery(m, queryTerms)) {
        // Shorter exact-phrase match scores higher (e.g. "Redmi Note 10" > "Redmi Note 10 Pro")
        const lenBonus = Math.max(0, 40 - m.model.length);
        bestScore = Math.max(bestScore, 50 + lenBonus);
      }
    });

    if (bestScore === 0 && (group.boxLabel || "").toLowerCase().includes(normalizedQuery)) {
      bestScore = 30;
    }
    return bestScore;
  }

  function getFitBadgeClass(fit) {
    if (fit === "Exact Fit") return "fit-exact";
    if (fit === "Near Fit") return "fit-near";
    return "fit-no";
  }

  function renderDirectAnswerBanner(topGroup, queryTerms) {
    if (!topGroup || !queryTerms.length) {
      directAnswerEl.classList.add("hidden");
      directAnswerEl.innerHTML = "";
      return;
    }

    const matchedModels = topGroup.models.filter((m) => modelMatchesQuery(m, queryTerms));
    const primaryLabel = matchedModels.length
      ? `${matchedModels[0].brand} ${matchedModels[0].model}`
      : topGroup.title;

    const chipsHtml = topGroup.models
      .map((m) => {
        const isSearched = modelMatchesQuery(m, queryTerms);
        const fitCls = getFitBadgeClass(m.fit);
        return `
          <span class="compat-chip ${isSearched ? "is-searched" : ""}">
            <span>${escapeHtml(m.brand)} ${escapeHtml(m.model)}</span>
            <span class="compat-chip-fit ${fitCls}">${escapeHtml(m.fit)}</span>
          </span>
        `;
      })
      .join("");

    directAnswerEl.innerHTML = `
      <div class="direct-answer-head">
        <div>
          <h3 class="direct-answer-title">✓ ${escapeHtml(primaryLabel)} sanga milne tempered glass (${escapeHtml(topGroup.code)})</h3>
          <p class="direct-answer-sub">Yo sabai phone haru ma eautai tempered glass lagchha (${escapeHtml(topGroup.glassType || topGroup.edgeType)}):</p>
        </div>
        <span class="code-badge">${topGroup.models.length} Compatible Phones</span>
      </div>
      <div class="direct-answer-body">
        <button type="button" class="glass-thumb-btn" data-group-id="${escapeHtml(topGroup.id)}" title="Click to zoom tempered glass image">
          ${renderTemperedGlassSvg(topGroup, false)}
          <span class="glass-zoom-hint">Zoom Glass</span>
        </button>
        <div class="direct-answer-chips">
          ${chipsHtml}
        </div>
      </div>
    `;
    directAnswerEl.classList.remove("hidden");
  }

  function renderResults() {
    const groups = getMergedGroups();
    const trimmedQuery = state.query.trim().toLowerCase();
    const queryTerms = trimmedQuery ? trimmedQuery.split(/\s+/) : [];

    clearSearchBtn.classList.toggle("hidden", trimmedQuery.length === 0);

    let filtered = groups.filter((group) => groupMatchesQuery(group, queryTerms));

    if (queryTerms.length > 0) {
      filtered = filtered
        .map((g) => ({ group: g, score: scoreGroupMatch(g, queryTerms) }))
        .sort((a, b) => b.score - a.score)
        .map((item) => item.group);
    }

    const totalModels = filtered.reduce((sum, g) => sum + g.models.length, 0);
    statsSummaryEl.textContent = `Showing ${filtered.length} group${filtered.length === 1 ? "" : "s"} • ${totalModels} phone model${totalModels === 1 ? "" : "s"}`;

    if (filtered.length === 0) {
      renderDirectAnswerBanner(null, queryTerms);
      resultsGridEl.innerHTML = "";
      emptyStateEl.classList.remove("hidden");
      return;
    }

    renderDirectAnswerBanner(filtered[0], queryTerms);
    emptyStateEl.classList.add("hidden");

    resultsGridEl.innerHTML = filtered
      .map((group) => {
        const isCurved = group.edgeType.toLowerCase().includes("curved");
        const edgeClass = isCurved ? "edge-curved" : "edge-flat";

        const modelsHtml = group.models
          .map((m) => {
            const isMatched =
              queryTerms.length > 0 && modelMatchesQuery(m, queryTerms);

            return `
              <li class="model-item ${isMatched ? "matched" : ""}">
                <div class="model-main">
                  <div>
                    <span class="model-brand-tag">${escapeHtml(m.brand)}</span>
                    <span class="model-name">${escapeHtml(m.model)}</span>
                  </div>
                  ${m.note ? `<div class="model-note">${escapeHtml(m.note)}</div>` : ""}
                </div>
                <span class="fit-badge ${getFitBadgeClass(m.fit)}">${escapeHtml(m.fit)}</span>
              </li>
            `;
          })
          .join("");

        return `
          <article class="compat-card">
            <div class="card-top">
              <span class="code-badge">${escapeHtml(group.code)}</span>
              <span class="edge-badge ${edgeClass}">${escapeHtml(group.edgeType)}</span>
            </div>
            <h3 class="card-title">${escapeHtml(group.title)}</h3>
            ${
              group.boxLabel
                ? `<div class="box-cover-label"><span class="box-cover-tag">Cover Label</span><strong>${escapeHtml(group.boxLabel)}</strong></div>`
                : ""
            }
            <div class="card-preview-row">
              <button type="button" class="glass-thumb-btn" data-group-id="${escapeHtml(group.id)}" title="Click to zoom tempered glass image">
                ${renderTemperedGlassSvg(group, false)}
                <span class="glass-zoom-hint">Zoom Glass</span>
              </button>
              <div class="spec-column">
                ${group.glassType ? `<div class="glass-type-line">${escapeHtml(group.glassType)}</div>` : ""}
                <div class="spec-row">
                  <span class="spec-pill">Size: ${escapeHtml(group.screenSize)}</span>
                  <span class="spec-pill">${escapeHtml(group.cutout)}</span>
                  <span class="spec-pill">${escapeHtml(group.glassDimensions)}</span>
                </div>
              </div>
            </div>
            <p class="card-note">${escapeHtml(group.notes)}</p>
            <div class="models-header">
              <span>Compatible Models</span>
              <span>${group.models.length} listed</span>
            </div>
            <ul class="models-list">
              ${modelsHtml}
            </ul>
          </article>
        `;
      })
      .join("");
  }

  function openModal() {
    populateGroupSelect();
    addModal.classList.remove("hidden");
    customBrandInput.focus();
  }

  function closeModal() {
    addModal.classList.add("hidden");
    addPhoneForm.reset();
  }

  // Event Listeners
  searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    state.query = searchInput.value;
    renderResults();
  });

  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    renderResults();
  });

  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    state.query = "";
    searchInput.focus();
    renderResults();
  });

  document.querySelectorAll(".quick-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const q = chip.getAttribute("data-query") || "";
      searchInput.value = q;
      state.query = q;
      renderResults();
    });
  });

  resetFiltersBtn.addEventListener("click", () => {
    searchInput.value = "";
    state.query = "";
    renderResults();
  });

  // Modal events
  openAddModalBtn.addEventListener("click", openModal);
  emptyAddBtn.addEventListener("click", openModal);
  closeModalBtn.addEventListener("click", closeModal);
  cancelModalBtn.addEventListener("click", closeModal);

  addModal.addEventListener("click", (e) => {
    if (e.target === addModal) closeModal();
  });

  addPhoneForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const newEntry = {
      groupId: customGroupSelect.value,
      brand: customBrandInput.value.trim(),
      model: customModelInput.value.trim(),
      fit: customFitSelect.value,
      note: customNoteInput.value.trim()
    };

    if (!newEntry.brand || !newEntry.model) return;

    state.customEntries.push(newEntry);
    saveCustomEntries(state.customEntries);
    closeModal();
    state.query = newEntry.model;
    searchInput.value = newEntry.model;
    renderResults();
  });

  function openGlassModal(groupId) {
    const groups = getMergedGroups();
    const group = groups.find((g) => g.id === groupId);
    if (!group) return;

    glassModalTitle.textContent = `${group.code} — Tempered Glass Shape`;
    glassModalBody.innerHTML = `
      ${renderTemperedGlassSvg(group, true)}
      <div class="glass-modal-meta">
        <div><strong>Cover Label:</strong> ${escapeHtml(group.boxLabel || group.title)}</div>
        <div><strong>Glass Type:</strong> ${escapeHtml(group.glassType || group.edgeType)}</div>
        <div><strong>Cutout:</strong> ${escapeHtml(group.cutout)}</div>
        <div><strong>Dimensions:</strong> ${escapeHtml(group.glassDimensions)}</div>
        <div><strong>Note:</strong> ${escapeHtml(group.notes)}</div>
      </div>
    `;
    glassModal.classList.remove("hidden");
  }

  function closeGlassModal() {
    glassModal.classList.add("hidden");
  }

  document.addEventListener("click", (e) => {
    const thumbBtn = e.target.closest(".glass-thumb-btn");
    if (!thumbBtn) return;
    openGlassModal(thumbBtn.getAttribute("data-group-id"));
  });

  closeGlassModalBtn.addEventListener("click", closeGlassModal);
  glassModal.addEventListener("click", (e) => {
    if (e.target === glassModal) closeGlassModal();
  });

  // Keyboard shortcut "/" to focus search on desktop
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== searchInput && addModal.classList.contains("hidden") && glassModal.classList.contains("hidden")) {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === "Escape") {
      if (!addModal.classList.contains("hidden")) closeModal();
      if (!glassModal.classList.contains("hidden")) closeGlassModal();
    }
  });

  // Initial render
  renderResults();
})();
