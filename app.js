'use strict';

(() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const calcMod = isNodeCjs
  ? require('./calc.js')
  : (typeof IeDrugCapCalc !== 'undefined' ? IeDrugCapCalc : null);
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);

if (!calcMod || !CK) {
  throw new Error('IeDrugCapCalc (calc.js) and CalculatorKit (calc-kit.js) must be loaded before app.js');
}

const {
  LAW_META,
  getLocalIsoDate,
  isLawReviewDue,
  DPS_MONTHLY_CAP_CENTS,
  HEALTH_RELIEF_RATE_PCT,
  MAX_MONTHLY_RX_CENTS,
  MAX_ANNUAL_MEDICAL_CENTS,
  MAX_INCOME_TAX_CENTS,
  VALID_SCHEDULE_MODES,
  VALID_BOOL_FLAGS,
  VALID_TAX_CAP_MODES,
  DEFAULT_STATE,
  SCENARIO_PRESETS,
  fmtEur,
  fmtSignedEur,
  fmtEurCents,
  fmtSignedEurCents,
  formatCentsForInput,
  parseEurCentsStrict,
  parseIntStrict,
  normalizeStateRuntime,
  encodeScenarioHash,
  parseScenarioHash,
  parseScenarioHashStatus,
  computeIeDrugCap,
  evaluateRuntimeWithDrafts
} = calcMod;

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);

  const OPTIN_KEY = 'ie-drug-cap.storageOptIn';
  const OPTIN_GEN_KEY = 'ie-drug-cap.storageOptInGen';
  const STORAGE_V2_KEY = 'ie-drug-cap.state.v2';
  const STORAGE_V1_KEY = 'ie-drug-cap.state.v1';
  const STORAGE_MIRROR_KEY = 'ie-drug-cap.state.v2.mirror';
  const LANG_KEY = 'ie-drug-cap.language';
  const OWN_STORAGE_KEYS = Object.freeze([
    OPTIN_KEY,
    OPTIN_GEN_KEY,
    STORAGE_V2_KEY,
    STORAGE_V1_KEY,
    STORAGE_MIRROR_KEY,
    LANG_KEY
  ]);

  const DERIVED_OUTPUT_IDS = Object.freeze([
    'heroTotalOut', 'heroSubOut',
    'barGrossVal', 'barDpsVal', 'barReliefVal', 'barNetVal',
    'dpsSavingsOut', 'dpsSavingsSub',
    'qualBaseOut', 'qualBaseSub',
    'taxReliefOut', 'taxReliefSub',
    'hseRefundOut', 'hseRefundSub',
    'dpsCapDetailOut', 'rxBaseDetailOut', 'reimbDetailOut', 'taxCapDetailOut',
    'traceRuleVal'
  ]);

  const stateSchema = CK.createStrictStateSchema({
    scheduleMode: { type: 'enum', options: [...VALID_SCHEDULE_MODES], default: DEFAULT_STATE.scheduleMode },
    dpsRegistered: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.dpsRegistered },
    splitPharmacies: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.splitPharmacies },
    activeMonths: { type: 'int', min: 1, max: 12, default: DEFAULT_STATE.activeMonths },
    monthlyApprovedRxCents: { type: 'int', min: 0, max: MAX_MONTHLY_RX_CENTS, default: DEFAULT_STATE.monthlyApprovedRxCents, v2String: true },
    monthlyPharmacyCappedSavingsCents: { type: 'int', min: 0, max: MAX_MONTHLY_RX_CENTS, default: DEFAULT_STATE.monthlyPharmacyCappedSavingsCents, v2String: true },
    peakMonths: { type: 'int', min: 0, max: 12, default: DEFAULT_STATE.peakMonths },
    peakMonthlyRxCents: { type: 'int', min: 0, max: MAX_MONTHLY_RX_CENTS, default: DEFAULT_STATE.peakMonthlyRxCents, v2String: true },
    lowMonths: { type: 'int', min: 0, max: 12, default: DEFAULT_STATE.lowMonths },
    lowMonthlyRxCents: { type: 'int', min: 0, max: MAX_MONTHLY_RX_CENTS, default: DEFAULT_STATE.lowMonthlyRxCents, v2String: true },
    annualPrescribedNonDpsCents: { type: 'int', min: 0, max: MAX_ANNUAL_MEDICAL_CENTS, default: DEFAULT_STATE.annualPrescribedNonDpsCents, v2String: true },
    annualGpConsultantCents: { type: 'int', min: 0, max: MAX_ANNUAL_MEDICAL_CENTS, default: DEFAULT_STATE.annualGpConsultantCents, v2String: true },
    annualHospitalDiagnosticCents: { type: 'int', min: 0, max: MAX_ANNUAL_MEDICAL_CENTS, default: DEFAULT_STATE.annualHospitalDiagnosticCents, v2String: true },
    annualNonRoutineDentalMed2Cents: { type: 'int', min: 0, max: MAX_ANNUAL_MEDICAL_CENTS, default: DEFAULT_STATE.annualNonRoutineDentalMed2Cents, v2String: true },
    annualPhysioMaternityOtherCents: { type: 'int', min: 0, max: MAX_ANNUAL_MEDICAL_CENTS, default: DEFAULT_STATE.annualPhysioMaternityOtherCents, v2String: true },
    annualOtcUnapprovedCents: { type: 'int', min: 0, max: MAX_ANNUAL_MEDICAL_CENTS, default: DEFAULT_STATE.annualOtcUnapprovedCents, v2String: true },
    annualInsuranceReimbursementCents: { type: 'int', min: 0, max: MAX_ANNUAL_MEDICAL_CENTS, default: DEFAULT_STATE.annualInsuranceReimbursementCents, v2String: true },
    annualOtherGrantsReimbursementCents: { type: 'int', min: 0, max: MAX_ANNUAL_MEDICAL_CENTS, default: DEFAULT_STATE.annualOtherGrantsReimbursementCents, v2String: true },
    incomeTaxCapMode: { type: 'enum', options: [...VALID_TAX_CAP_MODES], default: DEFAULT_STATE.incomeTaxCapMode },
    availableIncomeTaxCents: { type: 'int', min: 0, max: MAX_INCOME_TAX_CENTS, default: DEFAULT_STATE.availableIncomeTaxCents, v2String: true }
  });

  let storageOptIn = false;
  let optInGen = null;
  let storageCorruptError = false;
  let corruptSeenGen = null;
  let storageBannerMode = 'none'; // 'none' | 'corrupt' | 'conflict'
  let shareIncludeScenario = false;
  let langPref = 'auto';
  let activeLang = 'en';
  let state = { ...DEFAULT_STATE };
  let drafts = {};
  let editingDomId = null;
  let activeHashError = null;
  let lastValidResult = null;
  let toastUndoSnapshot = null;
  let toastTimer = null;

  // Guardrail #3: safeGetStorageItem NEVER conflates throwing getItem() with null
  function safeGetStorageItem(key) {
    try {
      return { ok: true, value: localStorage.getItem(key) };
    } catch {
      return { ok: false, value: null };
    }
  }

  // Guardrail #4: clearAllAppStorage checks removeItem() success, returns boolean, NEVER deletes .state.v2.lock
  function clearAllAppStorage() {
    let allOk = true;
    for (const k of OWN_STORAGE_KEYS) {
      try {
        localStorage.removeItem(k);
      } catch {
        allOk = false;
      }
    }
    return allOk;
  }

  function newGenToken() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const b = new Uint8Array(16);
      crypto.getRandomValues(b);
      b[6] = (b[6] & 0x0f) | 0x40;
      b[8] = (b[8] & 0x3f) | 0x80;
      const hex = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
    throw new Error('Crypto UUID generator unavailable');
  }

  function resolveActiveLang() {
    if (langPref !== 'auto' && typeof messages !== 'undefined' && messages[langPref]) {
      return langPref;
    }
    if (typeof detectLanguage === 'function') {
      return detectLanguage(navigator.languages || [navigator.language]);
    }
    return 'en';
  }

  function t(key, vars = null) {
    const dict = (typeof messages !== 'undefined' && (messages[activeLang] || messages.en)) || {};
    const fallback = (typeof messages !== 'undefined' && messages.en) || {};
    let str = dict[key] ?? fallback[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll(`{${k}}`, String(v));
      }
    }
    return str;
  }

  function applyLocaleDom() {
    activeLang = resolveActiveLang();
    document.documentElement.lang = activeLang;
    document.documentElement.dir = 'ltr';
    document.title = t('appTitle');
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (key) node.textContent = t(key);
    }
    if (el('language')) el('language').value = langPref;
  }

  // Guardrail #9: Live Europe/Dublin evaluation date
  function liveEvalDate() {
    return getLocalIsoDate(new Date(), LAW_META.timeZone || 'Europe/Dublin');
  }

  function updateStorageBanner(mode) {
    storageBannerMode = mode;
    const banner = el('storageBanner');
    const txt = el('storageBannerText');
    const btn = el('recoverStorageBtn');
    if (!banner) return;
    if (mode === 'none') {
      banner.hidden = true;
      return;
    }
    if (mode === 'corrupt') {
      if (txt) txt.textContent = t('storageRecoveryMsg');
      if (btn) btn.textContent = t('storageRecoverBtn');
      banner.hidden = false;
    } else if (mode === 'conflict') {
      if (txt) txt.textContent = t('storageConflictMsg');
      if (btn) btn.textContent = t('storageDismissBtn');
      banner.hidden = false;
    }
  }

  function createGatedAdapter(ctrlGen) {
    return {
      writeV2(v2Obj) {
        if (!ctrlGen) return { ok: false, reason: 'no-gen' };
        const liveOptRes = safeGetStorageItem(OPTIN_KEY);
        const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
        if (!liveOptRes.ok || !liveGenRes.ok) return { ok: false, reason: 'storage-read-error' };
        if (liveOptRes.value !== '1' || liveGenRes.value !== ctrlGen) {
          return { ok: false, reason: 'stale-gen' };
        }
        try {
          localStorage.setItem(STORAGE_V2_KEY, JSON.stringify(v2Obj));
          return { ok: true, reason: null };
        } catch (err) {
          return { ok: false, reason: 'quota-error', err };
        }
      }
    };
  }

  let historyStack = null;

  function syncUndoButtons() {
    if (!historyStack) return;
    if (el('undoStepBtn')) el('undoStepBtn').disabled = !historyStack.canUndo();
    if (el('redoStepBtn')) el('redoStepBtn').disabled = !historyStack.canRedo();
  }

  function clearAllHistory(cleanState = state) {
    toastUndoSnapshot = null;
    if (el('undoBtn')) el('undoBtn').hidden = true;
    if (historyStack) historyStack.clear({ state: { ...cleanState }, drafts: {} });
    syncUndoButtons();
  }

  function handleCrossTabRevoke() {
    storageOptIn = false;
    optInGen = null;
    if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
    clearAllHistory(state);
    updateStorageBanner('conflict');
  }

  // Guardrail #6: On subsequent save QuotaExceededError, KEEP optInGen intact so Clear Saved still recognizes ownership!
  function saveStateIfOptIn() {
    if (!storageOptIn || !optInGen || !lastValidResult || !lastValidResult.ok || activeHashError || storageCorruptError || Object.keys(drafts).length > 0) return true;
    const adapter = createGatedAdapter(optInGen);
    const res = adapter.writeV2(stateSchema.runtimeToV2(state));
    if (!res.ok && res.reason === 'stale-gen') {
      handleCrossTabRevoke();
      return false;
    }
    if (!res.ok) {
      storageOptIn = false;
      // Preserve optInGen intentionally so Clear Saved can still verify ownership and remove our 4 keys!
      if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
      showToast(t('toastSaveFailed'));
      return false;
    }
    return true;
  }

  function loadInitialStorageAndHash() {
    const optRes = safeGetStorageItem(OPTIN_KEY);
    if (!optRes.ok) {
      storageCorruptError = true;
      corruptSeenGen = null;
      updateStorageBanner('corrupt');
    } else if (optRes.value === '1') {
      // Guardrail #7 & P2-04: Capture corruptSeenGen BEFORE JSON.parse(); orphan OPTIN_KEY without generation is treated as corrupt/unusable!
      const genRes = safeGetStorageItem(OPTIN_GEN_KEY);
      if (!genRes.ok || !genRes.value) {
        storageOptIn = false;
        optInGen = null;
        corruptSeenGen = null;
        storageCorruptError = true;
        updateStorageBanner('corrupt');
      } else {
        storageOptIn = true;
        corruptSeenGen = genRes.value;
        optInGen = genRes.value;

        const langRes = safeGetStorageItem(LANG_KEY);
        if (langRes.ok && (langRes.value === 'en' || langRes.value === 'ga' || langRes.value === 'auto')) {
          langPref = langRes.value;
        }

        const rawRes = safeGetStorageItem(STORAGE_V2_KEY);
        if (!rawRes.ok) {
          storageCorruptError = true;
          updateStorageBanner('corrupt');
        } else if (rawRes.value !== null) {
          try {
            const parsed = JSON.parse(rawRes.value);
            if (stateSchema.isValidV2(parsed)) {
              const candidate = { ...stateSchema.v2ToRuntime(parsed) };
              if (computeIeDrugCap(candidate, { evaluationDate: '2026-06-15' }).ok) {
                state = candidate;
              } else {
                storageCorruptError = true;
                updateStorageBanner('corrupt');
              }
            } else {
              storageCorruptError = true;
              updateStorageBanner('corrupt');
            }
          } catch {
            storageCorruptError = true;
            updateStorageBanner('corrupt');
          }
        }
      }
    }

    const initHash = parseScenarioHashStatus(location.hash);
    if (initHash.status === 'invalid') {
      activeHashError = initHash.reason || 'invalid-hash';
    } else if (initHash.status === 'valid' && initHash.state) {
      state = { ...initHash.state };
    }
  }

  loadInitialStorageAndHash();
  applyLocaleDom();

  historyStack = CK.createHistoryStack({
    limit: 50,
    initial: { state: { ...state }, drafts: {} }
  });

  function showToast(msg, { withUndo = false } = {}) {
    const toast = el('toast');
    const txt = el('toastText');
    const uBtn = el('undoBtn');
    if (!toast || !txt) return;
    txt.textContent = String(msg ?? '');
    if (uBtn) uBtn.hidden = !withUndo;
    if (typeof toast.showPopover === 'function') {
      try { if (!toast.matches(':popover-open')) toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, 2800);
  }

  function clearHashErrorOnUserAction() {
    if (activeHashError) {
      activeHashError = null;
      if (typeof history !== 'undefined' && typeof history.replaceState === 'function' && location.hash) {
        try { history.replaceState(history.state, '', location.pathname + location.search); } catch {}
      }
    }
  }

  const PRESET_BTN_MAP = [
    ['dpsSinglePharmacy', 'presetSingleBtn'],
    ['splitPharmacyInsurance', 'presetSplitBtn'],
    ['lowIncomeTaxCap', 'presetLowTaxBtn'],
    ['seasonalVariable', 'presetSeasonalBtn']
  ];

  function statesMatch(a, b) {
    for (const k of Object.keys(DEFAULT_STATE)) {
      if (a[k] !== b[k]) return false;
    }
    return true;
  }

  function syncControlsFromState() {
    const setSel = (id, v) => { if (el(id)) el(id).value = String(v); };
    setSel('scheduleModeIn', state.scheduleMode);
    setSel('dpsRegisteredIn', state.dpsRegistered);
    setSel('splitPharmaciesIn', state.splitPharmacies);
    setSel('incomeTaxCapModeIn', state.incomeTaxCapMode);

    const isVar = state.scheduleMode === 'variable';
    const isSplit = state.splitPharmacies === '1';
    const isTaxKnown = state.incomeTaxCapMode === 'known';
    if (el('activeMonthsWrap')) el('activeMonthsWrap').hidden = isVar;
    if (el('monthlyRxWrap')) el('monthlyRxWrap').hidden = isVar;
    if (el('peakMonthsWrap')) el('peakMonthsWrap').hidden = !isVar;
    if (el('peakRxWrap')) el('peakRxWrap').hidden = !isVar;
    if (el('lowMonthsWrap')) el('lowMonthsWrap').hidden = !isVar;
    if (el('lowRxWrap')) el('lowRxWrap').hidden = !isVar;
    if (el('pharmacyCappedWrap')) el('pharmacyCappedWrap').hidden = !isSplit;
    if (el('availTaxWrap')) el('availTaxWrap').hidden = !isTaxKnown;

    const syncMoney = (domId, draftKey, valCents) => {
      const inp = el(domId);
      if (!inp) return;
      if (editingDomId !== domId && !Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = formatCentsForInput(valCents);
      }
      inp.classList.toggle('is-invalid', Object.prototype.hasOwnProperty.call(drafts, draftKey));
    };
    const syncInt = (domId, draftKey, valInt) => {
      const inp = el(domId);
      if (!inp) return;
      if (editingDomId !== domId && !Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = String(valInt);
      }
      inp.classList.toggle('is-invalid', Object.prototype.hasOwnProperty.call(drafts, draftKey));
    };

    syncInt('activeMonthsIn', 'activeMonths', state.activeMonths);
    syncMoney('monthlyApprovedRxIn', 'monthlyApprovedRxEur', state.monthlyApprovedRxCents);
    syncMoney('monthlyPharmacyCappedSavingsIn', 'monthlyPharmacyCappedSavingsEur', state.monthlyPharmacyCappedSavingsCents);
    syncInt('peakMonthsIn', 'peakMonths', state.peakMonths);
    syncMoney('peakMonthlyRxIn', 'peakMonthlyRxEur', state.peakMonthlyRxCents);
    syncInt('lowMonthsIn', 'lowMonths', state.lowMonths);
    syncMoney('lowMonthlyRxIn', 'lowMonthlyRxEur', state.lowMonthlyRxCents);
    syncMoney('annualPrescribedNonDpsIn', 'annualPrescribedNonDpsEur', state.annualPrescribedNonDpsCents);
    syncMoney('annualGpConsultantIn', 'annualGpConsultantEur', state.annualGpConsultantCents);
    syncMoney('annualHospitalDiagnosticIn', 'annualHospitalDiagnosticEur', state.annualHospitalDiagnosticCents);
    syncMoney('annualNonRoutineDentalMed2In', 'annualNonRoutineDentalMed2Eur', state.annualNonRoutineDentalMed2Cents);
    syncMoney('annualPhysioMaternityOtherIn', 'annualPhysioMaternityOtherEur', state.annualPhysioMaternityOtherCents);
    syncMoney('annualOtcUnapprovedIn', 'annualOtcUnapprovedEur', state.annualOtcUnapprovedCents);
    syncMoney('annualInsuranceReimbursementIn', 'annualInsuranceReimbursementEur', state.annualInsuranceReimbursementCents);
    syncMoney('annualOtherGrantsReimbursementIn', 'annualOtherGrantsReimbursementEur', state.annualOtherGrantsReimbursementCents);
    syncMoney('availableIncomeTaxIn', 'availableIncomeTaxEur', state.availableIncomeTaxCents);

    if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', storageOptIn ? 'true' : 'false');
    if (el('shareIncludeScenarioBtn')) el('shareIncludeScenarioBtn').setAttribute('aria-pressed', shareIncludeScenario ? 'true' : 'false');

    const hasDraft = Object.keys(drafts).length > 0;
    for (const [presetKey, btnId] of PRESET_BTN_MAP) {
      el(btnId)?.classList.toggle('is-active', !activeHashError && !hasDraft && statesMatch(state, SCENARIO_PRESETS[presetKey]));
    }
  }

  function setRetracted(message) {
    lastValidResult = null;
    for (const id of DERIVED_OUTPUT_IDS) {
      const node = el(id);
      if (node) node.textContent = '—';
    }
    const pill = el('statusPill');
    if (pill) {
      pill.textContent = t('statusInvalid');
      pill.dataset.status = 'error';
    }
    for (const id of ['barGrossFill', 'barDpsFill', 'barReliefFill', 'barNetFill']) {
      const bar = el(id);
      if (bar) bar.style.width = '0%';
    }
    const msgEl = el('validationMsg');
    if (msgEl) {
      msgEl.textContent = message;
      msgEl.hidden = false;
    }
    if (el('policyNotice')) el('policyNotice').hidden = true;
    for (const id of ['copySummaryBtn', 'exportCsvBtn', 'printBtn', 'shareBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = true;
    }
  }

  function errorMessageForReason(reason) {
    switch (reason) {
      case 'split-requires-dps': return t('errSplitRequiresDps');
      case 'pharmacy-capped-requires-split': return t('errPharmCappedRequiresSplit');
      case 'pharmacy-capped-exceeds-excess': return t('errPharmCappedExceedsExcess');
      case 'variable-months-out-of-range': return t('errVarMonthsRange');
      case 'reimbursements-exceed-qualifying': return t('errReimbExceedsQual');
      case 'out-of-rule-window':
      case 'expired-law-window':
      case 'no-matching-ruleset':
        return t('errLawWindow');
      default:
        return t('errInvalidInput');
    }
  }

  function render() {
    syncControlsFromState();
    syncUndoButtons();
    if (el('lawReview')) el('lawReview').hidden = !isLawReviewDue();

    if (storageCorruptError) {
      setRetracted(t('errCorruptStorage'));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }
    if (activeHashError) {
      setRetracted(t('errInvalidHash'));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }

    // Guardrail #9: Pass live Europe/Dublin evaluationDate into evaluateRuntimeWithDrafts()
    const evalDate = liveEvalDate();
    const res = evaluateRuntimeWithDrafts(state, drafts, { evaluationDate: evalDate });
    if (!res.ok) {
      setRetracted(errorMessageForReason(res.reason));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }

    lastValidResult = res;
    if (el('validationMsg')) {
      el('validationMsg').textContent = '';
      el('validationMsg').hidden = true;
    }
    for (const id of ['copySummaryBtn', 'exportCsvBtn', 'printBtn', 'shareBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = false;
    }

    if (el('traceRuleVal')) el('traceRuleVal').textContent = `${res.snapshot.ruleSetId} · ${res.scheduleMode}`;
    if (el('heroLabelOut')) {
      el('heroLabelOut').textContent = res.taxReliefIsConditional ? t('heroLabelConditional') : t('heroLabel');
    }

    const pill = el('statusPill');
    const notice = el('policyNotice');
    if (!res.dpsRegistered) {
      pill.textContent = t('statusNoDps');
      pill.dataset.status = 'warn';
      if (notice) {
        notice.textContent = res.annualMissedDpsSavingsCents > 0
          ? t('noticeUnregMissed', { missed: fmtEurCents(res.annualMissedDpsSavingsCents) })
          : t('noticeUnregLow');
        notice.hidden = false;
      }
    } else if (res.taxReliefIsConditional) {
      pill.textContent = t('statusConditional');
      pill.dataset.status = 'info';
      if (notice) {
        notice.textContent = t('noticeConditional');
        notice.hidden = false;
      }
    } else if (res.unusedTaxReliefCents > 0) {
      pill.textContent = t('statusTaxCapped');
      pill.dataset.status = 'warn';
      if (notice) {
        notice.textContent = t('noticeTaxCapped', { unused: fmtEurCents(res.unusedTaxReliefCents) });
        notice.hidden = false;
      }
    } else {
      pill.textContent = t('statusOk');
      pill.dataset.status = 'ok';
      if (notice) {
        if (res.splitPharmacies && res.annualHseRefundEstCents > 0) {
          notice.textContent = t('noticeSplitRefund', { refund: fmtEurCents(res.annualHseRefundEstCents) });
          notice.hidden = false;
        } else {
          notice.textContent = '';
          notice.hidden = true;
        }
      }
    }

    el('heroTotalOut').textContent = fmtEurCents(res.finalNetOutOfPocketCents);
    const subParts = [
      t('subGross', { gross: fmtEurCents(res.totalGrossHealthcareSpendCents) }),
      t('subDps', { dps: fmtEurCents(res.annualDpsSavingsCents) })
    ];
    if (res.reimbursementsCents > 0) subParts.push(t('subReimb', { reimb: fmtEurCents(res.reimbursementsCents) }));
    subParts.push(t(res.taxReliefIsConditional ? 'subMaxRelief' : 'subRelief', { relief: fmtEurCents(res.estimatedTaxReliefCents) }));
    el('heroSubOut').textContent = subParts.join(' ');

    const maxBar = Math.max(res.totalGrossHealthcareSpendCents, 1);
    const pct = v => `${Math.min(100, Math.max(0, (v / maxBar) * 100)).toFixed(1)}%`;
    el('barGrossVal').textContent = fmtEurCents(res.totalGrossHealthcareSpendCents);
    el('barDpsVal').textContent = fmtEurCents(res.annualDpsSavingsCents);
    el('barReliefVal').textContent = fmtEurCents(res.estimatedTaxReliefCents);
    el('barNetVal').textContent = fmtEurCents(res.finalNetOutOfPocketCents);
    el('barGrossFill').style.width = pct(res.totalGrossHealthcareSpendCents);
    el('barDpsFill').style.width = pct(res.annualDpsSavingsCents);
    el('barReliefFill').style.width = pct(res.estimatedTaxReliefCents);
    el('barNetFill').style.width = pct(res.finalNetOutOfPocketCents);

    el('dpsSavingsOut').textContent = fmtEurCents(res.annualDpsSavingsCents);
    el('dpsSavingsSub').textContent = res.dpsRegistered
      ? t('kpiMonthsExceed', { exceed: res.monthsExceedingCapCount, total: res.totalMonthsCount })
      : t('kpiMissedDps', { missed: fmtEurCents(res.annualMissedDpsSavingsCents) });

    el('qualBaseOut').textContent = fmtEurCents(res.netQualifyingHealthCents);
    el('qualBaseSub').textContent = t('kpiQualFormula', {
      rx: fmtEurCents(res.qualifyingRxOutOfPocketCents),
      med: fmtEurCents(res.otherQualifyingMedicalCents),
      reimb: fmtEurCents(res.reimbursementsCents)
    });

    el('taxReliefOut').textContent = fmtEurCents(res.estimatedTaxReliefCents);
    el('taxReliefSub').textContent = res.taxReliefIsConditional
      ? t('kpiReliefCond')
      : t('kpiReliefKnown', { unused: fmtEurCents(res.unusedTaxReliefCents) });

    el('hseRefundOut').textContent = fmtEurCents(res.annualHseRefundEstCents);
    el('hseRefundSub').textContent = res.splitPharmacies
      ? t('kpiHseUpfront', { upfront: fmtEurCents(res.annualUpfrontApprovedRxCents) })
      : (res.dpsRegistered ? t('kpiHseSingle') : t('kpiHseUnreg'));

    el('dpsCapDetailOut').textContent = t('detCapSummary', {
      cap: fmtEurCents(res.dpsMonthlyCapCents),
      total: res.totalMonthsCount,
      exceed: res.monthsExceedingCapCount,
      atOrAbove: res.monthsAtOrAboveCapCount
    });
    el('rxBaseDetailOut').textContent = t('detRxSummary', {
      dpsRx: fmtEurCents(res.annualNetApprovedRxCents),
      nonDpsRx: fmtEurCents(state.annualPrescribedNonDpsCents)
    });
    el('reimbDetailOut').textContent = t('detReimbSummary', {
      reimb: fmtEurCents(res.reimbursementsCents),
      otc: fmtEurCents(res.annualOtcUnapprovedCents)
    });
    el('taxCapDetailOut').textContent = res.taxReliefIsConditional
      ? t('detTaxCond')
      : t('detTaxKnown', { unused: fmtEurCents(res.unusedTaxReliefCents) });

    return { ok: true, actionsAllowed: true, snapshot: res.snapshot, result: res };
  }

  function buildSummaryText() {
    if (!lastValidResult) return '';
    const r = lastValidResult;
    const modeLabel = r.scheduleMode === 'variable' ? t('scheduleVariable') : t('scheduleUniform');
    return [
      t('sumTitle', { rule: r.snapshot.ruleSetId }),
      t('sumSchedule', { mode: modeLabel, total: r.totalMonthsCount, exceed: r.monthsExceedingCapCount }),
      t('sumRx', { gross: fmtEurCents(r.annualGrossApprovedRxCents), net: fmtEurCents(r.annualNetApprovedRxCents), dps: fmtEurCents(r.annualDpsSavingsCents) }),
      t('sumRefund', { refund: fmtEurCents(r.annualHseRefundEstCents) }),
      t('sumQual', { qual: fmtEurCents(r.netQualifyingHealthCents), reimb: fmtEurCents(r.reimbursementsCents) }),
      r.taxReliefIsConditional
        ? t('sumReliefCond', { relief: fmtEurCents(r.estimatedTaxReliefCents) })
        : t('sumReliefKnown', { relief: fmtEurCents(r.estimatedTaxReliefCents), unused: fmtEurCents(r.unusedTaxReliefCents) }),
      r.taxReliefIsConditional
        ? t('sumFinalCond', { final: fmtEurCents(r.finalNetOutOfPocketCents) })
        : t('sumFinal', { final: fmtEurCents(r.finalNetOutOfPocketCents) })
    ].join('\n');
  }

  function buildCleanUrl() {
    if (!/^https?:$/.test(location.protocol)) return '';
    try {
      const u = new URL(location.href);
      u.search = '';
      u.hash = '';
      return u.toString();
    } catch {
      return `${location.origin}${location.pathname}`;
    }
  }

  async function copyTextSafe(text, successMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return true;
      } catch { /* fallback below */ }
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
      area.remove();
      showToast(ok ? successMsg : t('shareFailed'));
      return ok;
    } catch {
      showToast(t('shareFailed'));
      return false;
    }
  }

  function exportCsv() {
    // Guardrail #9: Re-evaluate live Europe/Dublin date before every export!
    const fresh = render();
    if (!fresh.ok || !lastValidResult) return;
    const r = lastValidResult;
    const cond = r.taxReliefIsConditional;
    const rows = [
      [{ kind: 'text', value: t('csvMetric') }, { kind: 'text', value: t('csvValue') }, { kind: 'text', value: t('csvUnit') }],
      [{ kind: 'text', value: t('csvRuleSet') }, { kind: 'text', value: r.snapshot.ruleSetId }, { kind: 'text', value: 'code' }],
      [{ kind: 'text', value: t('csvEvalDate') }, { kind: 'text', value: r.evaluationDate }, { kind: 'text', value: 'ISO' }],
      [{ kind: 'text', value: t('csvTaxCapMode') }, { kind: 'text', value: r.incomeTaxCapMode }, { kind: 'text', value: 'mode' }],
      [{ kind: 'text', value: t('csvTaxConditional') }, { kind: 'text', value: String(cond) }, { kind: 'text', value: 'boolean' }],
      [{ kind: 'text', value: t('csvDpsCap') }, { kind: 'validated-number', minor: BigInt(r.dpsMonthlyCapCents), digits: 2 }, { kind: 'text', value: 'EUR/mo' }],
      [{ kind: 'text', value: t('csvGrossRx') }, { kind: 'validated-number', minor: BigInt(r.annualGrossApprovedRxCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: t('csvNetRx') }, { kind: 'validated-number', minor: BigInt(r.annualNetApprovedRxCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: t('csvDpsSavings') }, { kind: 'validated-number', minor: BigInt(r.annualDpsSavingsCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: t('csvHseRefund') }, { kind: 'validated-number', minor: BigInt(r.annualHseRefundEstCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: t('csvNetQual') }, { kind: 'validated-number', minor: BigInt(r.netQualifyingHealthCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: t('csvTheoRelief') }, { kind: 'validated-number', minor: BigInt(r.theoreticalMaxTaxReliefCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: cond ? t('csvEstReliefCond') : t('csvEstRelief') }, { kind: 'validated-number', minor: BigInt(r.estimatedTaxReliefCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      cond
        ? [{ kind: 'text', value: t('csvUnusedRelief') }, { kind: 'text', value: t('csvUnusedUndetermined') }, { kind: 'text', value: 'status' }]
        : [{ kind: 'text', value: t('csvUnusedRelief') }, { kind: 'validated-number', minor: BigInt(r.unusedTaxReliefCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: t('csvOtcExcl') }, { kind: 'validated-number', minor: BigInt(r.annualOtcUnapprovedCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: t('csvGrossSpend') }, { kind: 'validated-number', minor: BigInt(r.totalGrossHealthcareSpendCents), digits: 2 }, { kind: 'text', value: 'EUR' }],
      [{ kind: 'text', value: cond ? t('csvFinalNetCond') : t('csvFinalNet') }, { kind: 'validated-number', minor: BigInt(r.finalNetOutOfPocketCents), digits: 2 }, { kind: 'text', value: 'EUR' }]
    ];
    const csvText = CK.serializeCsvWithBom(rows);
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ie-drug-cap-${r.snapshot.ruleSetId}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t('csvDownloaded'));
  }

  function commitStatePatch(patch, mergeKey = null) {
    clearHashErrorOnUserAction();
    state = { ...state, ...patch };
    historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey });
    const out = render();
    if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
  }

  function wireMoneyInput(domId, draftKey, stateKey, maxCents) {
    const inp = el(domId);
    if (!inp) return;
    inp.addEventListener('focus', () => { editingDomId = domId; });
    inp.addEventListener('input', e => {
      editingDomId = domId;
      clearHashErrorOnUserAction();
      const raw = e.target.value;
      const parsed = parseEurCentsStrict(raw, { min: 0, max: maxCents });
      if (parsed === null) {
        drafts = { ...drafts, [draftKey]: raw };
      } else {
        const nextDrafts = { ...drafts };
        delete nextDrafts[draftKey];
        drafts = nextDrafts;
        state = { ...state, [stateKey]: parsed };
      }
      historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey: `in-${draftKey}` });
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
    });
    inp.addEventListener('blur', () => {
      if (editingDomId === domId) editingDomId = null;
      if (!Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = formatCentsForInput(state[stateKey]);
      }
    });
  }

  function wireIntInput(domId, draftKey, stateKey, min, max) {
    const inp = el(domId);
    if (!inp) return;
    inp.addEventListener('focus', () => { editingDomId = domId; });
    inp.addEventListener('input', e => {
      editingDomId = domId;
      clearHashErrorOnUserAction();
      const raw = e.target.value;
      const parsed = parseIntStrict(raw, { min, max });
      if (parsed === null) {
        drafts = { ...drafts, [draftKey]: raw };
      } else {
        const nextDrafts = { ...drafts };
        delete nextDrafts[draftKey];
        drafts = nextDrafts;
        state = { ...state, [stateKey]: parsed };
      }
      historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey: `in-${draftKey}` });
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
    });
    inp.addEventListener('blur', () => {
      if (editingDomId === domId) editingDomId = null;
      if (!Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = String(state[stateKey]);
      }
    });
  }

  function rollbackOwnInitialOptIn(nextGen) {
    // Guardrail #3, #5 & P1-03: Only delete if safeGetStorageItem succeeds and matches nextGen or null; return boolean!
    const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
    if (!liveGenRes.ok) return false;
    if (liveGenRes.value === nextGen || liveGenRes.value === null) {
      return clearAllAppStorage();
    }
    return false;
  }

  function wireEvents() {
    el('scheduleModeIn')?.addEventListener('change', e => commitStatePatch({ scheduleMode: e.target.value }, 'scheduleMode'));
    el('dpsRegisteredIn')?.addEventListener('change', e => {
      const v = e.target.value;
      const patch = { dpsRegistered: v };
      if (v === '0') {
        patch.splitPharmacies = '0';
        patch.monthlyPharmacyCappedSavingsCents = 0;
      }
      commitStatePatch(patch, 'dpsRegistered');
    });
    el('splitPharmaciesIn')?.addEventListener('change', e => {
      const v = e.target.value;
      const patch = { splitPharmacies: v };
      if (v === '0') patch.monthlyPharmacyCappedSavingsCents = 0;
      commitStatePatch(patch, 'splitPharmacies');
    });
    el('incomeTaxCapModeIn')?.addEventListener('change', e => commitStatePatch({ incomeTaxCapMode: e.target.value }, 'incomeTaxCapMode'));

    el('language')?.addEventListener('change', e => {
      const next = e.target.value;
      if (next === 'auto' || next === 'en' || next === 'ga') {
        langPref = next;
        applyLocaleDom();
        render();
        if (storageOptIn && optInGen) {
          const liveOptRes = safeGetStorageItem(OPTIN_KEY);
          const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
          if (liveOptRes.ok && liveGenRes.ok && liveOptRes.value === '1' && liveGenRes.value === optInGen) {
            try { localStorage.setItem(LANG_KEY, langPref); } catch {
              storageOptIn = false;
              if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
              showToast(t('toastSaveFailed'));
            }
          } else if (liveOptRes.ok && liveGenRes.ok) {
            handleCrossTabRevoke();
          }
        }
      }
    });

    wireIntInput('activeMonthsIn', 'activeMonths', 'activeMonths', 1, 12);
    wireMoneyInput('monthlyApprovedRxIn', 'monthlyApprovedRxEur', 'monthlyApprovedRxCents', MAX_MONTHLY_RX_CENTS);
    wireMoneyInput('monthlyPharmacyCappedSavingsIn', 'monthlyPharmacyCappedSavingsEur', 'monthlyPharmacyCappedSavingsCents', MAX_MONTHLY_RX_CENTS);
    wireIntInput('peakMonthsIn', 'peakMonths', 'peakMonths', 0, 12);
    wireMoneyInput('peakMonthlyRxIn', 'peakMonthlyRxEur', 'peakMonthlyRxCents', MAX_MONTHLY_RX_CENTS);
    wireIntInput('lowMonthsIn', 'lowMonths', 'lowMonths', 0, 12);
    wireMoneyInput('lowMonthlyRxIn', 'lowMonthlyRxEur', 'lowMonthlyRxCents', MAX_MONTHLY_RX_CENTS);
    wireMoneyInput('annualPrescribedNonDpsIn', 'annualPrescribedNonDpsEur', 'annualPrescribedNonDpsCents', MAX_ANNUAL_MEDICAL_CENTS);
    wireMoneyInput('annualGpConsultantIn', 'annualGpConsultantEur', 'annualGpConsultantCents', MAX_ANNUAL_MEDICAL_CENTS);
    wireMoneyInput('annualHospitalDiagnosticIn', 'annualHospitalDiagnosticEur', 'annualHospitalDiagnosticCents', MAX_ANNUAL_MEDICAL_CENTS);
    wireMoneyInput('annualNonRoutineDentalMed2In', 'annualNonRoutineDentalMed2Eur', 'annualNonRoutineDentalMed2Cents', MAX_ANNUAL_MEDICAL_CENTS);
    wireMoneyInput('annualPhysioMaternityOtherIn', 'annualPhysioMaternityOtherEur', 'annualPhysioMaternityOtherCents', MAX_ANNUAL_MEDICAL_CENTS);
    wireMoneyInput('annualOtcUnapprovedIn', 'annualOtcUnapprovedEur', 'annualOtcUnapprovedCents', MAX_ANNUAL_MEDICAL_CENTS);
    wireMoneyInput('annualInsuranceReimbursementIn', 'annualInsuranceReimbursementEur', 'annualInsuranceReimbursementCents', MAX_ANNUAL_MEDICAL_CENTS);
    wireMoneyInput('annualOtherGrantsReimbursementIn', 'annualOtherGrantsReimbursementEur', 'annualOtherGrantsReimbursementCents', MAX_ANNUAL_MEDICAL_CENTS);
    wireMoneyInput('availableIncomeTaxIn', 'availableIncomeTaxEur', 'availableIncomeTaxCents', MAX_INCOME_TAX_CENTS);

    for (const [presetKey, btnId] of PRESET_BTN_MAP) {
      el(btnId)?.addEventListener('click', () => {
        editingDomId = null;
        clearHashErrorOnUserAction();
        drafts = {};
        state = { ...SCENARIO_PRESETS[presetKey] };
        if ((state.annualGpConsultantCents > 0 || state.annualHospitalDiagnosticCents > 0 || state.annualNonRoutineDentalMed2Cents > 0) && el('medicalDetails')) {
          el('medicalDetails').open = true;
        }
        if (state.annualInsuranceReimbursementCents > 0 && el('reimbDetails')) {
          el('reimbDetails').open = true;
        }
        historyStack.push({ state: { ...state }, drafts: {} }, presetKey);
        const out = render();
        if (out.ok) saveStateIfOptIn();
      });
    }

    el('undoStepBtn')?.addEventListener('click', () => {
      const prev = historyStack.undo();
      if (!prev) return;
      editingDomId = null;
      state = { ...prev.state };
      drafts = { ...(prev.drafts || {}) };
      clearHashErrorOnUserAction();
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
    });

    el('redoStepBtn')?.addEventListener('click', () => {
      const next = historyStack.redo();
      if (!next) return;
      editingDomId = null;
      state = { ...next.state };
      drafts = { ...(next.drafts || {}) };
      clearHashErrorOnUserAction();
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
    });

    // Guardrail #5, P1-03 & P1-04: Live date re-check, strict opt-in order, conflict pre-check, 0 writes if invalid/expired, guarded 4-stage rollback preserving ownership on rollback failure!
    el('saveLocalBtn')?.addEventListener('click', () => {
      if (!storageOptIn) {
        const fresh = render();
        if (!fresh.ok || Object.keys(drafts).length > 0 || !lastValidResult || !lastValidResult.actionsAllowed || activeHashError || storageCorruptError) {
          showToast(t('toastOptInBlocked'));
          return;
        }
        const liveOptRes = safeGetStorageItem(OPTIN_KEY);
        const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
        if (!liveOptRes.ok || !liveGenRes.ok) {
          showToast(t('toastQuotaFail'));
          return;
        }
        if (liveOptRes.value === '1' && liveGenRes.value && liveGenRes.value !== optInGen) {
          updateStorageBanner('conflict');
          return;
        }
        const nextGen = newGenToken();
        try {
          localStorage.setItem(OPTIN_GEN_KEY, nextGen);
          localStorage.setItem(OPTIN_KEY, '1');
          localStorage.setItem(STORAGE_V2_KEY, JSON.stringify(stateSchema.runtimeToV2(state)));
          localStorage.setItem(LANG_KEY, langPref);
        } catch {
          const rolledBack = rollbackOwnInitialOptIn(nextGen);
          storageOptIn = false;
          // P1-03: Preserve optInGen when rollback fails so Clear Saved can cleanly remove leftover keys once storage recovers!
          optInGen = rolledBack ? null : nextGen;
          el('saveLocalBtn').setAttribute('aria-pressed', 'false');
          showToast(rolledBack ? t('toastQuotaFail') : t('toastRollbackFailed'));
          return;
        }
        storageOptIn = true;
        optInGen = nextGen;
        el('saveLocalBtn').setAttribute('aria-pressed', 'true');
        if (storageBannerMode === 'conflict') updateStorageBanner('none');
      } else {
        // Generation-fenced opt-out using safeGetStorageItem (Guardrail #3, #4 & P1-02)
        const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
        if (!liveGenRes.ok) {
          storageOptIn = false;
          el('saveLocalBtn').setAttribute('aria-pressed', 'false');
          showToast(t('toastClearFailed'));
          clearAllHistory(state);
          return;
        }
        const canDelete = !liveGenRes.value || (optInGen !== null && liveGenRes.value === optInGen);
        storageOptIn = false;
        el('saveLocalBtn').setAttribute('aria-pressed', 'false');
        if (canDelete) {
          const ok = clearAllAppStorage();
          if (ok) {
            optInGen = null;
          } else {
            showToast(t('toastClearFailed'));
          }
        } else {
          optInGen = null;
          updateStorageBanner('conflict');
        }
        clearAllHistory(state);
      }
    });

    el('shareIncludeScenarioBtn')?.addEventListener('click', () => {
      shareIncludeScenario = !shareIncludeScenario;
      el('shareIncludeScenarioBtn').setAttribute('aria-pressed', shareIncludeScenario ? 'true' : 'false');
    });

    // Guardrail #9: Re-evaluate live Europe/Dublin date at start of EVERY action handler!
    if (el('shareBtn')) {
      el('shareBtn').onclick = async () => {
        const fresh = render();
        if (!fresh.ok || !lastValidResult) return;
        const base = buildCleanUrl();
        const url = shareIncludeScenario && base ? `${base}${encodeScenarioHash(state)}` : base;
        const title = document.title;
        const payload = shareIncludeScenario
          ? (url ? { title, text: buildSummaryText(), url } : { title, text: buildSummaryText() })
          : (url ? { title, url } : { title });
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share(payload);
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        const fallback = shareIncludeScenario
          ? (url ? `${buildSummaryText()}\n${url}` : buildSummaryText())
          : (url || title);
        await copyTextSafe(fallback, t('shareCopied'));
      };
    }

    if (el('share')) {
      el('share').onclick = async () => {
        const cleanUrl = buildCleanUrl();
        const title = document.title;
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share(cleanUrl ? { title, url: cleanUrl } : { title });
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        await copyTextSafe(cleanUrl || title, t('shareCopied'));
      };
    }

    if (el('copySummaryBtn')) {
      el('copySummaryBtn').onclick = () => {
        const fresh = render();
        if (!fresh.ok || !lastValidResult) return;
        return copyTextSafe(buildSummaryText(), t('copied'));
      };
    }
    if (el('exportCsvBtn')) el('exportCsvBtn').onclick = () => exportCsv();
    if (el('printBtn')) {
      el('printBtn').onclick = () => {
        const fresh = render();
        if (!fresh.ok || !lastValidResult) return;
        window.print();
      };
    }

    // Normal #resetBtn NEVER clears storageCorruptError & NEVER overwrites toastSaveFailed (Guardrail #6)
    const doReset = () => {
      editingDomId = null;
      toastUndoSnapshot = { ...state };
      drafts = {};
      clearHashErrorOnUserAction();
      state = { ...DEFAULT_STATE };
      historyStack.push({ state: { ...state }, drafts: {} }, 'reset');
      const out = render();
      const savedOk = out.ok ? saveStateIfOptIn() : true;
      if (savedOk) showToast(t('toastReset'), { withUndo: true });
    };
    el('resetBtn')?.addEventListener('click', doReset);
    el('errorReset')?.addEventListener('click', () => {
      if (el('errorBanner')) el('errorBanner').hidden = true;
      doReset();
    });

    el('undoBtn')?.addEventListener('click', () => {
      if (!toastUndoSnapshot) return;
      editingDomId = null;
      state = { ...toastUndoSnapshot };
      toastUndoSnapshot = null;
      drafts = {};
      historyStack.push({ state: { ...state }, drafts: {} }, 'undo-reset');
      const out = render();
      if (out.ok) saveStateIfOptIn();
    });

    // Guardrail #3, #4, #7 & P1-02: Strict ownership guard; NEVER drop optInGen/corruptSeenGen until clearAllAppStorage() succeeds!
    const clearSaved = () => {
      editingDomId = null;
      const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
      if (!liveGenRes.ok) {
        storageOptIn = false;
        if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
        showToast(t('toastClearFailed'));
        return;
      }
      const canDelete = !liveGenRes.value || (optInGen !== null && liveGenRes.value === optInGen);
      if (!canDelete) {
        // Another tab owns storage: pause locally without deleting their keys
        storageOptIn = false;
        optInGen = null;
        storageCorruptError = false;
        corruptSeenGen = null;
        if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
        updateStorageBanner('conflict');
        drafts = {};
        clearHashErrorOnUserAction();
        state = { ...DEFAULT_STATE };
        clearAllHistory(state);
        render();
        return;
      }
      const clearedOk = clearAllAppStorage();
      if (!clearedOk) {
        // P1-02: Keep optInGen & corruptSeenGen intact so retrying Clear Saved once storage recovers succeeds!
        storageOptIn = false;
        if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
        showToast(t('toastClearFailed'));
        return;
      }
      storageOptIn = false;
      optInGen = null;
      storageCorruptError = false;
      corruptSeenGen = null;
      updateStorageBanner('none');
      drafts = {};
      clearHashErrorOnUserAction();
      state = { ...DEFAULT_STATE };
      clearAllHistory(state);
      render();
      showToast(t('toastSavedClear'));
    };
    el('clearSavedBtn')?.addEventListener('click', clearSaved);

    el('recoverStorageBtn')?.addEventListener('click', () => {
      if (storageBannerMode === 'conflict') {
        updateStorageBanner('none');
        return;
      }
      const liveOptRes = safeGetStorageItem(OPTIN_KEY);
      const liveGenRes = safeGetStorageItem(OPTIN_GEN_KEY);
      if (!liveOptRes.ok || !liveGenRes.ok) {
        // P1-02: Keep storageCorruptError & corruptSeenGen intact so user can retry once storage is readable!
        showToast(t('toastClearFailed'));
        return;
      }
      if (liveOptRes.value === '1' && liveGenRes.value && liveGenRes.value !== corruptSeenGen) {
        editingDomId = null;
        storageOptIn = false;
        optInGen = null;
        storageCorruptError = false;
        corruptSeenGen = null;
        if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
        updateStorageBanner('none');
        drafts = {};
        clearHashErrorOnUserAction();
        state = { ...DEFAULT_STATE };
        clearAllHistory(state);
        render();
        return;
      }
      const canDelete = !liveGenRes.value || (corruptSeenGen !== null && liveGenRes.value === corruptSeenGen);
      if (!canDelete) {
        showToast(t('toastClearFailed'));
        return;
      }
      const clearedOk = clearAllAppStorage();
      if (!clearedOk) {
        // P1-02: Keep corruptSeenGen & storageCorruptError intact for retry!
        showToast(t('toastClearFailed'));
        return;
      }
      editingDomId = null;
      storageOptIn = false;
      optInGen = null;
      storageCorruptError = false;
      corruptSeenGen = null;
      updateStorageBanner('none');
      drafts = {};
      clearHashErrorOnUserAction();
      state = { ...DEFAULT_STATE };
      clearAllHistory(state);
      render();
      showToast(t('toastSavedClear'));
    });

    el('help')?.addEventListener('click', () => {
      const dlg = el('helpDialog');
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    });
    el('closeHelpBtn')?.addEventListener('click', () => {
      const dlg = el('helpDialog');
      if (dlg && dlg.open && typeof dlg.close === 'function') dlg.close();
    });

    const grid = document.querySelector('.workbench-grid');
    for (const btn of document.querySelectorAll('.tab-btn')) {
      btn.addEventListener('click', () => {
        if (grid) grid.dataset.activeTab = btn.dataset.tab;
        for (const b of document.querySelectorAll('.tab-btn')) {
          b.classList.toggle('is-active', b === btn);
        }
      });
    }

    window.addEventListener('hashchange', () => {
      const status = parseScenarioHashStatus(location.hash);
      if (status.status === 'empty') {
        activeHashError = null;
        clearAllHistory(state);
        render();
      } else if (status.status === 'invalid') {
        activeHashError = status.reason || 'invalid-hash';
        clearAllHistory(state);
        render();
      } else if (status.status === 'valid' && status.state) {
        activeHashError = null;
        editingDomId = null;
        drafts = {};
        state = { ...status.state };
        clearAllHistory(state);
        render();
      }
    });

    // Guardrail #9: Re-evaluate on visibilitychange & focus for midnight/year-boundary clock rollover!
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') render();
    });
    window.addEventListener('focus', () => render());

    let printSavedDetails = null;
    window.addEventListener('beforeprint', () => {
      // P1-04 (R266): Re-evaluate live Europe/Dublin date before native print!
      render();
      if (printSavedDetails) return;
      const list = [...document.querySelectorAll('main details')];
      printSavedDetails = list.map(d => ({ el: d, open: d.open }));
      for (const d of list) d.open = true;
    });
    window.addEventListener('afterprint', () => {
      if (!printSavedDetails) return;
      for (const item of printSavedDetails) item.el.open = item.open;
      printSavedDetails = null;
    });

    window.addEventListener('error', () => { if (el('errorBanner')) el('errorBanner').hidden = false; });
    window.addEventListener('unhandledrejection', () => { if (el('errorBanner')) el('errorBanner').hidden = false; });
  }

  if (el('version') && typeof RELEASE === 'string') el('version').textContent = RELEASE;
  if (el('activeVersion') && typeof RELEASE === 'string') el('activeVersion').textContent = RELEASE;
  if (el('lawReview')) el('lawReview').hidden = !isLawReviewDue();

  wireEvents();
  render();
  globalThis.webAppCanReload = () => Object.keys(drafts).length === 0;
}

if (isNodeCjs) {
  module.exports = {
    LAW_META,
    getLocalIsoDate,
    isLawReviewDue,
    DPS_MONTHLY_CAP_CENTS,
    HEALTH_RELIEF_RATE_PCT,
    MAX_MONTHLY_RX_CENTS,
    MAX_ANNUAL_MEDICAL_CENTS,
    MAX_INCOME_TAX_CENTS,
    VALID_SCHEDULE_MODES,
    VALID_BOOL_FLAGS,
    VALID_TAX_CAP_MODES,
    DEFAULT_STATE,
    SCENARIO_PRESETS,
    fmtEur,
    fmtSignedEur,
    fmtEurCents,
    fmtSignedEurCents,
    formatCentsForInput,
    parseEurCentsStrict,
    parseIntStrict,
    normalizeStateRuntime,
    encodeScenarioHash,
    parseScenarioHash,
    parseScenarioHashStatus,
    computeIeDrugCap,
    evaluateRuntimeWithDrafts
  };
}
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
