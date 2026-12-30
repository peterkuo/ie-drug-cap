'use strict';

// Single-source-of-truth adapter delegating all Ireland 2026 Drugs Payment Scheme (€80/mo)
// and Revenue TCA 1997 §469 (20% Health Expenses Tax Relief) exact BigInt calculations
// to calculator-kit v1.1.0 + calc-descriptor.js.
const IeDrugCapCalc = (() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);
const DESCRIPTOR = isNodeCjs
  ? require('./calc-descriptor.js')
  : (typeof CalculatorDescriptor !== 'undefined' ? CalculatorDescriptor : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const IE_2026 = DESCRIPTOR.params.ie2026;

const LAW_META = Object.freeze({
  region: 'IE',
  jurisdiction: DESCRIPTOR.LAW_META.jurisdiction,
  taxYear: Number(DESCRIPTOR.LAW_META.taxYear),
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  effectiveTo: DESCRIPTOR.LAW_META.effectiveTo,
  reviewDue: DESCRIPTOR.LAW_META.reviewDue,
  timeZone: DESCRIPTOR.LAW_META.timeZone,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

function getLocalIsoDate(now = new Date(), timeZone = LAW_META.timeZone || 'Europe/Dublin') {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError('getLocalIsoDate requires a valid Date');
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-IE', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(now).map(p => [p.type, p.value])
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function isLawReviewDue(now = new Date()) {
  const iso = getLocalIsoDate(now, LAW_META.timeZone || 'Europe/Dublin');
  return iso >= LAW_META.reviewDue;
}

const DPS_MONTHLY_CAP_CENTS = Number(IE_2026.dpsMonthlyCapCents); // 8000 (€80.00)
const HEALTH_RELIEF_RATE_PCT = Number(IE_2026.healthReliefRatePct); // 20
const MAX_MONTHLY_RX_CENTS = Number(IE_2026.maxMonthlyRxCents); // 2500000 (€25,000.00)
const MAX_ANNUAL_MEDICAL_CENTS = Number(IE_2026.maxAnnualMedicalCents); // 25000000 (€250,000.00)
const MAX_INCOME_TAX_CENTS = Number(IE_2026.maxIncomeTaxCents); // 50000000 (€500,000.00)

const VALID_SCHEDULE_MODES = Object.freeze(['uniform', 'variable']);
const VALID_BOOL_FLAGS = Object.freeze(['0', '1']);
const VALID_TAX_CAP_MODES = Object.freeze(['known', 'unspecified']);

const RUNTIME_STATE_ALLOWED_KEYS = Object.freeze([
  'scheduleMode',
  'dpsRegistered',
  'splitPharmacies',
  'activeMonths',
  'monthlyApprovedRxCents',
  'monthlyPharmacyCappedSavingsCents',
  'peakMonths',
  'peakMonthlyRxCents',
  'lowMonths',
  'lowMonthlyRxCents',
  'annualPrescribedNonDpsCents',
  'annualGpConsultantCents',
  'annualHospitalDiagnosticCents',
  'annualNonRoutineDentalMed2Cents',
  'annualPhysioMaternityOtherCents',
  'annualOtcUnapprovedCents',
  'annualInsuranceReimbursementCents',
  'annualOtherGrantsReimbursementCents',
  'incomeTaxCapMode',
  'availableIncomeTaxCents'
]);
const RUNTIME_STATE_KEY_SET = new Set(RUNTIME_STATE_ALLOWED_KEYS);

const RUNTIME_DRAFT_ALLOWED_KEYS = Object.freeze([
  'activeMonths',
  'monthlyApprovedRxEur',
  'monthlyPharmacyCappedSavingsEur',
  'peakMonths',
  'peakMonthlyRxEur',
  'lowMonths',
  'lowMonthlyRxEur',
  'annualPrescribedNonDpsEur',
  'annualGpConsultantEur',
  'annualHospitalDiagnosticEur',
  'annualNonRoutineDentalMed2Eur',
  'annualPhysioMaternityOtherEur',
  'annualOtcUnapprovedEur',
  'annualInsuranceReimbursementEur',
  'annualOtherGrantsReimbursementEur',
  'availableIncomeTaxEur'
]);
const RUNTIME_DRAFT_KEY_SET = new Set(RUNTIME_DRAFT_ALLOWED_KEYS);

const COMPUTE_INPUT_ALLOWED_KEYS = Object.freeze([
  ...RUNTIME_STATE_ALLOWED_KEYS,
  'monthlyApprovedRxEur',
  'monthlyPharmacyCappedSavingsEur',
  'peakMonthlyRxEur',
  'lowMonthlyRxEur',
  'annualPrescribedNonDpsEur',
  'annualGpConsultantEur',
  'annualHospitalDiagnosticEur',
  'annualNonRoutineDentalMed2Eur',
  'annualPhysioMaternityOtherEur',
  'annualOtcUnapprovedEur',
  'annualInsuranceReimbursementEur',
  'annualOtherGrantsReimbursementEur',
  'availableIncomeTaxEur',
  'evaluationDate'
]);
const COMPUTE_INPUT_KEY_SET = new Set(COMPUTE_INPUT_ALLOWED_KEYS);

const OPTIONS_ALLOWED_KEYS = Object.freeze(['evaluationDate', 'now']);
const OPTIONS_KEY_SET = new Set(OPTIONS_ALLOWED_KEYS);

const HASH_ALLOWED_KEYS = Object.freeze([
  'sm', 'dr', 'sp', 'am', 'mr', 'pc', 'pm', 'pr', 'lm', 'lr',
  'nd', 'gp', 'hd', 'dn', 'pmo', 'otc', 'ir', 'og', 'tm', 'it'
]);
const HASH_KEY_SET = new Set(HASH_ALLOWED_KEYS);

const DEFAULT_STATE = Object.freeze({
  scheduleMode: 'uniform',
  dpsRegistered: '1',
  splitPharmacies: '0',
  activeMonths: 12,
  monthlyApprovedRxCents: 14500,
  monthlyPharmacyCappedSavingsCents: 0,
  peakMonths: 3,
  peakMonthlyRxCents: 16000,
  lowMonths: 9,
  lowMonthlyRxCents: 4000,
  annualPrescribedNonDpsCents: 0,
  annualGpConsultantCents: 0,
  annualHospitalDiagnosticCents: 0,
  annualNonRoutineDentalMed2Cents: 0,
  annualPhysioMaternityOtherCents: 0,
  annualOtcUnapprovedCents: 0,
  annualInsuranceReimbursementCents: 0,
  annualOtherGrantsReimbursementCents: 0,
  incomeTaxCapMode: 'known',
  availableIncomeTaxCents: 500000
});

const SCENARIO_PRESETS = Object.freeze({
  dpsSinglePharmacy: DEFAULT_STATE,
  splitPharmacyInsurance: Object.freeze({
    ...DEFAULT_STATE,
    splitPharmacies: '1',
    activeMonths: 6,
    monthlyApprovedRxCents: 13000,
    annualGpConsultantCents: 60000,
    annualHospitalDiagnosticCents: 40000,
    annualInsuranceReimbursementCents: 35000,
    availableIncomeTaxCents: 400000
  }),
  lowIncomeTaxCap: Object.freeze({
    ...DEFAULT_STATE,
    monthlyApprovedRxCents: 10000,
    annualNonRoutineDentalMed2Cents: 150000,
    availableIncomeTaxCents: 12000
  }),
  seasonalVariable: Object.freeze({
    ...DEFAULT_STATE,
    scheduleMode: 'variable',
    peakMonths: 3,
    peakMonthlyRxCents: 16000,
    lowMonths: 9,
    lowMonthlyRxCents: 4000,
    availableIncomeTaxCents: 200000
  })
});

function fmtEurCents(cents) {
  return CK.formatMinorCurrencyBigInt(cents, {
    digits: 2,
    decimal: '.',
    group: ',',
    symbol: '€',
    symbolPosition: 'prefix',
    space: '',
    signed: false
  });
}

function fmtSignedEurCents(cents) {
  return CK.formatMinorCurrencyBigInt(cents, {
    digits: 2,
    decimal: '.',
    group: ',',
    symbol: '€',
    symbolPosition: 'prefix',
    space: '',
    signed: true
  });
}

function fmtEur(major) {
  const minor = CK.roundMajorNumberToMinorBigInt(major, 2, 'HALF_UP');
  return fmtEurCents(minor);
}

function fmtSignedEur(major) {
  const minor = CK.roundMajorNumberToMinorBigInt(major, 2, 'HALF_UP');
  return fmtSignedEurCents(minor);
}

function formatCentsForInput(cents) {
  return CK.formatMinorCurrencyBigInt(cents, {
    digits: 2,
    decimal: '.',
    group: '',
    symbol: '',
    signed: false
  });
}

function parseEurCentsStrict(raw, { min = 0, max = MAX_ANNUAL_MEDICAL_CENTS } = {}) {
  if (raw === undefined || raw === null || typeof raw !== 'string') return null;
  const parsed = CK.parseStrictInputNumber(raw, {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') return null;
  return Number(parsed.value);
}

function parseIntStrict(raw, { min = 0, max = 12 } = {}) {
  if (raw === undefined || raw === null) return null;
  const str = typeof raw === 'number' && Number.isSafeInteger(raw) ? String(raw) : raw;
  if (typeof str !== 'string') return null;
  const parsed = CK.parseStrictInputNumber(str, {
    digits: 0,
    decimal: '.',
    group: ',',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') return null;
  return Number(parsed.value);
}

function assertSafeIntInRange(val, min, max, label) {
  if (typeof val !== 'number' || !Number.isSafeInteger(val) || val < min || val > max) {
    throw new RangeError(`${label} must be a safe integer in [${min}, ${max}]`);
  }
  return val;
}

function normalizeStateRuntime(input = {}) {
  CK.assertPlainObjectKeys(input, RUNTIME_STATE_KEY_SET, {
    allowUndefinedValues: false,
    rejectAccessors: true,
    label: 'state'
  });
  const m = { ...DEFAULT_STATE, ...input };
  if (!VALID_SCHEDULE_MODES.includes(m.scheduleMode)) throw new RangeError(`Invalid scheduleMode: ${m.scheduleMode}`);
  if (!VALID_BOOL_FLAGS.includes(m.dpsRegistered)) throw new RangeError(`Invalid dpsRegistered: ${m.dpsRegistered}`);
  if (!VALID_BOOL_FLAGS.includes(m.splitPharmacies)) throw new RangeError(`Invalid splitPharmacies: ${m.splitPharmacies}`);
  if (!VALID_TAX_CAP_MODES.includes(m.incomeTaxCapMode)) throw new RangeError(`Invalid incomeTaxCapMode: ${m.incomeTaxCapMode}`);

  assertSafeIntInRange(m.activeMonths, 1, 12, 'activeMonths');
  assertSafeIntInRange(m.monthlyApprovedRxCents, 0, MAX_MONTHLY_RX_CENTS, 'monthlyApprovedRxCents');
  assertSafeIntInRange(m.monthlyPharmacyCappedSavingsCents, 0, MAX_MONTHLY_RX_CENTS, 'monthlyPharmacyCappedSavingsCents');
  assertSafeIntInRange(m.peakMonths, 0, 12, 'peakMonths');
  assertSafeIntInRange(m.peakMonthlyRxCents, 0, MAX_MONTHLY_RX_CENTS, 'peakMonthlyRxCents');
  assertSafeIntInRange(m.lowMonths, 0, 12, 'lowMonths');
  assertSafeIntInRange(m.lowMonthlyRxCents, 0, MAX_MONTHLY_RX_CENTS, 'lowMonthlyRxCents');
  assertSafeIntInRange(m.annualPrescribedNonDpsCents, 0, MAX_ANNUAL_MEDICAL_CENTS, 'annualPrescribedNonDpsCents');
  assertSafeIntInRange(m.annualGpConsultantCents, 0, MAX_ANNUAL_MEDICAL_CENTS, 'annualGpConsultantCents');
  assertSafeIntInRange(m.annualHospitalDiagnosticCents, 0, MAX_ANNUAL_MEDICAL_CENTS, 'annualHospitalDiagnosticCents');
  assertSafeIntInRange(m.annualNonRoutineDentalMed2Cents, 0, MAX_ANNUAL_MEDICAL_CENTS, 'annualNonRoutineDentalMed2Cents');
  assertSafeIntInRange(m.annualPhysioMaternityOtherCents, 0, MAX_ANNUAL_MEDICAL_CENTS, 'annualPhysioMaternityOtherCents');
  assertSafeIntInRange(m.annualOtcUnapprovedCents, 0, MAX_ANNUAL_MEDICAL_CENTS, 'annualOtcUnapprovedCents');
  assertSafeIntInRange(m.annualInsuranceReimbursementCents, 0, MAX_ANNUAL_MEDICAL_CENTS, 'annualInsuranceReimbursementCents');
  assertSafeIntInRange(m.annualOtherGrantsReimbursementCents, 0, MAX_ANNUAL_MEDICAL_CENTS, 'annualOtherGrantsReimbursementCents');
  assertSafeIntInRange(m.availableIncomeTaxCents, 0, MAX_INCOME_TAX_CENTS, 'availableIncomeTaxCents');

  return Object.freeze({
    scheduleMode: m.scheduleMode,
    dpsRegistered: m.dpsRegistered,
    splitPharmacies: m.splitPharmacies,
    activeMonths: m.activeMonths,
    monthlyApprovedRxCents: m.monthlyApprovedRxCents,
    monthlyPharmacyCappedSavingsCents: m.monthlyPharmacyCappedSavingsCents,
    peakMonths: m.peakMonths,
    peakMonthlyRxCents: m.peakMonthlyRxCents,
    lowMonths: m.lowMonths,
    lowMonthlyRxCents: m.lowMonthlyRxCents,
    annualPrescribedNonDpsCents: m.annualPrescribedNonDpsCents,
    annualGpConsultantCents: m.annualGpConsultantCents,
    annualHospitalDiagnosticCents: m.annualHospitalDiagnosticCents,
    annualNonRoutineDentalMed2Cents: m.annualNonRoutineDentalMed2Cents,
    annualPhysioMaternityOtherCents: m.annualPhysioMaternityOtherCents,
    annualOtcUnapprovedCents: m.annualOtcUnapprovedCents,
    annualInsuranceReimbursementCents: m.annualInsuranceReimbursementCents,
    annualOtherGrantsReimbursementCents: m.annualOtherGrantsReimbursementCents,
    incomeTaxCapMode: m.incomeTaxCapMode,
    availableIncomeTaxCents: m.availableIncomeTaxCents
  });
}

function encodeScenarioHash(stateInput) {
  const s = normalizeStateRuntime(stateInput);
  const parts = [
    `sm=${encodeURIComponent(s.scheduleMode)}`,
    `dr=${encodeURIComponent(s.dpsRegistered)}`,
    `sp=${encodeURIComponent(s.splitPharmacies)}`
  ];
  if (s.scheduleMode === 'uniform') {
    parts.push(`am=${encodeURIComponent(String(s.activeMonths))}`);
    parts.push(`mr=${encodeURIComponent(formatCentsForInput(s.monthlyApprovedRxCents))}`);
  } else {
    parts.push(`pm=${encodeURIComponent(String(s.peakMonths))}`);
    parts.push(`pr=${encodeURIComponent(formatCentsForInput(s.peakMonthlyRxCents))}`);
    parts.push(`lm=${encodeURIComponent(String(s.lowMonths))}`);
    parts.push(`lr=${encodeURIComponent(formatCentsForInput(s.lowMonthlyRxCents))}`);
  }
  if (s.splitPharmacies === '1') {
    parts.push(`pc=${encodeURIComponent(formatCentsForInput(s.monthlyPharmacyCappedSavingsCents))}`);
  }
  parts.push(
    `nd=${encodeURIComponent(formatCentsForInput(s.annualPrescribedNonDpsCents))}`,
    `gp=${encodeURIComponent(formatCentsForInput(s.annualGpConsultantCents))}`,
    `hd=${encodeURIComponent(formatCentsForInput(s.annualHospitalDiagnosticCents))}`,
    `dn=${encodeURIComponent(formatCentsForInput(s.annualNonRoutineDentalMed2Cents))}`,
    `pmo=${encodeURIComponent(formatCentsForInput(s.annualPhysioMaternityOtherCents))}`,
    `otc=${encodeURIComponent(formatCentsForInput(s.annualOtcUnapprovedCents))}`,
    `ir=${encodeURIComponent(formatCentsForInput(s.annualInsuranceReimbursementCents))}`,
    `og=${encodeURIComponent(formatCentsForInput(s.annualOtherGrantsReimbursementCents))}`,
    `tm=${encodeURIComponent(s.incomeTaxCapMode)}`
  );
  if (s.incomeTaxCapMode === 'known') {
    parts.push(`it=${encodeURIComponent(formatCentsForInput(s.availableIncomeTaxCents))}`);
  }
  return '#' + parts.join('&');
}

function parseScenarioHashStatus(rawHash) {
  const parsed = CK.parseStrictScenarioHash(rawHash, HASH_KEY_SET);
  if (parsed.status === 'empty') return { status: 'empty', state: null, reason: null };
  if (parsed.status !== 'valid') return { status: 'invalid', state: null, reason: parsed.reason || 'invalid-hash' };

  const p = parsed.params;
  const has = k => Object.prototype.hasOwnProperty.call(p, k);
  const next = { ...DEFAULT_STATE };

  if (has('sm')) {
    if (!VALID_SCHEDULE_MODES.includes(p.sm)) return { status: 'invalid', state: null, reason: 'invalid-scheduleMode' };
    next.scheduleMode = p.sm;
  }
  if (has('dr')) {
    if (!VALID_BOOL_FLAGS.includes(p.dr)) return { status: 'invalid', state: null, reason: 'invalid-dpsRegistered' };
    next.dpsRegistered = p.dr;
  }
  if (has('sp')) {
    if (!VALID_BOOL_FLAGS.includes(p.sp)) return { status: 'invalid', state: null, reason: 'invalid-splitPharmacies' };
    next.splitPharmacies = p.sp;
  }
  if (has('tm')) {
    if (!VALID_TAX_CAP_MODES.includes(p.tm)) return { status: 'invalid', state: null, reason: 'invalid-incomeTaxCapMode' };
    next.incomeTaxCapMode = p.tm;
  }

  const intSpecs = [
    ['am', 'activeMonths', 1, 12],
    ['pm', 'peakMonths', 0, 12],
    ['lm', 'lowMonths', 0, 12]
  ];
  for (const [hk, sk, min, max] of intSpecs) {
    if (has(hk)) {
      const v = parseIntStrict(p[hk], { min, max });
      if (v === null) return { status: 'invalid', state: null, reason: `invalid-${sk}` };
      next[sk] = v;
    }
  }

  const moneySpecs = [
    ['mr', 'monthlyApprovedRxCents', MAX_MONTHLY_RX_CENTS],
    ['pc', 'monthlyPharmacyCappedSavingsCents', MAX_MONTHLY_RX_CENTS],
    ['pr', 'peakMonthlyRxCents', MAX_MONTHLY_RX_CENTS],
    ['lr', 'lowMonthlyRxCents', MAX_MONTHLY_RX_CENTS],
    ['nd', 'annualPrescribedNonDpsCents', MAX_ANNUAL_MEDICAL_CENTS],
    ['gp', 'annualGpConsultantCents', MAX_ANNUAL_MEDICAL_CENTS],
    ['hd', 'annualHospitalDiagnosticCents', MAX_ANNUAL_MEDICAL_CENTS],
    ['dn', 'annualNonRoutineDentalMed2Cents', MAX_ANNUAL_MEDICAL_CENTS],
    ['pmo', 'annualPhysioMaternityOtherCents', MAX_ANNUAL_MEDICAL_CENTS],
    ['otc', 'annualOtcUnapprovedCents', MAX_ANNUAL_MEDICAL_CENTS],
    ['ir', 'annualInsuranceReimbursementCents', MAX_ANNUAL_MEDICAL_CENTS],
    ['og', 'annualOtherGrantsReimbursementCents', MAX_ANNUAL_MEDICAL_CENTS],
    ['it', 'availableIncomeTaxCents', MAX_INCOME_TAX_CENTS]
  ];
  for (const [hk, sk, max] of moneySpecs) {
    if (has(hk)) {
      const v = parseEurCentsStrict(p[hk], { min: 0, max });
      if (v === null) return { status: 'invalid', state: null, reason: `invalid-${sk}` };
      next[sk] = v;
    }
  }

  return { status: 'valid', state: Object.freeze(next), reason: null };
}

function parseScenarioHash(rawHash) {
  const res = parseScenarioHashStatus(rawHash);
  return res.status === 'valid' ? res.state : null;
}

function failResult(errorField, reason) {
  return Object.freeze({
    ok: false,
    actionsAllowed: false,
    errorField: errorField || null,
    reason: reason || 'invalid-input'
  });
}

function resolveMoneyField(rawInput, eurKey, centsKey, maxCents, defaultCents) {
  const has = k => Object.prototype.hasOwnProperty.call(rawInput, k);
  if (has(eurKey) && has(centsKey)) {
    return { ok: false, field: eurKey, reason: `conflicting-${eurKey}-fields` };
  }
  if (has(centsKey)) {
    const v = rawInput[centsKey];
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > maxCents) {
      return { ok: false, field: centsKey, reason: `invalid-${centsKey}` };
    }
    return { ok: true, str: formatCentsForInput(v), cents: v };
  }
  if (has(eurKey)) {
    const v = rawInput[eurKey];
    if (typeof v === 'string') {
      const parsed = parseEurCentsStrict(v, { min: 0, max: maxCents });
      if (parsed === null) return { ok: false, field: eurKey, reason: `invalid-${eurKey}` };
      return { ok: true, str: v, cents: parsed };
    }
    if (typeof v === 'number' && Number.isFinite(v)) {
      if (v < 0) return { ok: false, field: eurKey, reason: `out-of-range-${eurKey}` };
      const minor = CK.roundMajorNumberToMinorBigInt(v, 2, 'HALF_UP');
      if (minor < 0n || minor > BigInt(maxCents)) {
        return { ok: false, field: eurKey, reason: `out-of-range-${eurKey}` };
      }
      return { ok: true, str: formatCentsForInput(minor), cents: Number(minor) };
    }
    return { ok: false, field: eurKey, reason: `invalid-${eurKey}` };
  }
  return { ok: true, str: formatCentsForInput(defaultCents), cents: defaultCents };
}

function resolveIntField(rawInput, key, min, max, defaultVal) {
  if (!Object.prototype.hasOwnProperty.call(rawInput, key)) {
    return { ok: true, str: String(defaultVal), num: defaultVal };
  }
  const v = rawInput[key];
  const parsed = parseIntStrict(v, { min, max });
  if (parsed === null) return { ok: false, field: key, reason: `invalid-${key}` };
  return { ok: true, str: String(parsed), num: parsed };
}

function computeIeDrugCap(rawInput = {}, options = {}) {
  try {
    CK.assertPlainObjectKeys(rawInput, COMPUTE_INPUT_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'input'
    });
    CK.assertPlainObjectKeys(options, OPTIONS_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'options'
    });
  } catch (err) {
    return failResult(null, err.message);
  }

  const has = k => Object.prototype.hasOwnProperty.call(rawInput, k);
  const fallbackDate = options.now instanceof Date && !Number.isNaN(options.now.getTime())
    ? getLocalIsoDate(options.now, LAW_META.timeZone)
    : '2026-06-15';
  const dateRes = CK.resolveEvaluationDateStrict(rawInput.evaluationDate, options.evaluationDate, fallbackDate);
  if (!dateRes.ok) return failResult('evaluationDate', dateRes.reason);

  const scheduleMode = has('scheduleMode') ? rawInput.scheduleMode : DEFAULT_STATE.scheduleMode;
  if (!VALID_SCHEDULE_MODES.includes(scheduleMode)) return failResult('scheduleMode', 'invalid-scheduleMode');
  const dpsRegistered = has('dpsRegistered') ? rawInput.dpsRegistered : DEFAULT_STATE.dpsRegistered;
  if (!VALID_BOOL_FLAGS.includes(dpsRegistered)) return failResult('dpsRegistered', 'invalid-dpsRegistered');
  const splitPharmacies = has('splitPharmacies') ? rawInput.splitPharmacies : DEFAULT_STATE.splitPharmacies;
  if (!VALID_BOOL_FLAGS.includes(splitPharmacies)) return failResult('splitPharmacies', 'invalid-splitPharmacies');
  const incomeTaxCapMode = has('incomeTaxCapMode') ? rawInput.incomeTaxCapMode : DEFAULT_STATE.incomeTaxCapMode;
  if (!VALID_TAX_CAP_MODES.includes(incomeTaxCapMode)) return failResult('incomeTaxCapMode', 'invalid-incomeTaxCapMode');

  const am = resolveIntField(rawInput, 'activeMonths', 1, 12, DEFAULT_STATE.activeMonths);
  if (!am.ok) return failResult(am.field, am.reason);
  const pm = resolveIntField(rawInput, 'peakMonths', 0, 12, DEFAULT_STATE.peakMonths);
  if (!pm.ok) return failResult(pm.field, pm.reason);
  const lm = resolveIntField(rawInput, 'lowMonths', 0, 12, DEFAULT_STATE.lowMonths);
  if (!lm.ok) return failResult(lm.field, lm.reason);

  const mr = resolveMoneyField(rawInput, 'monthlyApprovedRxEur', 'monthlyApprovedRxCents', MAX_MONTHLY_RX_CENTS, DEFAULT_STATE.monthlyApprovedRxCents);
  if (!mr.ok) return failResult(mr.field, mr.reason);
  const pc = resolveMoneyField(rawInput, 'monthlyPharmacyCappedSavingsEur', 'monthlyPharmacyCappedSavingsCents', MAX_MONTHLY_RX_CENTS, DEFAULT_STATE.monthlyPharmacyCappedSavingsCents);
  if (!pc.ok) return failResult(pc.field, pc.reason);
  const pr = resolveMoneyField(rawInput, 'peakMonthlyRxEur', 'peakMonthlyRxCents', MAX_MONTHLY_RX_CENTS, DEFAULT_STATE.peakMonthlyRxCents);
  if (!pr.ok) return failResult(pr.field, pr.reason);
  const lr = resolveMoneyField(rawInput, 'lowMonthlyRxEur', 'lowMonthlyRxCents', MAX_MONTHLY_RX_CENTS, DEFAULT_STATE.lowMonthlyRxCents);
  if (!lr.ok) return failResult(lr.field, lr.reason);
  const nd = resolveMoneyField(rawInput, 'annualPrescribedNonDpsEur', 'annualPrescribedNonDpsCents', MAX_ANNUAL_MEDICAL_CENTS, DEFAULT_STATE.annualPrescribedNonDpsCents);
  if (!nd.ok) return failResult(nd.field, nd.reason);
  const gp = resolveMoneyField(rawInput, 'annualGpConsultantEur', 'annualGpConsultantCents', MAX_ANNUAL_MEDICAL_CENTS, DEFAULT_STATE.annualGpConsultantCents);
  if (!gp.ok) return failResult(gp.field, gp.reason);
  const hd = resolveMoneyField(rawInput, 'annualHospitalDiagnosticEur', 'annualHospitalDiagnosticCents', MAX_ANNUAL_MEDICAL_CENTS, DEFAULT_STATE.annualHospitalDiagnosticCents);
  if (!hd.ok) return failResult(hd.field, hd.reason);
  const dn = resolveMoneyField(rawInput, 'annualNonRoutineDentalMed2Eur', 'annualNonRoutineDentalMed2Cents', MAX_ANNUAL_MEDICAL_CENTS, DEFAULT_STATE.annualNonRoutineDentalMed2Cents);
  if (!dn.ok) return failResult(dn.field, dn.reason);
  const pmo = resolveMoneyField(rawInput, 'annualPhysioMaternityOtherEur', 'annualPhysioMaternityOtherCents', MAX_ANNUAL_MEDICAL_CENTS, DEFAULT_STATE.annualPhysioMaternityOtherCents);
  if (!pmo.ok) return failResult(pmo.field, pmo.reason);
  const otc = resolveMoneyField(rawInput, 'annualOtcUnapprovedEur', 'annualOtcUnapprovedCents', MAX_ANNUAL_MEDICAL_CENTS, DEFAULT_STATE.annualOtcUnapprovedCents);
  if (!otc.ok) return failResult(otc.field, otc.reason);
  const ir = resolveMoneyField(rawInput, 'annualInsuranceReimbursementEur', 'annualInsuranceReimbursementCents', MAX_ANNUAL_MEDICAL_CENTS, DEFAULT_STATE.annualInsuranceReimbursementCents);
  if (!ir.ok) return failResult(ir.field, ir.reason);
  const og = resolveMoneyField(rawInput, 'annualOtherGrantsReimbursementEur', 'annualOtherGrantsReimbursementCents', MAX_ANNUAL_MEDICAL_CENTS, DEFAULT_STATE.annualOtherGrantsReimbursementCents);
  if (!og.ok) return failResult(og.field, og.reason);
  const it = resolveMoneyField(rawInput, 'availableIncomeTaxEur', 'availableIncomeTaxCents', MAX_INCOME_TAX_CENTS, DEFAULT_STATE.availableIncomeTaxCents);
  if (!it.ok) return failResult(it.field, it.reason);

  // Exact cross-field guards matching descriptor.json (zero silent clamping!)
  if (splitPharmacies === '1' && dpsRegistered === '0') {
    return failResult('splitPharmacies', 'split-requires-dps');
  }
  if (pc.cents > 0 && splitPharmacies === '0') {
    return failResult('monthlyPharmacyCappedSavingsEur', 'pharmacy-capped-requires-split');
  }
  if (scheduleMode === 'variable' && (pm.num + lm.num < 1 || pm.num + lm.num > 12)) {
    return failResult('peakMonths', 'variable-months-out-of-range');
  }
  const maxTierExcess = scheduleMode === 'variable'
    ? Math.max(Math.max(0, pr.cents - DPS_MONTHLY_CAP_CENTS), Math.max(0, lr.cents - DPS_MONTHLY_CAP_CENTS))
    : Math.max(0, mr.cents - DPS_MONTHLY_CAP_CENTS);
  if (pc.cents > maxTierExcess) {
    return failResult('monthlyPharmacyCappedSavingsEur', 'pharmacy-capped-exceeds-excess');
  }

  const netApprovedRx = scheduleMode === 'variable'
    ? (pm.num * (dpsRegistered === '1' ? Math.min(pr.cents, DPS_MONTHLY_CAP_CENTS) : pr.cents)
      + lm.num * (dpsRegistered === '1' ? Math.min(lr.cents, DPS_MONTHLY_CAP_CENTS) : lr.cents))
    : (am.num * (dpsRegistered === '1' ? Math.min(mr.cents, DPS_MONTHLY_CAP_CENTS) : mr.cents));
  const grossQualifying = netApprovedRx + nd.cents + gp.cents + hd.cents + dn.cents + pmo.cents;
  if (ir.cents + og.cents > grossQualifying) {
    return failResult('annualInsuranceReimbursementEur', 'reimbursements-exceed-qualifying');
  }

  const engineInput = {
    scheduleMode,
    dpsRegistered,
    splitPharmacies,
    activeMonths: am.str,
    monthlyApprovedRxEur: mr.str,
    monthlyPharmacyCappedSavingsEur: pc.str,
    peakMonths: pm.str,
    peakMonthlyRxEur: pr.str,
    lowMonths: lm.str,
    lowMonthlyRxEur: lr.str,
    annualPrescribedNonDpsEur: nd.str,
    annualGpConsultantEur: gp.str,
    annualHospitalDiagnosticEur: hd.str,
    annualNonRoutineDentalMed2Eur: dn.str,
    annualPhysioMaternityOtherEur: pmo.str,
    annualOtcUnapprovedEur: otc.str,
    annualInsuranceReimbursementEur: ir.str,
    annualOtherGrantsReimbursementEur: og.str,
    incomeTaxCapMode,
    availableIncomeTaxEur: it.str
  };

  const res = kitEngine.evaluate(engineInput, { evaluationDate: dateRes.date });
  if (!res.actionsAllowed) {
    return failResult(res.errorField, res.reason);
  }

  const out = res.snapshot.outputs;
  const toNum = v => {
    if (typeof v === 'bigint') return Number(v);
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    throw new TypeError(`Expected BigInt or finite number output, got ${typeof v}: ${String(v)}`);
  };

  const totalMonthsCount = scheduleMode === 'variable' ? (pm.num + lm.num) : am.num;

  return Object.freeze({
    ok: true,
    actionsAllowed: true,
    errorField: null,
    reason: null,
    ruleSetId: res.ruleSetId,
    evaluationDate: dateRes.date,
    scheduleMode,
    dpsRegistered: dpsRegistered === '1',
    splitPharmacies: splitPharmacies === '1',
    incomeTaxCapMode,
    totalMonthsCount,
    dpsMonthlyCapCents: toNum(out.dpsMonthlyCapCents),
    annualGrossApprovedRxCents: toNum(out.annualGrossApprovedRxCents),
    annualNetApprovedRxCents: toNum(out.annualNetApprovedRxCents),
    annualDpsSavingsCents: toNum(out.annualDpsSavingsCents),
    annualMissedDpsSavingsCents: toNum(out.annualMissedDpsSavingsCents),
    annualUpfrontApprovedRxCents: toNum(out.annualUpfrontApprovedRxCents),
    annualHseRefundEstCents: toNum(out.annualHseRefundEstCents),
    monthsExceedingCapCount: toNum(out.monthsExceedingCapCount),
    monthsAtOrAboveCapCount: toNum(out.monthsAtOrAboveCapCount),
    qualifyingRxOutOfPocketCents: toNum(out.qualifyingRxOutOfPocketCents),
    otherQualifyingMedicalCents: toNum(out.otherQualifyingMedicalCents),
    grossQualifyingHealthCents: toNum(out.grossQualifyingHealthCents),
    reimbursementsCents: toNum(out.reimbursementsCents),
    netQualifyingHealthCents: toNum(out.netQualifyingHealthCents),
    theoreticalMaxTaxReliefCents: toNum(out.theoreticalMaxTaxReliefCents),
    estimatedTaxReliefCents: toNum(out.estimatedTaxReliefCents),
    unusedTaxReliefCents: toNum(out.unusedTaxReliefCents),
    taxReliefIsConditional: Boolean(out.taxReliefIsConditional),
    annualOtcUnapprovedCents: otc.cents,
    totalGrossHealthcareSpendCents: toNum(out.totalGrossHealthcareSpendCents),
    totalCombinedSavingsCents: toNum(out.totalCombinedSavingsCents),
    finalNetOutOfPocketCents: toNum(out.finalNetOutOfPocketCents),
    snapshot: res.snapshot
  });
}

function evaluateRuntimeWithDrafts(stateInput = {}, drafts = {}, options = {}) {
  try {
    CK.assertPlainObjectKeys(stateInput, RUNTIME_STATE_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'state'
    });
    CK.assertPlainObjectKeys(drafts, RUNTIME_DRAFT_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'drafts'
    });
    CK.assertPlainObjectKeys(options, OPTIONS_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'options'
    });
  } catch (err) {
    return failResult(null, err.message);
  }

  let norm;
  try {
    norm = normalizeStateRuntime(stateInput);
  } catch (err) {
    return failResult(null, err.message);
  }

  const has = k => Object.prototype.hasOwnProperty.call(drafts, k);
  const ci = {
    scheduleMode: norm.scheduleMode,
    dpsRegistered: norm.dpsRegistered,
    splitPharmacies: norm.splitPharmacies,
    activeMonths: has('activeMonths') ? drafts.activeMonths : norm.activeMonths,
    peakMonths: has('peakMonths') ? drafts.peakMonths : norm.peakMonths,
    lowMonths: has('lowMonths') ? drafts.lowMonths : norm.lowMonths,
    incomeTaxCapMode: norm.incomeTaxCapMode
  };

  const moneyPairs = [
    ['monthlyApprovedRxEur', 'monthlyApprovedRxCents'],
    ['monthlyPharmacyCappedSavingsEur', 'monthlyPharmacyCappedSavingsCents'],
    ['peakMonthlyRxEur', 'peakMonthlyRxCents'],
    ['lowMonthlyRxEur', 'lowMonthlyRxCents'],
    ['annualPrescribedNonDpsEur', 'annualPrescribedNonDpsCents'],
    ['annualGpConsultantEur', 'annualGpConsultantCents'],
    ['annualHospitalDiagnosticEur', 'annualHospitalDiagnosticCents'],
    ['annualNonRoutineDentalMed2Eur', 'annualNonRoutineDentalMed2Cents'],
    ['annualPhysioMaternityOtherEur', 'annualPhysioMaternityOtherCents'],
    ['annualOtcUnapprovedEur', 'annualOtcUnapprovedCents'],
    ['annualInsuranceReimbursementEur', 'annualInsuranceReimbursementCents'],
    ['annualOtherGrantsReimbursementEur', 'annualOtherGrantsReimbursementCents'],
    ['availableIncomeTaxEur', 'availableIncomeTaxCents']
  ];
  for (const [eurKey, centsKey] of moneyPairs) {
    if (has(eurKey)) ci[eurKey] = drafts[eurKey];
    else ci[centsKey] = norm[centsKey];
  }

  return computeIeDrugCap(ci, options);
}

return Object.freeze({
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
});
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = IeDrugCapCalc;
}
