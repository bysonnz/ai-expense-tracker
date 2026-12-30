(() => {
  'use strict';

  const STORAGE_KEYS = {
    TRANSACTIONS: 'finsight_transactions',
    API_KEY: 'finsight_gemini_api_key',
    MODEL: 'finsight_gemini_model',
    AUTO_SAVE: 'finsight_auto_save',
    BUDGETS: 'finsight_budgets',
    MISSION_CLAIMS: 'finsight_mission_claims',
    SAVINGS_MISSIONS: 'finsight_savings_missions',
    LAST_RANK: 'finsight_last_rank',
    RECURRING: 'recurring_transactions',
  };

  const EXPENSE_CATEGORIES = [
    'Makanan & Minuman',
    'Transportasi',
    'Kuliah/Pendidikan',
    'Hiburan',
    'Utilitas',
    'Lainnya',
  ];

  const CATEGORIES = [
    'Makanan & Minuman',
    'Transportasi',
    'Kuliah/Pendidikan',
    'Hiburan',
    'Utilitas',
    'Pendapatan',
    'Lainnya',
  ];

  const DEFAULT_MODEL = 'gemini-3.5-flash-lite';

  // State
  let transactions = loadTransactions();
  let budgets = loadJsonStorage(STORAGE_KEYS.BUDGETS, {});
  let missionClaims = loadJsonStorage(STORAGE_KEYS.MISSION_CLAIMS, {});
  let savingsMissions = loadJsonStorage(STORAGE_KEYS.SAVINGS_MISSIONS, []);
  let recurringTransactions = loadRecurringTransactions();
  let lastAddedId = null;
  let currentPage = 'home';
  let currentChartMode = 'area';
  let chidoriPopupTimer = null;
  let chidoriFadeTimer = null;
  let donutHitboxes = [];
  let areaHitboxes = [];
  let rankReadyForAnimation = false;

  // DOM Elements
  const el = {
    pageHome: document.getElementById('pageHome'),
    pageTransactions: document.getElementById('pageTransactions'),
    pageAffordability: document.getElementById('pageAffordability'),
    pageHeaderTitle: document.getElementById('pageHeaderTitle'),
    pageHeaderDesc: document.getElementById('pageHeaderDesc'),
    mobileTopTitle: document.getElementById('mobileTopTitle'),
    topSearchInput: document.getElementById('topSearchInput'),
    topbarRankText: document.getElementById('topbarRankText'),
    topbarExpFill: document.getElementById('topbarExpFill'),
    topbarExpRing: document.getElementById('topbarExpRing'),
    navSideSettings: document.getElementById('navSideSettings'),
    navBotSettings: document.getElementById('navBotSettings'),
    sidebarRankBadge: document.getElementById('sidebarRankBadge'),
    sidebarExpMini: document.getElementById('sidebarExpMini'),

    budgetGaugeCircle: document.getElementById('budgetGaugeCircle'),
    budgetGaugePct: document.getElementById('budgetGaugePct'),
    budgetGaugeLabel: document.getElementById('budgetGaugeLabel'),

    netBalance: document.getElementById('netBalance'),
    totalIncome: document.getElementById('totalIncome'),
    totalExpense: document.getElementById('totalExpense'),
    txCountBadge: document.getElementById('txCountBadge'),
    btnChartModeArea: document.getElementById('btnChartModeArea'),
    btnChartModeDonut: document.getElementById('btnChartModeDonut'),
    areaChartContainer: document.getElementById('areaChartContainer'),
    donutChartContainer: document.getElementById('donutChartContainer'),
    donutChartCanvas: document.getElementById('donutChartCanvas'),
    donutLegend: document.getElementById('donutLegend'),
    barLegend: document.getElementById('barLegend'),
    barChartCanvas: document.getElementById('barChartCanvas'),
    chartTooltip: document.getElementById('chartTooltip'),
    homeRecentList: document.getElementById('homeRecentList'),
    btnGoToTransactions: document.getElementById('btnGoToTransactions'),
    btnHomeAddTx: document.getElementById('btnHomeAddTx'),

    budgetHpList: document.getElementById('budgetHpList'),
    btnOpenBudgetModal: document.getElementById('btnOpenBudgetModal'),
    budgetModal: document.getElementById('budgetModal'),
    btnCloseBudgetModal: document.getElementById('btnCloseBudgetModal'),
    btnCancelBudgetModal: document.getElementById('btnCancelBudgetModal'),
    budgetForm: document.getElementById('budgetForm'),
    budgetInputsWrap: document.getElementById('budgetInputsWrap'),
    btnFillDefaultBudgets: document.getElementById('btnFillDefaultBudgets'),

    missionsList: document.getElementById('missionsList'),
    savingsForm: document.getElementById('savingsForm'),
    savingsTitle: document.getElementById('savingsTitle'),
    savingsTarget: document.getElementById('savingsTarget'),
    savingsList: document.getElementById('savingsList'),

    recurringList: document.getElementById('recurringList'),
    btnAddRecurring: document.getElementById('btnAddRecurring'),
    recurringModal: document.getElementById('recurringModal'),
    recurringModalTitle: document.getElementById('recurringModalTitle'),
    btnCloseRecurringModal: document.getElementById('btnCloseRecurringModal'),
    btnCancelRecurringModal: document.getElementById('btnCancelRecurringModal'),
    btnDeleteRecurringModal: document.getElementById('btnDeleteRecurringModal'),
    recurringForm: document.getElementById('recurringForm'),
    recEditId: document.getElementById('recEditId'),
    recDeskripsi: document.getElementById('recDeskripsi'),
    recTipe: document.getElementById('recTipe'),
    recNominal: document.getElementById('recNominal'),
    recKategori: document.getElementById('recKategori'),
    recMetode: document.getElementById('recMetode'),
    recFrekuensi: document.getElementById('recFrekuensi'),
    recDayOfMonthWrap: document.getElementById('recDayOfMonthWrap'),
    recDayOfMonth: document.getElementById('recDayOfMonth'),
    recNextDue: document.getElementById('recNextDue'),
    recActive: document.getElementById('recActive'),
    recActiveLabel: document.getElementById('recActiveLabel'),

    rankUpOverlay: document.getElementById('rankUpOverlay'),
    rankUpOldBadge: document.getElementById('rankUpOldBadge'),
    rankUpNewBadge: document.getElementById('rankUpNewBadge'),
    rankUpDesc: document.getElementById('rankUpDesc'),
    rankUpConfetti: document.getElementById('rankUpConfetti'),
    btnCloseRankUp: document.getElementById('btnCloseRankUp'),

    tabInputAi: document.getElementById('tabInputAi'),
    tabInputManual: document.getElementById('tabInputManual'),
    panelInputAi: document.getElementById('panelInputAi'),
    panelInputManual: document.getElementById('panelInputManual'),

    aiForm: document.getElementById('aiForm'),
    aiInputText: document.getElementById('aiInputText'),
    btnAiParse: document.getElementById('btnAiParse'),
    aiSpinner: document.getElementById('aiSpinner'),
    toggleAutoSave: document.getElementById('toggleAutoSave'),
    aiPreviewCard: document.getElementById('aiPreviewCard'),
    aiConfirmForm: document.getElementById('aiConfirmForm'),
    btnCancelPreview: document.getElementById('btnCancelPreview'),
    prevTanggal: document.getElementById('prevTanggal'),
    prevTipe: document.getElementById('prevTipe'),
    prevDeskripsi: document.getElementById('prevDeskripsi'),
    prevNominal: document.getElementById('prevNominal'),
    prevKategori: document.getElementById('prevKategori'),
    prevMetode: document.getElementById('prevMetode'),

    manualForm: document.getElementById('manualForm'),
    manTanggal: document.getElementById('manTanggal'),
    manTipe: document.getElementById('manTipe'),
    manDeskripsi: document.getElementById('manDeskripsi'),
    manNominal: document.getElementById('manNominal'),
    manKategori: document.getElementById('manKategori'),
    manMetode: document.getElementById('manMetode'),

    searchInput: document.getElementById('searchInput'),
    filterKategori: document.getElementById('filterKategori'),
    filterTipe: document.getElementById('filterTipe'),
    filteredCountText: document.getElementById('filteredCountText'),
    txHistoryList: document.getElementById('txHistoryList'),
    emptyState: document.getElementById('emptyState'),

    rankBadge: document.getElementById('rankBadge'),
    rankLevelText: document.getElementById('rankLevelText'),
    rankExpText: document.getElementById('rankExpText'),
    rankProgressFill: document.getElementById('rankProgressFill'),
    streakBadge: document.getElementById('streakBadge'),
    kakashiQuote: document.getElementById('kakashiQuote'),

    btnExportJson: document.getElementById('btnExportJson'),
    inputImportJson: document.getElementById('inputImportJson'),

    btnOpenSettings: document.getElementById('btnOpenSettings'),
    apiStatusDot: document.getElementById('apiStatusDot'),
    settingsModal: document.getElementById('settingsModal'),
    settingsForm: document.getElementById('settingsForm'),
    btnCloseSettings: document.getElementById('btnCloseSettings'),
    btnCancelSettings: document.getElementById('btnCancelSettings'),
    inputApiKey: document.getElementById('inputApiKey'),
    btnToggleKeyVis: document.getElementById('btnToggleKeyVis'),
    selectGeminiModel: document.getElementById('selectGeminiModel'),
    btnClearApiKey: document.getElementById('btnClearApiKey'),

    btnRunAnalysis: document.getElementById('btnRunAnalysis'),
    analysisSpinner: document.getElementById('analysisSpinner'),
    analysisResult: document.getElementById('analysisResult'),
    affordForm: document.getElementById('affordForm'),
    affordItemName: document.getElementById('affordItemName'),
    affordItemPrice: document.getElementById('affordItemPrice'),
    affordPriority: document.getElementById('affordPriority'),
    btnRunAfford: document.getElementById('btnRunAfford'),
    affordSpinner: document.getElementById('affordSpinner'),
    affordResult: document.getElementById('affordResult'),

    chidoriPopup: document.getElementById('chidoriPopup'),
    chidoriPopupTitle: document.getElementById('chidoriPopupTitle'),
    chidoriPopupSub: document.getElementById('chidoriPopupSub'),

    toastContainer: document.getElementById('toastContainer'),
  };

  // --- Initialization ---
  function init() {
    el.manTanggal.value = getTodayISO();
    el.toggleAutoSave.checked = localStorage.getItem(STORAGE_KEYS.AUTO_SAVE) === 'true';
    populateDayOfMonthOptions();
    updateApiStatusIndicator();
    bindEvents();
    const autoLoggedCount = processDueRecurringTransactions();
    renderAll();
    rankReadyForAnimation = true;
    if (autoLoggedCount > 0) {
      showToast(`${autoLoggedCount} transaksi rutin otomatis dicatat!`, 'success');
    }
  }

  function bindEvents() {
    // SPA Navigation (Sidebar & Mobile Bottom Nav)
    document.querySelectorAll('[data-page]').forEach((navBtn) => {
      navBtn.addEventListener('click', () => {
        const page = navBtn.dataset.page;
        if (page) switchPage(page);
      });
    });

    el.btnGoToTransactions.addEventListener('click', () => switchPage('transactions'));
    el.btnHomeAddTx.addEventListener('click', goToAddTransaction);
    el.navSideSettings.addEventListener('click', openSettingsModal);
    el.navBotSettings.addEventListener('click', openSettingsModal);

    // Topbar Quick Search syncs with Transactions filter
    el.topSearchInput.addEventListener('input', () => {
      el.searchInput.value = el.topSearchInput.value;
      if (currentPage !== 'transactions' && el.topSearchInput.value.trim().length > 0) {
        switchPage('transactions');
      }
      renderTransactions();
    });

    // Chart Mode Toggle (Area Trend vs Category Donut)
    el.btnChartModeArea.addEventListener('click', () => switchChartMode('area'));
    el.btnChartModeDonut.addEventListener('click', () => switchChartMode('donut'));

    // Budget HP Modal
    el.btnOpenBudgetModal.addEventListener('click', openBudgetModal);
    el.btnCloseBudgetModal.addEventListener('click', closeBudgetModal);
    el.btnCancelBudgetModal.addEventListener('click', closeBudgetModal);
    el.budgetModal.addEventListener('click', (e) => {
      if (e.target === el.budgetModal) closeBudgetModal();
    });
    el.btnFillDefaultBudgets.addEventListener('click', fillDefaultBudgetInputs);
    el.budgetForm.addEventListener('submit', handleSaveBudgets);

    // Missions Claim Delegation
    el.missionsList.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-claim-mission');
      if (!btn || btn.disabled) return;
      claimMissionExp(btn.dataset.claimKey, Number(btn.dataset.exp) || 0, btn.dataset.title || 'Misi');
    });

    // Savings Missions
    el.savingsForm.addEventListener('submit', handleAddSavingsMission);
    el.savingsList.addEventListener('click', handleSavingsListClick);

    // Recurring Transactions
    el.btnAddRecurring.addEventListener('click', () => openRecurringModal(null));
    el.btnCloseRecurringModal.addEventListener('click', closeRecurringModal);
    el.btnCancelRecurringModal.addEventListener('click', closeRecurringModal);
    el.recurringModal.addEventListener('click', (e) => {
      if (e.target === el.recurringModal) closeRecurringModal();
    });
    el.recFrekuensi.addEventListener('change', toggleRecurringDayField);
    el.recActive.addEventListener('change', () => {
      el.recActiveLabel.textContent = el.recActive.checked ? 'Aktif' : 'Nonaktif';
    });
    el.recurringForm.addEventListener('submit', handleSaveRecurring);
    el.btnDeleteRecurringModal.addEventListener('click', () => {
      const id = el.recEditId.value;
      if (id && confirm('Hapus template transaksi berulang ini?')) {
        deleteRecurringTemplate(id);
        closeRecurringModal();
      }
    });
    el.recurringList.addEventListener('click', handleRecurringListClick);
    el.recurringList.addEventListener('change', handleRecurringListToggle);

    // Rank Up Close
    el.btnCloseRankUp.addEventListener('click', closeRankUpOverlay);

    // Input Mode Toggle (AI Quick Input vs Manual)
    el.tabInputAi.addEventListener('click', () => switchInputMode('ai'));
    el.tabInputManual.addEventListener('click', () => switchInputMode('manual'));

    // AI Quick Input
    el.aiForm.addEventListener('submit', handleAiSubmit);
    el.aiConfirmForm.addEventListener('submit', handleAiConfirm);
    el.btnCancelPreview.addEventListener('click', () => {
      el.aiPreviewCard.classList.add('hidden');
    });

    el.toggleAutoSave.addEventListener('change', (e) => {
      localStorage.setItem(STORAGE_KEYS.AUTO_SAVE, String(e.target.checked));
    });

    document.querySelectorAll('.chip[data-example]').forEach((chip) => {
      chip.addEventListener('click', () => {
        el.aiInputText.value = chip.dataset.example || '';
        el.aiInputText.focus();
      });
    });

    // Manual Input
    el.manualForm.addEventListener('submit', handleManualSubmit);

    // Filters
    el.searchInput.addEventListener('input', renderTransactions);
    el.filterKategori.addEventListener('change', renderTransactions);
    el.filterTipe.addEventListener('change', renderTransactions);

    // History List Delete (Event Delegation)
    el.txHistoryList.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-delete');
      if (!btn) return;
      const id = btn.dataset.id;
      if (id && confirm('Hapus transaksi ini?')) {
        deleteTransaction(id);
      }
    });

    // Global Chidori Ripple on Buttons/Tabs/Chips/Nav
    document.addEventListener('click', (e) => {
      const target = e.target.closest('.btn, .tab-btn, .chip, .nav-item, .bottom-nav-item, .topbar-icon-btn, .chart-mode-btn');
      if (!target || target.disabled) return;
      spawnChidoriRipple(target, e);
    });

    // Click center popup to dismiss early
    el.chidoriPopup.addEventListener('click', hideChidoriSuccessPopup);

    // Chart Hover Tooltips
    el.donutChartCanvas.addEventListener('mousemove', handleDonutHover);
    el.donutChartCanvas.addEventListener('mouseleave', hideChartTooltip);
    el.barChartCanvas.addEventListener('mousemove', handleAreaHover);
    el.barChartCanvas.addEventListener('mouseleave', hideChartTooltip);

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (currentPage === 'home') renderCharts();
      }, 140);
    });

    // Export & Import JSON
    el.btnExportJson.addEventListener('click', handleExportJson);
    el.inputImportJson.addEventListener('change', handleImportJson);

    // AI Analisis & Cek Pembelian
    el.btnRunAnalysis.addEventListener('click', handleRunAnalysis);
    el.affordForm.addEventListener('submit', handleRunAffordability);

    // Settings Modal
    el.btnOpenSettings.addEventListener('click', openSettingsModal);
    el.btnCloseSettings.addEventListener('click', closeSettingsModal);
    el.btnCancelSettings.addEventListener('click', closeSettingsModal);
    el.settingsModal.addEventListener('click', (e) => {
      if (e.target === el.settingsModal) closeSettingsModal();
    });
    el.settingsForm.addEventListener('submit', handleSaveSettings);
    el.btnClearApiKey.addEventListener('click', handleClearApiKey);
    el.btnToggleKeyVis.addEventListener('click', () => {
      const isPwd = el.inputApiKey.type === 'password';
      el.inputApiKey.type = isPwd ? 'text' : 'password';
      el.btnToggleKeyVis.textContent = isPwd ? 'Sembunyikan' : 'Lihat';
    });
  }

  // --- Storage Helpers ---
  function loadJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && typeof parsed === 'object' ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJsonStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function loadTransactions() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveTransactions() {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }

  function getApiKey() {
    return (localStorage.getItem(STORAGE_KEYS.API_KEY) || '').trim();
  }

  function getGeminiModel() {
    const saved = localStorage.getItem(STORAGE_KEYS.MODEL);
    if (!saved || saved === 'gemini-2.5-flash') {
      return DEFAULT_MODEL;
    }
    return saved;
  }

  // --- Transaction CRUD ---
  function addTransaction(data) {
    const tx = normalizeTransaction(data);
    transactions.unshift(tx);
    lastAddedId = tx.id;
    saveTransactions();
    renderAll();
    lastAddedId = null;
    triggerTransactionFeedback(tx);
    return tx;
  }

  function deleteTransaction(id) {
    transactions = transactions.filter((t) => t.id !== id);
    saveTransactions();
    renderAll();
    showToast('Transaksi dihapus.', 'info');
  }

  function loadRecurringTransactions() {
    const parsed = loadJsonStorage(STORAGE_KEYS.RECURRING, []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function saveRecurringTransactions() {
    saveJsonStorage(STORAGE_KEYS.RECURRING, recurringTransactions);
  }

  function normalizeTransaction(raw, legacyIndex = null) {
    const rawType = String(raw.tipe || raw.jenis || '').trim().toLowerCase();
    const tipe = rawType === 'pemasukan' ? 'pemasukan' : 'pengeluaran';
    const nominal = Math.max(1, Math.round(Number(raw.nominal) || 0));
    const tanggal = parseFlexibleDateToISO(raw.tanggal);
    const deskripsi = String(raw.deskripsi || 'Transaksi').trim() || 'Transaksi';
    const metode_bayar = String(raw.metode_bayar || 'Tunai').trim() || 'Tunai';
    const kategori = mapLegacyCategory(String(raw.kategori || '').trim(), tipe);

    const id =
      raw.id ||
      (legacyIndex !== null
        ? `legacy_${tanggal}_${nominal}_${tipe}_${deskripsi.toLowerCase().replace(/\s+/g, '_')}_${legacyIndex}`
        : generateId());

    const createdAt =
      raw.createdAt ||
      (legacyIndex !== null ? new Date(`${tanggal}T00:00:00`).getTime() + legacyIndex : Date.now());

    const tx = {
      id,
      tanggal,
      deskripsi,
      nominal,
      tipe,
      kategori,
      metode_bayar,
      createdAt,
    };

    if (raw.isRecurring) tx.isRecurring = true;
    if (raw.recurringId) tx.recurringId = String(raw.recurringId);
    return tx;
  }

  function mapLegacyCategory(rawCategory, tipe) {
    if (CATEGORIES.includes(rawCategory)) return rawCategory;

    const lower = rawCategory.toLowerCase();
    const legacyMap = {
      makanan: 'Makanan & Minuman',
      minuman: 'Makanan & Minuman',
      transport: 'Transportasi',
      transportasi: 'Transportasi',
      pendidikan: 'Kuliah/Pendidikan',
      kuliah: 'Kuliah/Pendidikan',
      hiburan: 'Hiburan',
      utilitas: 'Utilitas',
      pendapatan: 'Pendapatan',
      gaji: 'Pendapatan',
      belanja: 'Lainnya',
      lainnya: 'Lainnya',
    };

    if (legacyMap[lower]) return legacyMap[lower];
    return tipe === 'pemasukan' ? 'Pendapatan' : 'Lainnya';
  }

  function parseFlexibleDateToISO(rawDate) {
    if (isValidDateISO(rawDate)) return rawDate;
    if (typeof rawDate !== 'string') return getTodayISO();

    const trimmed = rawDate.trim();
    const match = trimmed.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/);
    if (match) {
      const day = match[1].padStart(2, '0');
      const monthKey = match[2].toLowerCase();
      const year = match[3];
      const monthMap = {
        jan: '01', januari: '01', january: '01',
        feb: '02', februari: '02', february: '02',
        mar: '03', maret: '03', march: '03',
        apr: '04', april: '04',
        mei: '05', may: '05',
        jun: '06', juni: '06', june: '06',
        jul: '07', juli: '07', july: '07',
        agu: '08', agt: '08', agustus: '08', aug: '08', august: '08',
        sep: '09', sept: '09', september: '09',
        okt: '10', oktober: '10', oct: '10', october: '10',
        nov: '11', nop: '11', november: '11',
        des: '12', desember: '12', dec: '12', december: '12',
      };
      if (monthMap[monthKey]) {
        return `${year}-${monthMap[monthKey]}-${day}`;
      }
    }

    return getTodayISO();
  }

  // --- Gemini AI Integration ---
  async function handleAiSubmit(e) {
    e.preventDefault();
    const text = el.aiInputText.value.trim();
    if (!text) return;

    const apiKey = getApiKey();
    if (!apiKey) {
      showToast('Masukkan Gemini API Key terlebih dahulu di Pengaturan.', 'error');
      openSettingsModal();
      return;
    }

    setAiLoading(true);
    try {
      const parsed = await parseWithGemini(text, apiKey, getGeminiModel());
      const normalized = normalizeTransaction(parsed);

      if (el.toggleAutoSave.checked) {
        addTransaction(normalized);
        el.aiInputText.value = '';
        el.aiPreviewCard.classList.add('hidden');
      } else {
        populatePreview(normalized);
        el.aiPreviewCard.classList.remove('hidden');
        showToast('Berhasil diproses AI. Periksa pratinjau di bawah.', 'success');
      }
    } catch (err) {
      console.error('Gemini AI Error:', err);
      showToast(err.message || 'Gagal memproses teks dengan Gemini AI.', 'error');
    } finally {
      setAiLoading(false);
    }
  }

  async function callGeminiJson(prompt, apiKey, model, temperature = 0.1) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      let errMsg = `HTTP ${response.status}`;
      try {
        const errData = await response.json();
        if (errData?.error?.message) errMsg = errData.error.message;
      } catch {
        // ignore JSON parse error
      }
      throw new Error(`Gemini API Error: ${errMsg}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Respons Gemini kosong atau tidak valid.');
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Format JSON dari AI bukan objek.');
    }
    return parsed;
  }

  async function parseWithGemini(userText, apiKey, model) {
    const today = getTodayISO();
    const prompt = `Kamu adalah asisten pencatat keuangan pribadi.
Tugas: Ekstrak teks transaksi bahasa Indonesia berikut menjadi satu objek JSON terstruktur.
Tanggal hari ini: ${today}

Aturan field JSON:
- "tanggal": format YYYY-MM-DD. Jika tidak disebut, gunakan "${today}". Jika disebut "kemarin", kurangi 1 hari dari "${today}".
- "deskripsi": ringkasan singkat dan jelas dari transaksi (maksimal 6 kata).
- "nominal": angka bulat positif dalam Rupiah (contoh: "25rb" -> 25000, "1,5jt" -> 1500000).
- "tipe": hanya "pemasukan" atau "pengeluaran".
- "kategori": pilih TEPAT SATU dari daftar berikut: ${CATEGORIES.join(', ')}.
- "metode_bayar": metode pembayaran (contoh: "GoPay", "OVO", "Dana", "QRIS", "Transfer BCA", "Tunai"). Jika tidak disebut, isi "Tunai".

Teks transaksi: "${userText}"`;

    try {
      const parsed = await callGeminiJson(prompt, apiKey, model, 0.1);
      if (!parsed.nominal || Number(parsed.nominal) <= 0) {
        throw new Error('Nominal tidak terdeteksi. Coba sertakan jumlah uang.');
      }
      return parsed;
    } catch (parseErr) {
      throw new Error(parseErr.message || 'Gagal membaca JSON dari AI.');
    }
  }

  function populatePreview(tx) {
    el.prevTanggal.value = tx.tanggal;
    el.prevTipe.value = tx.tipe;
    el.prevDeskripsi.value = tx.deskripsi;
    el.prevNominal.value = tx.nominal;
    el.prevKategori.value = tx.kategori;
    el.prevMetode.value = tx.metode_bayar;
  }

  function handleAiConfirm(e) {
    e.preventDefault();
    addTransaction({
      tanggal: el.prevTanggal.value,
      tipe: el.prevTipe.value,
      deskripsi: el.prevDeskripsi.value,
      nominal: el.prevNominal.value,
      kategori: el.prevKategori.value,
      metode_bayar: el.prevMetode.value,
    });
    el.aiPreviewCard.classList.add('hidden');
    el.aiInputText.value = '';
  }

  function setAiLoading(loading) {
    el.btnAiParse.disabled = loading;
    el.aiInputText.disabled = loading;
    el.aiSpinner.classList.toggle('hidden', !loading);
    el.btnAiParse.querySelector('.btn-text').textContent = loading ? 'Memproses...' : 'Proses AI';
  }

  // --- Manual Input ---
  function handleManualSubmit(e) {
    e.preventDefault();
    addTransaction({
      tanggal: el.manTanggal.value,
      tipe: el.manTipe.value,
      deskripsi: el.manDeskripsi.value,
      nominal: el.manNominal.value,
      kategori: el.manKategori.value,
      metode_bayar: el.manMetode.value,
    });

    el.manDeskripsi.value = '';
    el.manNominal.value = '';
    el.manMetode.value = '';
    el.manTanggal.value = getTodayISO();
  }

  // --- Export & Import JSON ---
  function handleExportJson() {
    if (transactions.length === 0 && recurringTransactions.length === 0) {
      showToast('Belum ada data transaksi untuk di-export.', 'error');
      return;
    }

    const payload = {
      app: 'FinSight Expense Tracker',
      version: 2,
      exportedAt: new Date().toISOString(),
      transactions,
      recurring_transactions: recurringTransactions,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finsight-backup-${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(
      `Berhasil export ${transactions.length} transaksi & ${recurringTransactions.length} template rutin.`,
      'success'
    );
  }

  function extractImportedTransactions(parsed) {
    if (Array.isArray(parsed)) return parsed;
    if (Array.isArray(parsed?.transactions)) return parsed.transactions;

    if (parsed?.transaksiList !== undefined) {
      if (typeof parsed.transaksiList === 'string') {
        const inner = JSON.parse(parsed.transaksiList);
        if (Array.isArray(inner)) return inner;
      } else if (Array.isArray(parsed.transaksiList)) {
        return parsed.transaksiList;
      }
    }
    return null;
  }

  function handleImportJson(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const list = extractImportedTransactions(parsed);
        if (!Array.isArray(list)) {
          throw new Error('Struktur JSON tidak valid.');
        }

        const existingIds = new Set(transactions.map((t) => t.id));
        let added = 0;

        list.forEach((item, index) => {
          if (!item || typeof item !== 'object') return;
          const normalized = normalizeTransaction(item, item.id ? null : index);
          if (!existingIds.has(normalized.id)) {
            transactions.push(normalized);
            existingIds.add(normalized.id);
            added++;
          }
        });

        saveTransactions();

        let addedRec = 0;
        if (Array.isArray(parsed?.recurring_transactions)) {
          const existingRecIds = new Set(recurringTransactions.map((r) => r.id));
          parsed.recurring_transactions.forEach((rec) => {
            if (!rec || typeof rec !== 'object') return;
            const normRec = normalizeRecurringTemplate(rec);
            if (!existingRecIds.has(normRec.id)) {
              recurringTransactions.push(normRec);
              existingRecIds.add(normRec.id);
              addedRec++;
            }
          });
          saveRecurringTransactions();
        }

        const autoLogged = processDueRecurringTransactions();
        renderAll();
        const extraMsg = addedRec > 0 ? `, ${addedRec} rutin` : '';
        const autoMsg = autoLogged > 0 ? ` (${autoLogged} otomatis dicatat)` : '';
        showToast(`Import selesai: ${added} transaksi baru${extraMsg}${autoMsg}.`, 'success');
      } catch (err) {
        showToast(`Gagal import JSON: ${err.message}`, 'error');
      } finally {
        el.inputImportJson.value = '';
      }
    };
    reader.readAsText(file);
  }

  // --- Settings Modal ---
  function openSettingsModal() {
    el.inputApiKey.value = getApiKey();
    el.inputApiKey.type = 'password';
    el.btnToggleKeyVis.textContent = 'Lihat';
    el.selectGeminiModel.value = getGeminiModel();
    el.settingsModal.classList.remove('hidden');
    el.inputApiKey.focus();
  }

  function closeSettingsModal() {
    el.settingsModal.classList.add('hidden');
  }

  function handleSaveSettings(e) {
    e.preventDefault();
    const key = el.inputApiKey.value.trim();
    const model = el.selectGeminiModel.value || DEFAULT_MODEL;

    if (key) {
      localStorage.setItem(STORAGE_KEYS.API_KEY, key);
    } else {
      localStorage.removeItem(STORAGE_KEYS.API_KEY);
    }
    localStorage.setItem(STORAGE_KEYS.MODEL, model);

    updateApiStatusIndicator();
    closeSettingsModal();
    showToast('Pengaturan Gemini API disimpan di localStorage.', 'success');
  }

  function handleClearApiKey() {
    localStorage.removeItem(STORAGE_KEYS.API_KEY);
    el.inputApiKey.value = '';
    updateApiStatusIndicator();
    showToast('API Key dihapus dari browser.', 'info');
  }

  function updateApiStatusIndicator() {
    const hasKey = Boolean(getApiKey());
    el.apiStatusDot.classList.toggle('connected', hasKey);
    el.apiStatusDot.title = hasKey ? 'API Key tersimpan' : 'API Key belum diatur';
  }

  // --- SPA Navigation & Input Mode ---
  function switchPage(page) {
    currentPage = page;
    const pages = {
      home: {
        el: el.pageHome,
        title: 'Home — Ringkasan Keuangan',
        desc: 'Pantau arus kas, rank shinobi, dan grafik pengeluaranmu',
        sub: 'Ringkasan Dashboard',
      },
      transactions: {
        el: el.pageTransactions,
        title: 'Transaksi & Analisis Bulan Ini',
        desc: 'Catat transaksi dengan AI/Manual, analisis pola, dan kelola riwayat',
        sub: 'Transaksi & Analisis',
      },
      affordability: {
        el: el.pageAffordability,
        title: 'Cek Pembelian AI',
        desc: 'Evaluasi apakah rencana pembelianmu aman untuk saldo dan arus kas',
        sub: 'Cek Pembelian AI',
      },
    };

    const meta = pages[page] || pages.home;
    Object.entries(pages).forEach(([key, cfg]) => {
      const active = key === page;
      cfg.el.classList.toggle('hidden', !active);
      cfg.el.classList.toggle('active', active);
    });

    document.querySelectorAll('[data-page]').forEach((btn) => {
      const active = btn.dataset.page === page;
      btn.classList.toggle('active', active);
      if (btn.hasAttribute('aria-selected')) {
        btn.setAttribute('aria-selected', String(active));
      }
    });

    el.pageHeaderTitle.textContent = meta.title;
    el.pageHeaderDesc.textContent = meta.desc;
    hideChartTooltip();

    if (page === 'home') {
      requestAnimationFrame(renderCharts);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function switchChartMode(mode) {
    currentChartMode = mode;
    const isArea = mode === 'area';
    el.btnChartModeArea.classList.toggle('active', isArea);
    el.btnChartModeDonut.classList.toggle('active', !isArea);
    el.areaChartContainer.classList.toggle('hidden', !isArea);
    el.donutChartContainer.classList.toggle('hidden', isArea);
    hideChartTooltip();
    requestAnimationFrame(renderCharts);
  }

  function switchInputMode(mode) {
    const isAi = mode === 'ai';
    el.tabInputAi.classList.toggle('active', isAi);
    el.tabInputAi.setAttribute('aria-selected', String(isAi));
    el.panelInputAi.classList.toggle('hidden', !isAi);

    el.tabInputManual.classList.toggle('active', !isAi);
    el.tabInputManual.setAttribute('aria-selected', String(!isAi));
    el.panelInputManual.classList.toggle('hidden', isAi);
  }

  function goToAddTransaction() {
    switchPage('transactions');
    setTimeout(() => {
      const focusTarget = !el.panelInputAi.classList.contains('hidden')
        ? el.aiInputText
        : el.manDeskripsi;
      if (focusTarget) focusTarget.focus();
    }, 120);
  }

  // --- Rendering ---
  function renderAll() {
    renderShinobiRank();
    renderSummary();
    renderBudgetHpBars();
    renderRecurringTransactions();
    renderMissions();
    renderSavingsMissions();
    renderHomeRecentTransactions();
    renderTransactions();
    if (currentPage === 'home') {
      renderCharts();
    }
  }

  function calculateStreakDays(list) {
    if (!list.length) return 0;
    const uniqueDates = new Set(list.map((t) => t.tanggal).filter(isValidDateISO));
    const today = getTodayISO();
    const yesterday = shiftISODate(today, -1);

    let cursor = uniqueDates.has(today) ? today : uniqueDates.has(yesterday) ? yesterday : null;
    if (!cursor) return 0;

    let streak = 0;
    while (uniqueDates.has(cursor)) {
      streak++;
      cursor = shiftISODate(cursor, -1);
    }
    return streak;
  }

  function getClaimedMissionExp() {
    return Object.values(missionClaims).reduce((sum, val) => sum + (Number(val) || 0), 0);
  }

  function getCompletedSavingsExp() {
    return (Array.isArray(savingsMissions) ? savingsMissions : []).reduce((sum, m) => {
      if (m && m.current >= m.target) {
        return sum + getSavingsRankInfo(m.target).exp;
      }
      return sum;
    }, 0);
  }

  function renderShinobiRank() {
    const streak = calculateStreakDays(transactions);
    const exp =
      transactions.length * 10 +
      streak * 15 +
      getClaimedMissionExp() +
      getCompletedSavingsExp();

    const tiers = [
      { name: 'Genin', min: 0, max: 100, cls: '' },
      { name: 'Chunin', min: 100, max: 250, cls: 'rank-chunin' },
      { name: 'Jonin', min: 250, max: 500, cls: 'rank-jonin' },
      { name: 'ANBU', min: 500, max: 1000, cls: 'rank-anbu' },
      { name: 'Hokage', min: 1000, max: null, cls: 'rank-hokage' },
    ];

    let currentIdx = 0;
    for (let i = tiers.length - 1; i >= 0; i--) {
      if (exp >= tiers[i].min) {
        currentIdx = i;
        break;
      }
    }
    const current = tiers[currentIdx];

    const savedRankName = localStorage.getItem(STORAGE_KEYS.LAST_RANK);
    const savedIdx = tiers.findIndex((t) => t.name === savedRankName);
    if (savedIdx === -1) {
      localStorage.setItem(STORAGE_KEYS.LAST_RANK, current.name);
    } else if (rankReadyForAnimation && currentIdx > savedIdx) {
      localStorage.setItem(STORAGE_KEYS.LAST_RANK, current.name);
      showRankUpOverlay(tiers[savedIdx], current);
    } else if (currentIdx < savedIdx) {
      localStorage.setItem(STORAGE_KEYS.LAST_RANK, current.name);
    }

    el.rankBadge.textContent = current.name.toUpperCase();
    el.rankBadge.className = `rank-badge ${current.cls}`.trim();
    el.rankLevelText.textContent = `Rank Shinobi: ${current.name}`;
    el.streakBadge.textContent = `⚡ ${streak} Hari Streak`;

    if (el.mobileTopTitle) {
      el.mobileTopTitle.textContent = `SHINOBI FINANCE - ${current.name.toUpperCase()}`;
    }
    if (el.topbarRankText) {
      el.topbarRankText.textContent = `RANK: ${current.name.toUpperCase()} | ${exp} EXP`;
    }
    if (el.sidebarRankBadge) {
      el.sidebarRankBadge.textContent = current.name.toUpperCase();
      el.sidebarRankBadge.className = `rank-badge ${current.cls}`.trim();
    }
    if (el.sidebarExpMini) {
      el.sidebarExpMini.textContent = `${exp} EXP`;
    }

    let pct = 100;
    if (current.max === null) {
      el.rankExpText.textContent = `${exp} EXP (MAX)`;
      el.rankProgressFill.style.width = '100%';
    } else {
      pct = Math.min(
        100,
        Math.max(4, Math.round(((exp - current.min) / (current.max - current.min)) * 100))
      );
      el.rankExpText.textContent = `${exp} / ${current.max} EXP`;
      el.rankProgressFill.style.width = `${pct}%`;
    }

    if (el.topbarExpFill) {
      el.topbarExpFill.style.width = `${pct}%`;
    }
    if (el.topbarExpRing) {
      const circ = 2 * Math.PI * 14;
      el.topbarExpRing.style.strokeDasharray = `${circ.toFixed(2)}`;
      el.topbarExpRing.style.strokeDashoffset = `${(circ * (1 - pct / 100)).toFixed(2)}`;
    }
  }

  function showRankUpOverlay(oldTier, newTier) {
    el.rankUpOldBadge.textContent = oldTier.name.toUpperCase();
    el.rankUpOldBadge.className = `rank-badge ${oldTier.cls}`.trim();
    el.rankUpNewBadge.textContent = newTier.name.toUpperCase();
    el.rankUpNewBadge.className = `rank-badge rankup-new-badge ${newTier.cls}`.trim();
    el.rankUpDesc.textContent = `Selamat! Disiplin keuanganmu meningkat dari ${oldTier.name} menjadi ${newTier.name}.`;

    el.rankUpConfetti.innerHTML = '';
    const colors = ['#38bdf8', '#7dd3fc', '#e0f2fe', '#22c55e', '#fbbf24'];
    for (let i = 0; i < 28; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-spark';
      const angle = (Math.PI * 2 * i) / 28 + (Math.random() * 0.25 - 0.12);
      const dist = 90 + Math.random() * 140;
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--cx', `${Math.round(Math.cos(angle) * dist)}px`);
      piece.style.setProperty('--cy', `${Math.round(Math.sin(angle) * dist)}px`);
      piece.style.setProperty('--cr', `${Math.round(Math.random() * 360)}deg`);
      el.rankUpConfetti.appendChild(piece);
    }

    el.rankUpOverlay.classList.remove('hidden');
  }

  function closeRankUpOverlay() {
    el.rankUpOverlay.classList.add('hidden');
  }

  // --- Transaksi Berulang (Recurring Transactions) ---
  function populateDayOfMonthOptions() {
    if (!el.recDayOfMonth) return;
    const opts = [];
    for (let d = 1; d <= 28; d++) {
      opts.push(`<option value="${d}">Tanggal ${d}</option>`);
    }
    opts.push('<option value="last">Akhir Bulan (28/30/31)</option>');
    el.recDayOfMonth.innerHTML = opts.join('');
  }

  function normalizeRecurringTemplate(raw) {
    const tipe = String(raw.tipe || '').toLowerCase() === 'pemasukan' ? 'pemasukan' : 'pengeluaran';
    const nominal = Math.max(1, Math.round(Number(raw.nominal) || 0));
    const deskripsi = String(raw.deskripsi || 'Transaksi Rutin').trim() || 'Transaksi Rutin';
    const metode_bayar = String(raw.metode_bayar || 'Tunai').trim() || 'Tunai';
    const kategori = mapLegacyCategory(String(raw.kategori || '').trim(), tipe);

    const rawFreq = String(raw.frekuensi || 'bulanan').toLowerCase();
    const frekuensi = ['bulanan', 'mingguan', 'harian'].includes(rawFreq) ? rawFreq : 'bulanan';

    const nextDueDate = isValidDateISO(raw.nextDueDate) ? raw.nextDueDate : getTodayISO();
    const dayOfMonth =
      raw.dayOfMonth === 'last'
        ? 'last'
        : String(Math.min(28, Math.max(1, Number(raw.dayOfMonth) || Number(nextDueDate.slice(8, 10)) || 1)));

    return {
      id: raw.id || generateId(),
      deskripsi,
      nominal,
      tipe,
      kategori,
      metode_bayar,
      frekuensi,
      dayOfMonth,
      nextDueDate,
      active: raw.active !== false,
    };
  }

  function getLastDayOfMonth(year, monthIndex0) {
    return new Date(year, monthIndex0 + 1, 0).getDate();
  }

  function formatISODateParts(year, monthIndex0, day) {
    const m = String(monthIndex0 + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${year}-${m}-${d}`;
  }

  function advanceRecurringDueDate(isoDate, frekuensi, dayOfMonth) {
    if (frekuensi === 'harian') return shiftISODate(isoDate, 1);
    if (frekuensi === 'mingguan') return shiftISODate(isoDate, 7);

    // bulanan
    const [y, m] = isoDate.split('-').map(Number);
    const nextMonthDate = new Date(y, m, 1); // m is 1-indexed so Date(y, m, 1) = next month
    const ny = nextMonthDate.getFullYear();
    const nm0 = nextMonthDate.getMonth();
    const maxDay = getLastDayOfMonth(ny, nm0);
    const targetDay = dayOfMonth === 'last' ? maxDay : Math.min(maxDay, Math.max(1, Number(dayOfMonth) || 1));
    return formatISODateParts(ny, nm0, targetDay);
  }

  function processDueRecurringTransactions() {
    if (!Array.isArray(recurringTransactions) || recurringTransactions.length === 0) return 0;

    const today = getTodayISO();
    const existingIds = new Set(transactions.map((t) => t.id));
    let loggedCount = 0;
    let mutatedTemplates = false;

    recurringTransactions.forEach((tpl) => {
      if (!tpl || !tpl.active) return;
      if (!isValidDateISO(tpl.nextDueDate)) return;

      let safety = 0;
      while (tpl.nextDueDate <= today && safety < 24) {
        const dueDate = tpl.nextDueDate;
        const detId = `rec_${tpl.id}_${dueDate}`;

        if (!existingIds.has(detId)) {
          const tx = normalizeTransaction({
            id: detId,
            tanggal: dueDate,
            deskripsi: tpl.deskripsi,
            nominal: tpl.nominal,
            tipe: tpl.tipe,
            kategori: tpl.kategori,
            metode_bayar: tpl.metode_bayar,
            isRecurring: true,
            recurringId: tpl.id,
            createdAt: new Date(`${dueDate}T08:00:00`).getTime(),
          });
          transactions.unshift(tx);
          existingIds.add(detId);
          loggedCount++;
        }

        tpl.nextDueDate = advanceRecurringDueDate(dueDate, tpl.frekuensi, tpl.dayOfMonth);
        mutatedTemplates = true;
        safety++;
      }
    });

    if (loggedCount > 0) saveTransactions();
    if (mutatedTemplates) saveRecurringTransactions();
    return loggedCount;
  }

  function toggleRecurringDayField() {
    const isMonthly = el.recFrekuensi.value === 'bulanan';
    el.recDayOfMonthWrap.classList.toggle('hidden', !isMonthly);
  }

  function openRecurringModal(template = null) {
    if (template) {
      el.recurringModalTitle.textContent = 'Edit Transaksi Berulang';
      el.recEditId.value = template.id;
      el.recDeskripsi.value = template.deskripsi;
      el.recTipe.value = template.tipe;
      el.recNominal.value = template.nominal;
      el.recKategori.value = template.kategori;
      el.recMetode.value = template.metode_bayar;
      el.recFrekuensi.value = template.frekuensi;
      el.recDayOfMonth.value = template.dayOfMonth || '1';
      el.recNextDue.value = template.nextDueDate;
      el.recActive.checked = template.active !== false;
      el.btnDeleteRecurringModal.classList.remove('hidden');
    } else {
      el.recurringModalTitle.textContent = 'Tambah Transaksi Berulang';
      const today = getTodayISO();
      const todayDay = Math.min(28, Number(today.slice(8, 10)) || 1);
      el.recEditId.value = '';
      el.recDeskripsi.value = '';
      el.recTipe.value = 'pengeluaran';
      el.recNominal.value = '';
      el.recKategori.value = 'Utilitas';
      el.recMetode.value = '';
      el.recFrekuensi.value = 'bulanan';
      el.recDayOfMonth.value = String(todayDay);
      el.recNextDue.value = today;
      el.recActive.checked = true;
      el.btnDeleteRecurringModal.classList.add('hidden');
    }

    el.recActiveLabel.textContent = el.recActive.checked ? 'Aktif' : 'Nonaktif';
    toggleRecurringDayField();
    el.recurringModal.classList.remove('hidden');
    el.recDeskripsi.focus();
  }

  function closeRecurringModal() {
    el.recurringModal.classList.add('hidden');
  }

  function handleSaveRecurring(e) {
    e.preventDefault();
    const editId = el.recEditId.value;
    const payload = normalizeRecurringTemplate({
      id: editId || generateId(),
      deskripsi: el.recDeskripsi.value,
      tipe: el.recTipe.value,
      nominal: el.recNominal.value,
      kategori: el.recKategori.value,
      metode_bayar: el.recMetode.value,
      frekuensi: el.recFrekuensi.value,
      dayOfMonth: el.recDayOfMonth.value,
      nextDueDate: el.recNextDue.value,
      active: el.recActive.checked,
    });

    if (editId) {
      const idx = recurringTransactions.findIndex((r) => r.id === editId);
      if (idx !== -1) recurringTransactions[idx] = payload;
      showToast(`Template "${payload.deskripsi}" diperbarui.`, 'success');
    } else {
      recurringTransactions.unshift(payload);
      showToast(`Template rutin "${payload.deskripsi}" ditambahkan!`, 'success');
    }

    saveRecurringTransactions();
    closeRecurringModal();
    const autoCount = processDueRecurringTransactions();
    renderAll();
    if (autoCount > 0) {
      showToast(`${autoCount} transaksi rutin otomatis dicatat!`, 'success');
    }
  }

  function deleteRecurringTemplate(id) {
    recurringTransactions = recurringTransactions.filter((r) => r.id !== id);
    saveRecurringTransactions();
    renderRecurringTransactions();
    showToast('Template transaksi berulang dihapus.', 'info');
  }

  function handleRecurringListClick(e) {
    const logNowBtn = e.target.closest('.btn-rec-now');
    if (logNowBtn) {
      const tpl = recurringTransactions.find((r) => r.id === logNowBtn.dataset.id);
      if (!tpl) return;
      const today = getTodayISO();
      const detId = `rec_${tpl.id}_${tpl.nextDueDate}`;
      const txId = transactions.some((t) => t.id === detId) ? generateId() : detId;

      addTransaction({
        id: txId,
        tanggal: today,
        deskripsi: tpl.deskripsi,
        nominal: tpl.nominal,
        tipe: tpl.tipe,
        kategori: tpl.kategori,
        metode_bayar: tpl.metode_bayar,
        isRecurring: true,
        recurringId: tpl.id,
      });

      tpl.nextDueDate = advanceRecurringDueDate(tpl.nextDueDate, tpl.frekuensi, tpl.dayOfMonth);
      saveRecurringTransactions();
      renderRecurringTransactions();
      return;
    }

    const editBtn = e.target.closest('.btn-rec-edit');
    if (editBtn) {
      const tpl = recurringTransactions.find((r) => r.id === editBtn.dataset.id);
      if (tpl) openRecurringModal(tpl);
      return;
    }

    const delBtn = e.target.closest('.btn-rec-del');
    if (delBtn) {
      const id = delBtn.dataset.id;
      if (id && confirm('Hapus template transaksi berulang ini?')) {
        deleteRecurringTemplate(id);
      }
    }
  }

  function handleRecurringListToggle(e) {
    const toggle = e.target.closest('.rec-toggle-active');
    if (!toggle) return;
    const tpl = recurringTransactions.find((r) => r.id === toggle.dataset.id);
    if (!tpl) return;
    tpl.active = toggle.checked;
    saveRecurringTransactions();
    renderRecurringTransactions();
    showToast(
      `Template "${tpl.deskripsi}" ${tpl.active ? 'diaktifkan' : 'dinonaktifkan'}.`,
      'info'
    );
  }

  function renderRecurringTransactions() {
    if (!el.recurringList) return;
    if (!Array.isArray(recurringTransactions) || recurringTransactions.length === 0) {
      el.recurringList.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1; padding: 18px 10px;">
          <p>Belum ada transaksi berulang.</p>
          <span>Klik "+ Tambah Rutin" untuk mengotomatiskan uang saku, langganan, atau tagihan bulanan.</span>
        </div>
      `;
      return;
    }

    const freqLabels = {
      bulanan: 'Bulanan',
      mingguan: 'Mingguan',
      harian: 'Harian',
    };

    el.recurringList.innerHTML = recurringTransactions
      .map((tpl) => {
        const isIncome = tpl.tipe === 'pemasukan';
        const sign = isIncome ? '+' : '-';
        const amtCls = isIncome ? 'text-income' : 'text-expense';
        const pausedCls = tpl.active ? '' : ' is-paused';
        const freqText =
          tpl.frekuensi === 'bulanan'
            ? `${freqLabels.bulanan} (${tpl.dayOfMonth === 'last' ? 'Akhir bln' : `Tgl ${tpl.dayOfMonth}`})`
            : freqLabels[tpl.frekuensi] || 'Bulanan';

        return `
          <div class="recurring-card${pausedCls}">
            <div class="recurring-card-top">
              <div class="recurring-title-wrap">
                <div class="recurring-title">
                  <span>${escapeHtml(tpl.deskripsi)}</span>
                  <span class="recurring-freq-pill">🔁 ${escapeHtml(freqText)}</span>
                </div>
                <div class="recurring-meta">
                  <span>${escapeHtml(tpl.kategori)}</span>
                  <span class="tx-method-chip">${escapeHtml(tpl.metode_bayar)}</span>
                </div>
              </div>
              <div class="recurring-amount mono ${amtCls}">${sign} ${escapeHtml(formatRupiah(tpl.nominal))}</div>
            </div>

            <div class="recurring-card-bottom">
              <span class="recurring-due mono">Berikutnya: <strong>${escapeHtml(formatDateID(tpl.nextDueDate))}</strong></span>
              <div class="recurring-actions">
                <label class="shinobi-switch" title="${tpl.active ? 'Aktif — klik untuk nonaktifkan' : 'Nonaktif — klik untuk aktifkan'}">
                  <input type="checkbox" class="rec-toggle-active" data-id="${escapeHtml(tpl.id)}" ${tpl.active ? 'checked' : ''} />
                  <span class="shinobi-slider"></span>
                </label>
                <button type="button" class="btn btn-secondary btn-sm btn-rec-now" data-id="${escapeHtml(tpl.id)}">Catat Sekarang</button>
                <button type="button" class="btn btn-ghost btn-sm btn-rec-edit" data-id="${escapeHtml(tpl.id)}">Edit</button>
                <button type="button" class="btn-delete btn-rec-del" data-id="${escapeHtml(tpl.id)}" title="Hapus">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // --- Budget HP Bars ---
  function getCurrentMonthSpentByCategory() {
    const currentMonth = getTodayISO().slice(0, 7);
    const spent = {};
    transactions.forEach((tx) => {
      if (tx.tipe === 'pengeluaran' && tx.tanggal.startsWith(currentMonth)) {
        spent[tx.kategori] = (spent[tx.kategori] || 0) + tx.nominal;
      }
    });
    return spent;
  }

  function updateHeroBudgetGauge(spentByCat) {
    if (!el.budgetGaugeCircle || !el.budgetGaugePct || !el.budgetGaugeLabel) return;
    const totalLimit = Object.values(budgets).reduce((s, v) => s + (Number(v) || 0), 0);
    const circ = 2 * Math.PI * 48;

    let pct = 100;
    let label = 'BUDGET AMAN';
    let stateCls = '';

    if (totalLimit > 0) {
      const totalSpent = EXPENSE_CATEGORIES.reduce(
        (s, cat) => s + (Number(budgets[cat]) > 0 ? spentByCat[cat] || 0 : 0),
        0
      );
      const remaining = totalLimit - totalSpent;
      pct = Math.max(0, Math.min(100, Math.round((remaining / totalLimit) * 100)));
      if (remaining < 0) {
        label = 'OVER BUDGET';
        stateCls = 'gauge-critical';
      } else if (pct < 20) {
        label = 'KRITIS';
        stateCls = 'gauge-critical';
      } else if (pct <= 50) {
        label = 'WASPADA';
        stateCls = 'gauge-warn';
      } else {
        label = 'BUDGET AMAN';
      }
    } else {
      const monthKey = getTodayISO().slice(0, 7);
      const monthStats = computeFinancialStats(
        transactions.filter((tx) => tx.tanggal.startsWith(monthKey))
      );
      if (monthStats.totalMasuk > 0) {
        pct = Math.max(0, Math.min(100, Math.round((monthStats.saldo / monthStats.totalMasuk) * 100)));
        if (monthStats.saldo < 0) {
          label = 'DEFISIT';
          stateCls = 'gauge-critical';
        } else if (pct <= 25) {
          label = 'HEMAT';
          stateCls = 'gauge-warn';
        } else {
          label = 'ARUS AMAN';
        }
      } else {
        pct = 100;
        label = 'SIAP CATAT';
      }
    }

    el.budgetGaugePct.textContent = `${pct}%`;
    el.budgetGaugeLabel.textContent = label;
    el.budgetGaugeCircle.setAttribute('class', `gauge-fg ${stateCls}`.trim());
    el.budgetGaugeCircle.style.strokeDasharray = `${circ.toFixed(2)}`;
    el.budgetGaugeCircle.style.strokeDashoffset = `${(circ * (1 - pct / 100)).toFixed(2)}`;
  }

  function renderBudgetHpBars() {
    const spentByCat = getCurrentMonthSpentByCategory();
    updateHeroBudgetGauge(spentByCat);
    const activeCats = EXPENSE_CATEGORIES.filter((cat) => Number(budgets[cat]) > 0);

    if (activeCats.length === 0) {
      el.budgetHpList.innerHTML = `
        <div class="empty-state" style="padding: 18px 10px;">
          <p>Belum ada budget kategori.</p>
          <span>Klik "⚙ Atur" untuk mengaktifkan HP Bar bulananmu.</span>
        </div>
      `;
      return;
    }

    el.budgetHpList.innerHTML = activeCats
      .map((cat) => {
        const limit = Number(budgets[cat]) || 0;
        const spent = spentByCat[cat] || 0;
        const remaining = limit - spent;
        const hpPct = Math.max(0, Math.min(100, Math.round((remaining / limit) * 100)));

        let stateClass = 'hp-safe';
        let statusText = `${hpPct}% HP`;
        if (remaining < 0) {
          stateClass = 'hp-critical';
          statusText = 'OVER!';
        } else if (hpPct < 20) {
          stateClass = 'hp-critical';
          statusText = `${hpPct}% HP`;
        } else if (hpPct <= 50) {
          stateClass = 'hp-warn';
          statusText = `${hpPct}% HP`;
        }

        const cardCrit = stateClass === 'hp-critical' ? ' hp-card-critical' : '';
        return `
          <div class="budget-hp-row${cardCrit}">
            <div class="budget-hp-line">
              <span class="budget-cat-name">${escapeHtml(cat)}</span>
              <div class="hp-bar-track" aria-hidden="true">
                <div class="hp-bar-fill ${stateClass}" style="width: ${hpPct}%;"></div>
              </div>
              <span class="budget-hp-pct ${stateClass}">${statusText}</span>
            </div>
            <div class="budget-hp-sub mono">
              <span>Sisa ${escapeHtml(formatRupiah(remaining))}</span>
              <span>/ ${escapeHtml(formatRupiah(limit))}</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function openBudgetModal() {
    el.budgetInputsWrap.innerHTML = EXPENSE_CATEGORIES.map((cat) => {
      const val = Number(budgets[cat]) || '';
      return `
        <div class="field">
          <label>${escapeHtml(cat)}</label>
          <input
            type="number"
            min="0"
            step="10000"
            data-budget-cat="${escapeHtml(cat)}"
            value="${val}"
            placeholder="0 (bebas)"
          />
        </div>
      `;
    }).join('');
    el.budgetModal.classList.remove('hidden');
  }

  function closeBudgetModal() {
    el.budgetModal.classList.add('hidden');
  }

  function fillDefaultBudgetInputs() {
    const defaults = {
      'Makanan & Minuman': 800000,
      Transportasi: 300000,
      'Kuliah/Pendidikan': 400000,
      Hiburan: 250000,
      Utilitas: 350000,
      Lainnya: 300000,
    };
    el.budgetInputsWrap.querySelectorAll('input[data-budget-cat]').forEach((inp) => {
      const cat = inp.dataset.budgetCat;
      if (defaults[cat]) inp.value = defaults[cat];
    });
  }

  function handleSaveBudgets(e) {
    e.preventDefault();
    const next = {};
    el.budgetInputsWrap.querySelectorAll('input[data-budget-cat]').forEach((inp) => {
      const cat = inp.dataset.budgetCat;
      const val = Math.max(0, Math.round(Number(inp.value) || 0));
      if (val > 0) next[cat] = val;
    });
    budgets = next;
    saveJsonStorage(STORAGE_KEYS.BUDGETS, budgets);
    closeBudgetModal();
    renderAll();
    showToast('Budget kategori (HP Bar) disimpan!', 'success');
  }

  // --- Misi Harian & Mingguan (+EXP) ---
  function getISOWeekKey(isoDate) {
    const d = new Date(`${isoDate}T00:00:00`);
    const dayNum = d.getDay() || 7;
    d.setDate(d.getDate() + 4 - dayNum);
    const yearStart = new Date(d.getFullYear(), 0, 1);
    const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
    return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  function getWeekDateRange(isoDate) {
    const d = new Date(`${isoDate}T00:00:00`);
    const day = d.getDay() || 7;
    const monday = new Date(d);
    monday.setDate(d.getDate() - (day - 1));
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const toISO = (dt) => {
      const offset = dt.getTimezoneOffset() * 60000;
      return new Date(dt.getTime() - offset).toISOString().slice(0, 10);
    };
    return { start: toISO(monday), end: toISO(sunday) };
  }

  function evaluateMissions() {
    const today = getTodayISO();
    const weekKey = getISOWeekKey(today);
    const { start: weekStart, end: weekEnd } = getWeekDateRange(today);

    const todayTxCount = transactions.filter((t) => t.tanggal === today).length;
    const weekTxs = transactions.filter((t) => t.tanggal >= weekStart && t.tanggal <= weekEnd);
    const weekTxCount = weekTxs.length;

    // 3 days without Hiburan / coffee
    const last3Days = new Set([today, shiftISODate(today, -1), shiftISODate(today, -2)]);
    const hasTemptation = transactions.some((t) => {
      if (!last3Days.has(t.tanggal) || t.tipe !== 'pengeluaran') return false;
      const isHiburan = t.kategori === 'Hiburan';
      const isCoffee = /\b(kopi|coffee|boba|latte|espresso|matcha)\b/i.test(t.deskripsi || '');
      return isHiburan || isCoffee;
    });
    const noTemptationDone = transactions.length > 0 && !hasTemptation;

    // Weekly spending below weekly budget proportion
    const totalMonthlyBudget = Object.values(budgets).reduce((s, v) => s + (Number(v) || 0), 0);
    const weeklyBudget = Math.round(totalMonthlyBudget / 4);
    const weekSpent = weekTxs
      .filter((t) => t.tipe === 'pengeluaran')
      .reduce((s, t) => s + t.nominal, 0);
    const underBudgetDone = totalMonthlyBudget > 0 && weekTxCount > 0 && weekSpent <= weeklyBudget;

    return [
      {
        id: 'daily_log_1',
        period: 'HARIAN',
        periodKey: today,
        title: 'Catat 1 transaksi hari ini',
        desc: 'Jaga konsistensi catatan keuanganmu setiap hari.',
        exp: 15,
        current: Math.min(1, todayTxCount),
        target: 1,
        progressLabel: `${Math.min(1, todayTxCount)} / 1 transaksi`,
        completed: todayTxCount >= 1,
      },
      {
        id: 'daily_no_hiburan_3d',
        period: 'HARIAN',
        periodKey: today,
        title: '3 hari tanpa Hiburan / jajan kopi',
        desc: 'Tahan godaan jajan kopi & kategori Hiburan selama 3 hari terakhir.',
        exp: 50,
        current: noTemptationDone ? 3 : 0,
        target: 3,
        progressLabel: noTemptationDone ? '3 / 3 hari bersih' : 'Terdeteksi Hiburan/kopi atau belum ada data',
        completed: noTemptationDone,
      },
      {
        id: 'weekly_log_5',
        period: 'MINGGUAN',
        periodKey: weekKey,
        title: 'Catat 5 transaksi minggu ini',
        desc: 'Catat minimal 5 aktivitas pemasukan atau pengeluaran pekan ini.',
        exp: 40,
        current: Math.min(5, weekTxCount),
        target: 5,
        progressLabel: `${Math.min(5, weekTxCount)} / 5 transaksi`,
        completed: weekTxCount >= 5,
      },
      {
        id: 'weekly_under_budget',
        period: 'MINGGUAN',
        periodKey: weekKey,
        title: 'Pengeluaran minggu ini di bawah budget',
        desc:
          totalMonthlyBudget > 0
            ? `Batas mingguan: ${formatRupiah(weeklyBudget)} (Terpakai: ${formatRupiah(weekSpent)})`
            : 'Atur minimal 1 budget kategori untuk mengaktifkan misi ini.',
        exp: 60,
        current: underBudgetDone ? 1 : 0,
        target: 1,
        progressLabel: underBudgetDone ? 'Terkendali ✓' : totalMonthlyBudget > 0 ? 'Belum memenuhi' : 'Budget belum diatur',
        completed: underBudgetDone,
      },
    ];
  }

  function renderMissions() {
    const missions = evaluateMissions();
    el.missionsList.innerHTML = missions
      .map((m) => {
        const claimKey = `${m.id}:${m.periodKey}`;
        const isClaimed = Boolean(missionClaims[claimKey]);
        const pct = Math.min(100, Math.round((m.current / m.target) * 100));

        let btnHtml = `<button type="button" class="btn btn-ghost btn-sm" disabled>Belum Selesai</button>`;
        if (isClaimed) {
          btnHtml = `<button type="button" class="btn btn-ghost btn-sm" disabled>Diklaim ✓</button>`;
        } else if (m.completed) {
          btnHtml = `<button type="button" class="btn btn-primary btn-sm btn-claim-mission" data-claim-key="${escapeHtml(
            claimKey
          )}" data-exp="${m.exp}" data-title="${escapeHtml(m.title)}">Klaim EXP</button>`;
        }

        return `
          <div class="mission-card">
            <div class="mission-tags">
              <span class="mission-period-tag">${m.period}</span>
              <span class="mission-exp-tag">+${m.exp} EXP</span>
            </div>
            <div class="mission-title">${escapeHtml(m.title)}</div>
            <div class="hp-bar-track" aria-hidden="true">
              <div class="hp-bar-fill hp-safe" style="width: ${pct}%;"></div>
            </div>
            <div class="mission-progress-text mono">${escapeHtml(m.progressLabel)}</div>
            ${btnHtml}
          </div>
        `;
      })
      .join('');
  }

  function claimMissionExp(claimKey, expAmount, title) {
    if (!claimKey || missionClaims[claimKey]) return;
    missionClaims[claimKey] = expAmount;
    saveJsonStorage(STORAGE_KEYS.MISSION_CLAIMS, missionClaims);
    renderMissions();
    renderShinobiRank();
    showToast(`⚡ +${expAmount} EXP diklaim dari "${title}"!`, 'success');
  }

  // --- Target Tabungan Misi (Rank D - S) ---
  function getSavingsRankInfo(target) {
    if (target < 200000) return { rank: 'D', exp: 25 };
    if (target <= 500000) return { rank: 'C', exp: 45 };
    if (target <= 2000000) return { rank: 'B', exp: 80 };
    if (target <= 5000000) return { rank: 'A', exp: 130 };
    return { rank: 'S', exp: 200 };
  }

  function handleAddSavingsMission(e) {
    e.preventDefault();
    const title = el.savingsTitle.value.trim();
    const target = Math.max(1000, Math.round(Number(el.savingsTarget.value) || 0));
    if (!title || target <= 0) return;

    savingsMissions.unshift({
      id: generateId(),
      title,
      target,
      current: 0,
    });
    saveJsonStorage(STORAGE_KEYS.SAVINGS_MISSIONS, savingsMissions);
    el.savingsTitle.value = '';
    el.savingsTarget.value = '';
    renderSavingsMissions();
    renderShinobiRank();
    const info = getSavingsRankInfo(target);
    showToast(`Misi Rank ${info.rank} "${title}" dibuat!`, 'success');
  }

  function handleSavingsListClick(e) {
    const addBtn = e.target.closest('.btn-add-savings');
    if (addBtn) {
      const id = addBtn.dataset.id;
      const card = addBtn.closest('.savings-card');
      const input = card?.querySelector('.savings-add-input');
      const amount = Math.round(Number(input?.value) || 0);
      if (amount <= 0) {
        showToast('Masukkan nominal tabungan yang valid.', 'error');
        return;
      }
      const mission = savingsMissions.find((m) => m.id === id);
      if (!mission) return;

      const wasDone = mission.current >= mission.target;
      mission.current = Math.min(mission.target, mission.current + amount);
      saveJsonStorage(STORAGE_KEYS.SAVINGS_MISSIONS, savingsMissions);
      renderSavingsMissions();
      renderShinobiRank();

      if (!wasDone && mission.current >= mission.target) {
        const info = getSavingsRankInfo(mission.target);
        showToast(`🏆 Misi Rank ${info.rank} "${mission.title}" selesai! +${info.exp} EXP!`, 'success');
      } else {
        showToast(`Tabungan "${mission.title}" bertambah ${formatRupiah(amount)}.`, 'success');
      }
      return;
    }

    const delBtn = e.target.closest('.btn-del-savings');
    if (delBtn) {
      const id = delBtn.dataset.id;
      if (id && confirm('Hapus target tabungan ini?')) {
        savingsMissions = savingsMissions.filter((m) => m.id !== id);
        saveJsonStorage(STORAGE_KEYS.SAVINGS_MISSIONS, savingsMissions);
        renderSavingsMissions();
        renderShinobiRank();
      }
    }
  }

  function renderSavingsMissions() {
    if (!Array.isArray(savingsMissions) || savingsMissions.length === 0) {
      el.savingsList.innerHTML = `
        <div class="empty-state" style="padding: 20px 10px;">
          <p>Belum ada target tabungan.</p>
          <span>Buat target di atas untuk memulai misi Rank D–S!</span>
        </div>
      `;
      return;
    }

    el.savingsList.innerHTML = savingsMissions
      .map((m) => {
        const info = getSavingsRankInfo(m.target);
        const pct = Math.min(100, Math.round((m.current / m.target) * 100));
        const isDone = m.current >= m.target;

        return `
          <div class="savings-card">
            <div class="savings-top">
              <div>
                <div class="mission-tags">
                  <span class="mission-rank-badge mrank-${info.rank}">RANK ${info.rank}</span>
                  <span class="mission-exp-tag">+${info.exp} EXP</span>
                </div>
                <div class="savings-title">${escapeHtml(m.title)}</div>
              </div>
              <button type="button" class="btn-delete btn-del-savings" data-id="${escapeHtml(m.id)}" title="Hapus target">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                </svg>
              </button>
            </div>
            <div class="hp-bar-track" aria-hidden="true">
              <div class="hp-bar-fill hp-safe" style="width: ${pct}%;"></div>
            </div>
            <div class="mission-footer">
              <span class="mission-progress-text mono">${escapeHtml(formatRupiah(m.current))} / ${escapeHtml(
          formatRupiah(m.target)
        )} (${pct}%)</span>
              ${
                isDone
                  ? `<span class="savings-complete-pill">SELESAI ✓ (+${info.exp} EXP)</span>`
                  : `<div class="savings-actions-row">
                      <input type="number" class="savings-add-input" min="1000" step="5000" placeholder="+ Nominal" />
                      <button type="button" class="btn btn-secondary btn-sm btn-add-savings" data-id="${escapeHtml(
                        m.id
                      )}">+ Nabung</button>
                    </div>`
              }
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderSummary() {
    let income = 0;
    let expense = 0;

    transactions.forEach((tx) => {
      if (tx.tipe === 'pemasukan') {
        income += tx.nominal;
      } else {
        expense += tx.nominal;
      }
    });

    const net = income - expense;
    el.totalIncome.textContent = formatRupiah(income);
    el.totalExpense.textContent = formatRupiah(expense);
    el.netBalance.textContent = formatRupiah(net);
    el.netBalance.classList.toggle('text-expense', net < 0);
    el.netBalance.classList.toggle('text-income', net > 0);
    el.txCountBadge.textContent = `${transactions.length} transaksi`;
  }

  function getCategoryVisual(kategori) {
    const map = {
      'Makanan & Minuman': { icon: '🍜', cls: 'cat-food' },
      Transportasi: { icon: '⚡', cls: 'cat-transport' },
      'Kuliah/Pendidikan': { icon: '📚', cls: 'cat-edu' },
      Hiburan: { icon: '🎮', cls: 'cat-fun' },
      Utilitas: { icon: '💡', cls: 'cat-util' },
      Pendapatan: { icon: '💰', cls: 'cat-income' },
      Lainnya: { icon: '📦', cls: 'cat-other' },
    };
    return map[kategori] || map.Lainnya;
  }

  function formatGroupDateHeader(isoDate) {
    const today = getTodayISO();
    const yesterday = shiftISODate(today, -1);
    if (isoDate === today) return 'Hari Ini';
    if (isoDate === yesterday) return 'Kemarin';
    if (!isValidDateISO(isoDate)) return isoDate;

    const dateObj = new Date(`${isoDate}T00:00:00`);
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(dateObj);
  }

  function buildTxCardHtml(tx, includeDelete = true) {
    const isIncome = tx.tipe === 'pemasukan';
    const sign = isIncome ? '+' : '-';
    const amountClass = isIncome ? 'text-income' : 'text-expense';
    const visual = getCategoryVisual(tx.kategori);
    const highlightClass = tx.id === lastAddedId ? ' tx-new-highlight' : '';
    const recurringBadge = tx.isRecurring
      ? '<span class="recurring-badge">🔁 Rutin</span>'
      : '';

    return `
      <article class="tx-card${highlightClass}">
        <div class="tx-card-left">
          <div class="tx-cat-icon ${visual.cls}" aria-hidden="true">${visual.icon}</div>
          <div class="tx-info">
            <div class="tx-desc">${escapeHtml(tx.deskripsi)} ${recurringBadge}</div>
            <div class="tx-meta">
              <span>${escapeHtml(tx.kategori)}</span>
              <span class="tx-method-chip">${escapeHtml(tx.metode_bayar)}</span>
              <span class="mono">${escapeHtml(formatDateID(tx.tanggal))}</span>
            </div>
          </div>
        </div>
        <div class="tx-card-right">
          <div class="tx-amount mono ${amountClass}">${sign} ${escapeHtml(formatRupiah(tx.nominal))}</div>
          ${
            includeDelete
              ? `<button type="button" class="btn-delete" data-id="${escapeHtml(tx.id)}" title="Hapus transaksi" aria-label="Hapus transaksi">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    <path d="M10 11v6M14 11v6" />
                    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                  </svg>
                </button>`
              : ''
          }
        </div>
      </article>
    `;
  }

  function renderHomeRecentTransactions() {
    const sorted = [...transactions]
      .sort((a, b) => {
        if (b.tanggal !== a.tanggal) return b.tanggal.localeCompare(a.tanggal);
        return (b.createdAt || 0) - (a.createdAt || 0);
      })
      .slice(0, 5);

    if (sorted.length === 0) {
      el.homeRecentList.innerHTML =
        '<div class="empty-state"><p>Belum ada transaksi.</p><span>Klik "+ TRANSAKSI" untuk mulai mencatat.</span></div>';
      return;
    }

    el.homeRecentList.innerHTML = sorted
      .map((tx) => {
        const isIncome = tx.tipe === 'pemasukan';
        const sign = isIncome ? '+' : '-';
        const amountClass = isIncome ? 'text-income' : 'text-expense';
        const visual = getCategoryVisual(tx.kategori);
        const rutinMark = tx.isRecurring ? ' <span class="recurring-badge">🔁 Rutin</span>' : '';
        return `
          <div class="recent-tx-row">
            <div class="recent-tx-icon ${visual.cls}" aria-hidden="true">${visual.icon}</div>
            <div class="recent-tx-name" title="${escapeHtml(tx.deskripsi)}">${escapeHtml(tx.deskripsi)}${rutinMark}</div>
            <div class="recent-tx-date mono">${escapeHtml(formatDateID(tx.tanggal))}</div>
            <div class="recent-tx-amt mono ${amountClass}">${sign} ${escapeHtml(formatRupiah(tx.nominal))}</div>
          </div>
        `;
      })
      .join('');
  }

  function renderTransactions() {
    const query = el.searchInput.value.trim().toLowerCase();
    const catFilter = el.filterKategori.value;
    const typeFilter = el.filterTipe.value;

    const sorted = [...transactions].sort((a, b) => {
      if (b.tanggal !== a.tanggal) return b.tanggal.localeCompare(a.tanggal);
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    const filtered = sorted.filter((tx) => {
      if (catFilter !== 'all' && tx.kategori !== catFilter) return false;
      if (typeFilter !== 'all' && tx.tipe !== typeFilter) return false;
      if (query) {
        const hay = `${tx.deskripsi} ${tx.metode_bayar} ${tx.kategori}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    el.filteredCountText.textContent =
      filtered.length === transactions.length
        ? `Menampilkan ${filtered.length} transaksi`
        : `Menampilkan ${filtered.length} dari ${transactions.length} transaksi`;

    if (filtered.length === 0) {
      el.txHistoryList.innerHTML = '';
      el.emptyState.classList.remove('hidden');
      return;
    }

    el.emptyState.classList.add('hidden');

    const groups = new Map();
    filtered.forEach((tx) => {
      const key = tx.tanggal || 'Lainnya';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(tx);
    });

    const sectionsHtml = [];
    groups.forEach((items, dateKey) => {
      const cardsHtml = items.map((tx) => buildTxCardHtml(tx, true)).join('');
      sectionsHtml.push(`
        <div class="tx-date-group">
          <div class="tx-date-header">
            <span>${escapeHtml(formatGroupDateHeader(dateKey))}</span>
            <span class="tx-date-count">${items.length} transaksi</span>
          </div>
          ${cardsHtml}
        </div>
      `);
    });

    el.txHistoryList.innerHTML = sectionsHtml.join('');
  }

  // --- HTML5 Canvas Charts ---
  function setupHiDPICanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(120, Math.floor(rect.width));
    const height = Math.max(120, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function renderCharts() {
    if (currentChartMode === 'donut') {
      renderCategoryDonutChart();
    } else {
      renderIncomeExpenseAreaChart();
    }
  }

  function renderCategoryDonutChart() {
    const canvas = el.donutChartCanvas;
    if (!canvas) return;
    const { ctx, width, height } = setupHiDPICanvas(canvas);
    ctx.clearRect(0, 0, width, height);
    donutHitboxes = [];

    const currentMonth = getTodayISO().slice(0, 7);
    const monthExpenses = transactions.filter(
      (tx) => tx.tipe === 'pengeluaran' && tx.tanggal.startsWith(currentMonth)
    );

    const byCat = {};
    let total = 0;
    monthExpenses.forEach((tx) => {
      byCat[tx.kategori] = (byCat[tx.kategori] || 0) + tx.nominal;
      total += tx.nominal;
    });

    const palette = ['#38bdf8', '#f59e0b', '#a78bfa', '#ef4444', '#22c55e', '#f472b6', '#94a3b8'];
    const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);

    const cx = width / 2;
    const cy = height / 2;
    const outerR = Math.min(width, height) / 2 - 8;
    const innerR = outerR * 0.6;

    if (total === 0 || entries.length === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
      ctx.fillStyle = 'rgba(30, 58, 95, 0.45)';
      ctx.fill();

      ctx.fillStyle = '#b8c7dc';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Belum ada data', cx, cy);

      el.donutLegend.innerHTML =
        '<div class="panel-subtitle">Belum ada pengeluaran tercatat di bulan ini.</div>';
      return;
    }

    let startAngle = -Math.PI / 2;
    entries.forEach(([cat, val], idx) => {
      const sliceAngle = (val / total) * Math.PI * 2;
      const endAngle = startAngle + sliceAngle;
      const color = palette[idx % palette.length];

      ctx.beginPath();
      ctx.arc(cx, cy, outerR, startAngle, endAngle);
      ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      donutHitboxes.push({
        cx,
        cy,
        innerR,
        outerR,
        startAngle,
        endAngle,
        label: cat,
        value: val,
        pct: Math.round((val / total) * 100),
      });

      startAngle = endAngle;
    });

    // Center label
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Bulan Ini', cx, cy - 10);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px "Fredoka", sans-serif';
    ctx.fillText(formatCompactRupiah(total), cx, cy + 9);

    el.donutLegend.innerHTML = entries
      .slice(0, 5)
      .map(([cat, val], idx) => {
        const pct = Math.round((val / total) * 100);
        const color = palette[idx % palette.length];
        return `
          <div class="legend-row">
            <div class="legend-left">
              <span class="legend-dot" style="background:${color}"></span>
              <span class="legend-label">${escapeHtml(cat)}</span>
            </div>
            <span class="legend-pct mono">${escapeHtml(formatCompactRupiah(val))} (${pct}%)</span>
          </div>
        `;
      })
      .join('');
  }

  function renderIncomeExpenseAreaChart() {
    const canvas = el.barChartCanvas;
    if (!canvas) return;
    const { ctx, width, height } = setupHiDPICanvas(canvas);
    ctx.clearRect(0, 0, width, height);
    areaHitboxes = [];

    const allStats = computeFinancialStats(transactions);
    if (el.barLegend) {
      el.barLegend.innerHTML = `
        <span class="bar-legend-item">
          <span class="legend-dot" style="background:#22c55e"></span>
          Pemasukan: <strong class="mono text-income">${escapeHtml(formatRupiah(allStats.totalMasuk))}</strong>
        </span>
        <span class="bar-legend-item">
          <span class="legend-dot" style="background:#ef4444"></span>
          Pengeluaran: <strong class="mono text-expense">${escapeHtml(formatRupiah(allStats.totalKeluar))}</strong>
        </span>
      `;
    }

    // Group transactions chronologically by date (or last 7 active/recent dates)
    const byDate = new Map();
    const sortedAsc = [...transactions].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
    sortedAsc.forEach((tx) => {
      if (!isValidDateISO(tx.tanggal)) return;
      if (!byDate.has(tx.tanggal)) {
        byDate.set(tx.tanggal, { income: 0, expense: 0 });
      }
      const bucket = byDate.get(tx.tanggal);
      if (tx.tipe === 'pemasukan') bucket.income += tx.nominal;
      else bucket.expense += tx.nominal;
    });

    let dates = Array.from(byDate.keys()).slice(-8);
    if (dates.length === 0) {
      const today = getTodayISO();
      dates = [shiftISODate(today, -3), shiftISODate(today, -2), shiftISODate(today, -1), today];
      dates.forEach((d) => byDate.set(d, { income: 0, expense: 0 }));
    } else if (dates.length === 1) {
      const d = dates[0];
      const prev = shiftISODate(d, -1);
      byDate.set(prev, { income: 0, expense: 0 });
      dates = [prev, d];
    }

    const points = dates.map((d) => ({
      date: d,
      label: d.slice(8, 10) + '/' + d.slice(5, 7),
      income: byDate.get(d)?.income || 0,
      expense: byDate.get(d)?.expense || 0,
    }));

    const maxVal = Math.max(
      1000,
      ...points.map((p) => Math.max(p.income, p.expense))
    );

    const padTop = 20;
    const padBottom = 30;
    const padLeft = 48;
    const padRight = 16;
    const plotW = Math.max(40, width - padLeft - padRight);
    const plotH = Math.max(40, height - padTop - padBottom);

    // Gridlines + Y-axis labels
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#b8c7dc';
    ctx.font = '500 10px "Fredoka", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= 3; i++) {
      const ratio = i / 3;
      const y = padTop + plotH * ratio;
      const val = maxVal * (1 - ratio);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();
      ctx.fillText(formatShortNumber(val), padLeft - 7, y);
    }

    const stepX = points.length > 1 ? plotW / (points.length - 1) : plotW;
    const coords = points.map((p, i) => ({
      ...p,
      x: padLeft + i * stepX,
      yInc: padTop + plotH - (p.income / maxVal) * plotH,
      yExp: padTop + plotH - (p.expense / maxVal) * plotH,
    }));

    const drawAreaSeries = (keyY, strokeColor, fillTop, fillBottom) => {
      const grad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
      grad.addColorStop(0, fillTop);
      grad.addColorStop(1, fillBottom);

      ctx.beginPath();
      ctx.moveTo(coords[0].x, padTop + plotH);
      coords.forEach((pt) => ctx.lineTo(pt.x, pt[keyY]));
      ctx.lineTo(coords[coords.length - 1].x, padTop + plotH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      coords.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt[keyY]);
        else ctx.lineTo(pt.x, pt[keyY]);
      });
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = strokeColor;
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.shadowBlur = 0;

      coords.forEach((pt) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt[keyY], 3.5, 0, Math.PI * 2);
        ctx.fillStyle = strokeColor;
        ctx.fill();
        ctx.strokeStyle = '#071020';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    };

    drawAreaSeries('yInc', '#22c55e', 'rgba(34, 197, 94, 0.34)', 'rgba(34, 197, 94, 0.02)');
    drawAreaSeries('yExp', '#ef4444', 'rgba(239, 68, 68, 0.32)', 'rgba(239, 68, 68, 0.02)');

    // X-axis labels
    ctx.fillStyle = '#b8c7dc';
    ctx.font = '600 10px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    coords.forEach((pt) => {
      ctx.fillText(pt.label, pt.x, padTop + plotH + 8);
      areaHitboxes.push(pt);
    });
  }

  function formatShortNumber(val) {
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}jt`;
    if (val >= 1000) return `${Math.round(val / 1000)}rb`;
    return `${Math.round(val)}`;
  }

  function handleDonutHover(e) {
    const rect = el.donutChartCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (const seg of donutHitboxes) {
      const dx = x - seg.cx;
      const dy = y - seg.cy;
      const dist = Math.hypot(dx, dy);
      if (dist < seg.innerR || dist > seg.outerR) continue;

      let angle = Math.atan2(dy, dx);
      if (angle < -Math.PI / 2) angle += Math.PI * 2;
      if (angle >= seg.startAngle && angle <= seg.endAngle) {
        showChartTooltip(
          e.clientX,
          e.clientY,
          `<strong>${escapeHtml(seg.label)}</strong><br/>${escapeHtml(formatRupiah(seg.value))} (${seg.pct}%)`
        );
        return;
      }
    }
    hideChartTooltip();
  }

  function handleAreaHover(e) {
    const rect = el.barChartCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;

    let nearest = null;
    let bestDist = 28;
    for (const pt of areaHitboxes) {
      const dist = Math.abs(x - pt.x);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = pt;
      }
    }

    if (nearest) {
      showChartTooltip(
        e.clientX,
        e.clientY,
        `<strong>${escapeHtml(formatDateID(nearest.date))}</strong><br/>
         <span style="color:#4ade80">Masuk: ${escapeHtml(formatRupiah(nearest.income))}</span><br/>
         <span style="color:#f87171">Keluar: ${escapeHtml(formatRupiah(nearest.expense))}</span>`
      );
      return;
    }
    hideChartTooltip();
  }

  function showChartTooltip(clientX, clientY, html) {
    el.chartTooltip.innerHTML = html;
    el.chartTooltip.classList.remove('hidden');
    el.chartTooltip.style.left = `${Math.min(window.innerWidth - 190, clientX + 12)}px`;
    el.chartTooltip.style.top = `${Math.max(12, clientY - 46)}px`;
  }

  function hideChartTooltip() {
    el.chartTooltip.classList.add('hidden');
  }

  function formatCompactRupiah(amount) {
    if (amount >= 1000000) return `Rp ${(amount / 1000000).toFixed(1)}jt`;
    if (amount >= 1000) return `Rp ${Math.round(amount / 1000)}rb`;
    return formatRupiah(amount);
  }

  // --- Micro-Interactions & Visual Feedback ---
  function spawnChidoriRipple(target, event) {
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement('span');
    ripple.className = 'chidori-ripple';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
    target.appendChild(ripple);
    setTimeout(() => ripple.remove(), 500);
  }

  function triggerTransactionFeedback(tx) {
    const isIncome = tx.tipe === 'pemasukan';
    const pulseClass = isIncome ? 'value-pulse-income' : 'value-pulse-expense';
    const targetValueEl = isIncome ? el.totalIncome : el.totalExpense;

    [el.netBalance, targetValueEl].forEach((node) => {
      node.classList.remove('value-pulse-income', 'value-pulse-expense');
      void node.offsetWidth;
      node.classList.add(pulseClass);
    });

    // Spawn subtle Chidori blue spark particles near balance card
    const rect = el.netBalance.getBoundingClientRect();
    const originX = rect.left + Math.min(rect.width * 0.4, 90);
    const originY = rect.top + rect.height / 2;

    for (let i = 0; i < 8; i++) {
      const spark = document.createElement('span');
      spark.className = 'chidori-spark';
      const angle = (Math.PI * 2 * i) / 8 + (Math.random() * 0.4 - 0.2);
      const dist = 28 + Math.random() * 34;
      spark.style.left = `${originX}px`;
      spark.style.top = `${originY}px`;
      spark.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
      spark.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist)}px`);
      document.body.appendChild(spark);
      setTimeout(() => spark.remove(), 580);
    }

    showChidoriSuccessPopup(tx);
  }

  function showChidoriSuccessPopup(tx) {
    clearTimeout(chidoriPopupTimer);
    clearTimeout(chidoriFadeTimer);

    el.chidoriPopupTitle.textContent = '⚡ Berhasil! +10 EXP';
    el.chidoriPopupSub.textContent = `${tx.deskripsi} • ${formatRupiah(tx.nominal)}`;

    // Restart backdrop, card, radial bolts, and shake animations cleanly
    el.chidoriPopup.classList.remove('hidden', 'fade-out');
    const card = el.chidoriPopup.querySelector('.chidori-popup-card');
    if (card) {
      const cloned = card.cloneNode(true);
      card.replaceWith(cloned);
      el.chidoriPopupTitle = cloned.querySelector('#chidoriPopupTitle');
      el.chidoriPopupSub = cloned.querySelector('#chidoriPopupSub');
    }

    const vignette = el.chidoriPopup.querySelector('.chidori-screen-vignette');
    if (vignette) {
      const clonedVig = vignette.cloneNode(true);
      vignette.replaceWith(clonedVig);
    }

    // Spawn 18 radial 360-degree electric spark particles from behind Kakashi
    const burstHost = el.chidoriPopup.querySelector('#chidoriBurstParticles');
    if (burstHost) {
      burstHost.innerHTML = '';
      const count = 18;
      for (let i = 0; i < count; i++) {
        const p = document.createElement('span');
        p.className = 'burst-particle';
        const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.32 - 0.16);
        const dist = 68 + Math.random() * 68;
        p.style.setProperty('--tx', `${Math.round(Math.cos(angle) * dist)}px`);
        p.style.setProperty('--ty', `${Math.round(Math.sin(angle) * dist)}px`);
        p.style.animationDelay = `${Math.round(Math.random() * 90)}ms`;
        burstHost.appendChild(p);
      }
    }

    chidoriFadeTimer = setTimeout(() => {
      el.chidoriPopup.classList.add('fade-out');
    }, 1650);

    chidoriPopupTimer = setTimeout(() => {
      hideChidoriSuccessPopup();
    }, 2000);
  }

  function hideChidoriSuccessPopup() {
    clearTimeout(chidoriPopupTimer);
    clearTimeout(chidoriFadeTimer);
    el.chidoriPopup.classList.add('hidden');
    el.chidoriPopup.classList.remove('fade-out');
  }

  function shiftISODate(isoDate, days) {
    const d = new Date(`${isoDate}T00:00:00`);
    d.setDate(d.getDate() + days);
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 10);
  }

  // --- Utilities ---
  function formatRupiah(amount) {
    const abs = Math.abs(Math.round(amount));
    const formatted = new Intl.NumberFormat('id-ID').format(abs);
    return amount < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
  }

  function formatDateID(isoDate) {
    if (!isValidDateISO(isoDate)) return isoDate;
    const [y, m, d] = isoDate.split('-');
    return `${d}/${m}/${y}`;
  }

  function getTodayISO() {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 10);
  }

  function isValidDateISO(str) {
    return typeof str === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(str);
  }

  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  // --- Asisten Keuangan AI ---

  function computeFinancialStats(list) {
    let totalMasuk = 0;
    let totalKeluar = 0;
    const byCategory = {};

    list.forEach((tx) => {
      if (tx.tipe === 'pemasukan') {
        totalMasuk += tx.nominal;
      } else {
        totalKeluar += tx.nominal;
        byCategory[tx.kategori] = (byCategory[tx.kategori] || 0) + tx.nominal;
      }
    });

    const topCategories = Object.entries(byCategory)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([kategori, nominal]) => ({
        kategori,
        nominal,
        persentase: totalKeluar > 0 ? Math.round((nominal / totalKeluar) * 100) : 0,
      }));

    return {
      totalMasuk,
      totalKeluar,
      saldo: totalMasuk - totalKeluar,
      topCategories,
    };
  }

  async function handleRunAnalysis() {
    const apiKey = getApiKey();
    if (!apiKey) {
      showToast('Masukkan Gemini API Key terlebih dahulu di Pengaturan.', 'error');
      openSettingsModal();
      return;
    }

    const range = document.querySelector('input[name="analysisRange"]:checked')?.value || 'month';
    const currentMonth = getTodayISO().slice(0, 7);
    const scopedTx =
      range === 'month'
        ? transactions.filter((tx) => tx.tanggal.startsWith(currentMonth))
        : transactions;

    if (scopedTx.length === 0) {
      showToast(
        range === 'month'
          ? 'Belum ada transaksi di bulan ini untuk dianalisis.'
          : 'Belum ada transaksi untuk dianalisis.',
        'error'
      );
      return;
    }

    const stats = computeFinancialStats(scopedTx);
    const compactTx = scopedTx.map((t) => ({
      tanggal: t.tanggal,
      tipe: t.tipe,
      kategori: t.kategori,
      nominal: t.nominal,
      deskripsi: t.deskripsi,
    }));

    const rasioTabungan =
      stats.totalMasuk > 0 ? Math.round((stats.saldo / stats.totalMasuk) * 100) : 0;

    const prompt = `Kamu adalah perencana keuangan pribadi yang santai namun profesional.
Analisis data transaksi berikut (${range === 'month' ? 'Bulan Ini: ' + currentMonth : 'Semua Transaksi'}).
Ringkasan angka pasti:
- Total Pemasukan: Rp ${stats.totalMasuk}
- Total Pengeluaran: Rp ${stats.totalKeluar}
- Surplus/Defisit: Rp ${stats.saldo}
- Rasio Tabungan: ${rasioTabungan}%
- 3 Kategori Pengeluaran Terbesar: ${JSON.stringify(stats.topCategories)}

Data transaksi ringkas:
${JSON.stringify(compactTx)}

Kembalikan HANYA objek JSON valid (tanpa markdown/tanda bintang) dengan struktur persis:
{
  "ringkasan_teks": "1-2 kalimat evaluasi arus kas yang santai tapi profesional",
  "kategori_terbesar": [
    { "kategori": "nama kategori", "nominal": angka, "persentase": angka_bulat }
  ],
  "pola_waspada": ["poin pola pengeluaran yang perlu diwaspadai (1-3 poin, atau kosong jika aman)"],
  "saran_hemat": ["2-3 saran penghematan realistis berdasarkan transaksi di atas"]
}`;

    setButtonLoading(el.btnRunAnalysis, el.analysisSpinner, true, 'Menganalisis...', 'Analisis AI');
    try {
      const result = await callGeminiJson(prompt, apiKey, getGeminiModel(), 0.3);
      renderAnalysisResult(result, stats, rasioTabungan, range);
    } catch (err) {
      console.error('AI Analysis Error:', err);
      showToast(err.message || 'Gagal menjalankan analisis AI.', 'error');
    } finally {
      setButtonLoading(el.btnRunAnalysis, el.analysisSpinner, false, 'Menganalisis...', 'Analisis AI');
    }
  }

  function renderAnalysisResult(result, stats, rasioTabungan, range) {
    const labelRange = range === 'month' ? 'Bulan Ini' : 'Semua Transaksi';
    const summaryText = cleanPlainText(result.ringkasan_teks || 'Analisis arus kas berhasil dibuat.');
    const topCats =
      Array.isArray(result.kategori_terbesar) && result.kategori_terbesar.length > 0
        ? result.kategori_terbesar.slice(0, 3)
        : stats.topCategories;
    const warnings = Array.isArray(result.pola_waspada) ? result.pola_waspada.filter(Boolean) : [];
    const tips = Array.isArray(result.saran_hemat) ? result.saran_hemat.filter(Boolean) : [];

    const selisihClass = stats.saldo >= 0 ? 'text-income' : 'text-expense';

    el.analysisResult.innerHTML = `
      <div class="ai-result-top">
        <span class="ai-result-title">Ringkasan Analisis (${escapeHtml(labelRange)})</span>
        <span class="card-badge">${stats.saldo >= 0 ? 'Surplus' : 'Defisit'}</span>
      </div>
      <p class="ai-summary-text">${escapeHtml(summaryText)}</p>

      <div class="ai-metrics-row">
        <div class="ai-metric-box">
          <span class="ai-metric-label">Total Masuk</span>
          <span class="ai-metric-value mono text-income">${escapeHtml(formatRupiah(stats.totalMasuk))}</span>
        </div>
        <div class="ai-metric-box">
          <span class="ai-metric-label">Total Keluar</span>
          <span class="ai-metric-value mono text-expense">${escapeHtml(formatRupiah(stats.totalKeluar))}</span>
        </div>
        <div class="ai-metric-box">
          <span class="ai-metric-label">Surplus / Defisit</span>
          <span class="ai-metric-value mono ${selisihClass}">${escapeHtml(formatRupiah(stats.saldo))}</span>
        </div>
        <div class="ai-metric-box">
          <span class="ai-metric-label">Rasio Tabungan</span>
          <span class="ai-metric-value mono">${rasioTabungan}%</span>
        </div>
      </div>

      ${
        topCats.length > 0
          ? `
        <div class="ai-section-block">
          <h4>Kategori Pengeluaran Terbesar</h4>
          <div class="ai-cat-list">
            ${topCats
              .map(
                (c) => `
              <div class="ai-cat-item">
                <span>${escapeHtml(cleanPlainText(c.kategori))}</span>
                <span class="mono">${escapeHtml(formatRupiah(Number(c.nominal) || 0))} (${Math.round(Number(c.persentase) || 0)}%)</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
          : ''
      }

      ${
        warnings.length > 0
          ? `
        <div class="ai-section-block">
          <h4>Pola yang Perlu Diwaspadai</h4>
          <ul class="ai-list">
            ${warnings.map((w) => `<li>${escapeHtml(cleanPlainText(w))}</li>`).join('')}
          </ul>
        </div>
      `
          : ''
      }

      ${
        tips.length > 0
          ? `
        <div class="ai-section-block">
          <h4>Saran Penghematan Realistis</h4>
          <ul class="ai-list">
            ${tips.map((t) => `<li>${escapeHtml(cleanPlainText(t))}</li>`).join('')}
          </ul>
        </div>
      `
          : ''
      }
    `;
    el.analysisResult.classList.remove('hidden');
    if (el.kakashiQuote) {
      el.kakashiQuote.textContent =
        stats.saldo >= 0
          ? '"Yo. Arus kasmu masih terkendali dengan baik. Tetap tenang dan jaga konsistensinya."'
          : '"Hmm, pengeluaran lebih besar dari pemasukan. Tidak perlu panik, atur ulang strategi bulan depan."';
    }
  }

  async function handleRunAffordability(e) {
    e.preventDefault();
    const apiKey = getApiKey();
    if (!apiKey) {
      showToast('Masukkan Gemini API Key terlebih dahulu di Pengaturan.', 'error');
      openSettingsModal();
      return;
    }

    const itemName = el.affordItemName.value.trim();
    const itemPrice = Math.round(Number(el.affordItemPrice.value) || 0);
    const priority = el.affordPriority.value;

    if (!itemName || itemPrice <= 0) {
      showToast('Lengkapi nama barang dan harga yang valid.', 'error');
      return;
    }

    const currentMonth = getTodayISO().slice(0, 7);
    const allStats = computeFinancialStats(transactions);
    const monthStats = computeFinancialStats(
      transactions.filter((tx) => tx.tanggal.startsWith(currentMonth))
    );

    const sisaSaldo = allStats.saldo - itemPrice;
    const pctUsed =
      allStats.saldo > 0 ? Math.round((itemPrice / allStats.saldo) * 100) : 100;

    const prompt = `Kamu adalah penasihat keuangan pribadi yang jujur dan logis.
Pengguna berencana membeli:
- Barang/Rencana: "${itemName}"
- Harga: Rp ${itemPrice}
- Sifat: ${priority || 'Tidak ditentukan'}

Kondisi keuangan pengguna saat ini:
- Total Pemasukan Keseluruhan: Rp ${allStats.totalMasuk}
- Total Pengeluaran Keseluruhan: Rp ${allStats.totalKeluar}
- Saldo Bersih Saat Ini: Rp ${allStats.saldo}
- Arus Kas Bulan Ini (${currentMonth}): Masuk Rp ${monthStats.totalMasuk}, Keluar Rp ${monthStats.totalKeluar}, Selisih Rp ${monthStats.saldo}
- 3 Kategori Pengeluaran Terbesar Bulan Ini: ${JSON.stringify(monthStats.topCategories)}
- Estimasi Sisa Saldo jika dibeli: Rp ${sisaSaldo} (${pctUsed}% dari saldo bersih saat ini)

Berikan penilaian jujur dalam format JSON valid (tanpa markdown/tanda bintang):
{
  "status": "AMAN" atau "PERTIMBANGKAN" atau "TUNDA DULU",
  "alasan": "penjelasan singkat dan logis berdasarkan arus kas bulan ini dan sisa saldo",
  "saran_alternatif": ["2-3 saran alternatif praktis jika status bukan AMAN, atau array kosong jika AMAN"]
}`;

    setButtonLoading(
      el.btnRunAfford,
      el.affordSpinner,
      true,
      'Mengecek...',
      'Cek Apakah Terjangkau?'
    );
    try {
      const result = await callGeminiJson(prompt, apiKey, getGeminiModel(), 0.2);
      renderAffordabilityResult(result, {
        itemName,
        itemPrice,
        saldoSaatIni: allStats.saldo,
        sisaSaldo,
        pctUsed,
      });
    } catch (err) {
      console.error('AI Affordability Error:', err);
      showToast(err.message || 'Gagal mengecek kemampuan beli.', 'error');
    } finally {
      setButtonLoading(
        el.btnRunAfford,
        el.affordSpinner,
        false,
        'Mengecek...',
        'Cek Apakah Terjangkau?'
      );
    }
  }

  function renderAffordabilityResult(result, ctx) {
    const rawStatus = cleanPlainText(result.status || 'PERTIMBANGKAN').toUpperCase();
    let statusLabel = 'PERTIMBANGKAN';
    let statusClass = 'status-warn';

    if (rawStatus.includes('AMAN')) {
      statusLabel = 'AMAN';
      statusClass = 'status-safe';
    } else if (rawStatus.includes('TUNDA')) {
      statusLabel = 'TUNDA DULU';
      statusClass = 'status-danger';
    }

    const reason = cleanPlainText(result.alasan || '');
    const alternatives = Array.isArray(result.saran_alternatif)
      ? result.saran_alternatif.filter(Boolean)
      : [];

    const sisaClass = ctx.sisaSaldo >= 0 ? 'text-income' : 'text-expense';

    el.affordResult.innerHTML = `
      <div class="ai-result-top">
        <span class="ai-result-title">Evaluasi: ${escapeHtml(ctx.itemName)} (${escapeHtml(formatRupiah(ctx.itemPrice))})</span>
        <span class="status-badge ${statusClass}">${statusLabel}</span>
      </div>

      <div class="ai-metrics-row">
        <div class="ai-metric-box">
          <span class="ai-metric-label">Saldo Saat Ini</span>
          <span class="ai-metric-value mono">${escapeHtml(formatRupiah(ctx.saldoSaatIni))}</span>
        </div>
        <div class="ai-metric-box">
          <span class="ai-metric-label">Sisa Saldo Setelah Beli</span>
          <span class="ai-metric-value mono ${sisaClass}">${escapeHtml(formatRupiah(ctx.sisaSaldo))}</span>
        </div>
        <div class="ai-metric-box">
          <span class="ai-metric-label">Porsi Saldo Terpakai</span>
          <span class="ai-metric-value mono">${ctx.saldoSaatIni > 0 ? `${ctx.pctUsed}%` : 'Saldo ≤ 0'}</span>
        </div>
        <div class="ai-metric-box">
          <span class="ai-metric-label">Keputusan</span>
          <span class="ai-metric-value">${statusLabel}</span>
        </div>
      </div>

      ${
        reason
          ? `
        <div class="ai-section-block">
          <h4>Alasan Singkat</h4>
          <p class="ai-summary-text">${escapeHtml(reason)}</p>
        </div>
      `
          : ''
      }

      ${
        statusLabel !== 'AMAN' && alternatives.length > 0
          ? `
        <div class="ai-section-block">
          <h4>Saran Alternatif</h4>
          <ul class="ai-list">
            ${alternatives.map((alt) => `<li>${escapeHtml(cleanPlainText(alt))}</li>`).join('')}
          </ul>
        </div>
      `
          : ''
      }
    `;
    el.affordResult.classList.remove('hidden');
  }

  function setButtonLoading(btn, spinner, loading, loadingText, idleText) {
    btn.disabled = loading;
    spinner.classList.toggle('hidden', !loading);
    const label = btn.querySelector('.btn-text');
    if (label) label.textContent = loading ? loadingText : idleText;
  }

  function cleanPlainText(str) {
    return String(str || '')
      .replace(/\*\*|__|`/g, '')
      .replace(/^\s*#+\s*/gm, '')
      .replace(/\s*\*\s*/g, ' ')
      .trim();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    el.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3600);
  }

  init();
})();
