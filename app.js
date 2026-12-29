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

  async function parseWithGemini(userText, apiKey, model) {
    const today = getTodayISO();
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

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

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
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

    try {
      const parsed = JSON.parse(cleaned);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Format JSON bukan objek.');
      }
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
