(() => {
  'use strict';

  const STORAGE_KEYS = {
    TRANSACTIONS: 'finsight_transactions',
    API_KEY: 'finsight_gemini_api_key',
    MODEL: 'finsight_gemini_model',
    AUTO_SAVE: 'finsight_auto_save',
  };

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

  // DOM Elements
  const el = {
    netBalance: document.getElementById('netBalance'),
    totalIncome: document.getElementById('totalIncome'),
    totalExpense: document.getElementById('totalExpense'),
    txCountBadge: document.getElementById('txCountBadge'),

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
    btnToggleManual: document.getElementById('btnToggleManual'),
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
    txTableBody: document.getElementById('txTableBody'),
    emptyState: document.getElementById('emptyState'),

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

    tabBtnAnalysis: document.getElementById('tabBtnAnalysis'),
    tabBtnAfford: document.getElementById('tabBtnAfford'),
    tabPanelAnalysis: document.getElementById('tabPanelAnalysis'),
    tabPanelAfford: document.getElementById('tabPanelAfford'),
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

    toastContainer: document.getElementById('toastContainer'),
  };

  // --- Initialization ---
  function init() {
    el.manTanggal.value = getTodayISO();
    el.toggleAutoSave.checked = localStorage.getItem(STORAGE_KEYS.AUTO_SAVE) === 'true';
    updateApiStatusIndicator();
    bindEvents();
    renderAll();
  }

  function bindEvents() {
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
    el.btnToggleManual.addEventListener('click', () => {
      const isHidden = el.manualForm.classList.toggle('hidden');
      el.btnToggleManual.textContent = isHidden ? 'Tampilkan' : 'Sembunyikan';
      el.btnToggleManual.setAttribute('aria-expanded', String(!isHidden));
    });

    // Filters
    el.searchInput.addEventListener('input', renderTransactions);
    el.filterKategori.addEventListener('change', renderTransactions);
    el.filterTipe.addEventListener('change', renderTransactions);

    // Table Delete (Event Delegation)
    el.txTableBody.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-delete');
      if (!btn) return;
      const id = btn.dataset.id;
      if (id && confirm('Hapus transaksi ini?')) {
        deleteTransaction(id);
      }
    });

    // Export & Import JSON
    el.btnExportJson.addEventListener('click', handleExportJson);
    el.inputImportJson.addEventListener('change', handleImportJson);

    // Asisten Keuangan AI Tabs & Actions
    el.tabBtnAnalysis.addEventListener('click', () => switchAssistantTab('analysis'));
    el.tabBtnAfford.addEventListener('click', () => switchAssistantTab('afford'));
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
    saveTransactions();
    renderAll();
    return tx;
  }

  function deleteTransaction(id) {
    transactions = transactions.filter((t) => t.id !== id);
    saveTransactions();
    renderAll();
    showToast('Transaksi dihapus.', 'info');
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

    return {
      id,
      tanggal,
      deskripsi,
      nominal,
      tipe,
      kategori,
      metode_bayar,
      createdAt,
    };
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
        showToast(
          `Disimpan: ${normalized.deskripsi} (${formatRupiah(normalized.nominal)})`,
          'success'
        );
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
    const tx = addTransaction({
      tanggal: el.prevTanggal.value,
      tipe: el.prevTipe.value,
      deskripsi: el.prevDeskripsi.value,
      nominal: el.prevNominal.value,
      kategori: el.prevKategori.value,
      metode_bayar: el.prevMetode.value,
    });
    el.aiPreviewCard.classList.add('hidden');
    el.aiInputText.value = '';
    showToast(`Transaksi "${tx.deskripsi}" disimpan.`, 'success');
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
    const tx = addTransaction({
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
    showToast(`Transaksi "${tx.deskripsi}" ditambahkan.`, 'success');
  }

  // --- Export & Import JSON ---
  function handleExportJson() {
    if (transactions.length === 0) {
      showToast('Belum ada data transaksi untuk di-export.', 'error');
      return;
    }

    const payload = {
      app: 'FinSight Expense Tracker',
      version: 1,
      exportedAt: new Date().toISOString(),
      transactions,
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
    showToast(`Berhasil export ${transactions.length} transaksi.`, 'success');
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
        renderAll();
        showToast(`Import selesai: ${added} transaksi baru ditambahkan.`, 'success');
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

  // --- Rendering ---
  function renderAll() {
    renderSummary();
    renderTransactions();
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
      el.txTableBody.innerHTML = '';
      el.emptyState.classList.remove('hidden');
      return;
    }

    el.emptyState.classList.add('hidden');
    el.txTableBody.innerHTML = filtered
      .map((tx) => {
        const isIncome = tx.tipe === 'pemasukan';
        const sign = isIncome ? '+' : '-';
        const amountClass = isIncome ? 'text-income' : 'text-expense';

        return `
          <tr>
            <td class="mono">${escapeHtml(formatDateID(tx.tanggal))}</td>
            <td>${escapeHtml(tx.deskripsi)}</td>
            <td><span class="cat-badge">${escapeHtml(tx.kategori)}</span></td>
            <td><span class="method-text">${escapeHtml(tx.metode_bayar)}</span></td>
            <td class="text-right mono ${amountClass}">${sign} ${escapeHtml(formatRupiah(tx.nominal))}</td>
            <td class="text-center">
              <button type="button" class="btn-delete" data-id="${escapeHtml(tx.id)}" title="Hapus transaksi" aria-label="Hapus transaksi">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6M14 11v6" />
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
              </button>
            </td>
          </tr>
        `;
      })
      .join('');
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
  function switchAssistantTab(tab) {
    const isAnalysis = tab === 'analysis';
    el.tabBtnAnalysis.classList.toggle('active', isAnalysis);
    el.tabBtnAnalysis.setAttribute('aria-selected', String(isAnalysis));
    el.tabPanelAnalysis.classList.toggle('hidden', !isAnalysis);

    el.tabBtnAfford.classList.toggle('active', !isAnalysis);
    el.tabBtnAfford.setAttribute('aria-selected', String(!isAnalysis));
    el.tabPanelAfford.classList.toggle('hidden', isAnalysis);
  }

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
