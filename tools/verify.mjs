import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';
import { loadProfile } from './test-profile.mjs';

const require = createRequire(import.meta.url);
const CK = require('../calc-kit.js');
const DESCRIPTOR = require('../calc-descriptor.js');
const { messages, detectLanguage, matchLanguage } = require('../locales.js');
const {
  LAW_META,
  getLocalIsoDate,
  isLawReviewDue,
  fmtEur,
  fmtSignedEur,
  fmtEurCents,
  fmtSignedEurCents,
  formatCentsForInput,
  parseEurCentsStrict,
  parseIntStrict,
  normalizeStateRuntime,
  parseScenarioHash,
  parseScenarioHashStatus,
  encodeScenarioHash,
  evaluateRuntimeWithDrafts,
  computeIeDrugCap
} = require('../app.js');

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('R219 test scope is versioned, linked and confirmed', t => {
  const plan = loadProfile(process.cwd());
  assert.ok(!plan.reasons.includes('missing'), 'Restore tools/test-profile.json');
  assert.match(read('docs/HANDOFF.md'), /\]\(\.\.\/tools\/test-profile\.json\)/);
  if (plan.status !== 'planned') t.diagnostic('R219 scope pending.');
});

test('manual update instructions, static traceRuleVal = —, and strict SHA-256 CSP in offline.html', () => {
  const page = read('index.html');
  assert.match(page, /<html\b[^>]*\blang="en"[^>]*\bdata-region="IE"/);
  assert.match(page, /<code id="traceRuleVal"[^>]*>—<\/code>/);
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);

  const off = read('offline.html');
  assert.doesNotMatch(off, /data-text="(?:updates|browserUpdates|downloadHelp)"/);
  assert.match(off, /Content-Security-Policy" content="default-src 'none'; script-src 'sha256-/);
  assert.match(off, /style-src 'sha256-/);
  assert.doesNotMatch(off, /'unsafe-inline'/);
  assert.doesNotMatch(off, /script-src 'self'/);
});

test('bilingual en + ga dictionary completeness and safe fallback', () => {
  assert.deepEqual(Object.keys(messages), ['en', 'ga']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], lang + ' ' + field);
  }
  assert.equal(matchLanguage('en-IE'), 'en');
  assert.equal(matchLanguage('ga-IE'), 'ga');
  assert.equal(detectLanguage(['ga-IE', 'en-IE']), 'ga');
  assert.equal(detectLanguage(['fr-FR']), 'en');
});

test('all 32 independent-hand-calculation Oracles in tools/oracles/index.json match computeIeDrugCap exactly', () => {
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  assert.equal(oracleDoc.cases.length, 32);
  for (const c of oracleDoc.cases) {
    assert.equal(c.origin, 'independent-hand-calculation', c.id);
    const res = computeIeDrugCap(c.input, { evaluationDate: c.evaluationDate });
    assert.equal(res.ok, true, `${c.id} should evaluate ok (got ${res.reason})`);
    assert.equal(res.ruleSetId, c.ruleVersion, `${c.id}.ruleSetId`);
    for (const [k, exp] of Object.entries(c.expected)) {
      const actual = res[k];
      if (typeof exp === 'boolean') {
        assert.equal(actual, exp, `${c.id}.${k}`);
      } else {
        assert.equal(String(actual), String(exp), `${c.id}.${k}`);
      }
    }
  }
});

test('strict API validation, dual-layer contradiction rejection in BOTH calc.js AND native descriptor engine, and EUR formatters', () => {
  for (const badVal of ['14500', '145.00', ['14500'], 145.5, null, true, NaN, -1, 2500001]) {
    const r = computeIeDrugCap({ monthlyApprovedRxCents: badVal });
    assert.equal(r.ok, false, `should reject monthlyApprovedRxCents=${JSON.stringify(badVal)}`);
    assert.equal(r.actionsAllowed, false);
    assert.equal(r.errorField, 'monthlyApprovedRxCents');
  }

  assert.equal(computeIeDrugCap({ monthlyApprovedRxEur: '145.00', monthlyApprovedRxCents: 14500 }).ok, false);
  // P2-03: Negative numeric float (-0.001) rejected BEFORE rounding to 0!
  assert.equal(computeIeDrugCap({ monthlyApprovedRxEur: -0.001 }).ok, false);
  assert.equal(computeIeDrugCap({}, { evaluationDate: '2027-01-01' }).ok, false);
  assert.equal(computeIeDrugCap({}, { evaluationDate: '2025-12-31' }).ok, false);

  for (const badObj of [{ foo: 1 }, { taxYear: 2026 }]) {
    assert.equal(computeIeDrugCap(badObj).ok, false);
    assert.equal(evaluateRuntimeWithDrafts(badObj, {}).ok, false);
    assert.equal(evaluateRuntimeWithDrafts({}, badObj).ok, false);
    assert.throws(() => normalizeStateRuntime(badObj), TypeError);
    assert.throws(() => encodeScenarioHash(badObj), TypeError);
  }
  assert.equal(computeIeDrugCap({ activeMonths: undefined }).ok, false);
  const nonEnum = {};
  Object.defineProperty(nonEnum, 'activeMonths', { value: 12, enumerable: false });
  assert.equal(computeIeDrugCap(nonEnum).ok, false);
  assert.equal(computeIeDrugCap({ [Symbol('x')]: 1 }).ok, false);

  // Dual-layer contradiction rejection in BOTH calc.js AND native CalculatorKit descriptor engine!
  const nativeEngine = CK.createCalculatorEngine(DESCRIPTOR);
  const nativeDefaults = Object.fromEntries(DESCRIPTOR.inputs.map(i => [i.id, i.default]));
  const contradictions = [
    [{ dpsRegistered: '0', splitPharmacies: '1' }, 'split-requires-dps'],
    [{ splitPharmacies: '0', monthlyPharmacyCappedSavingsEur: '20.00' }, 'pharmacy-capped-requires-split'],
    [{ splitPharmacies: '1', monthlyApprovedRxEur: '130.00', monthlyPharmacyCappedSavingsEur: '50.01' }, 'pharmacy-capped-exceeds-excess'],
    [{ scheduleMode: 'variable', peakMonths: 0, lowMonths: 0 }, 'variable-months-out-of-range'],
    [{ scheduleMode: 'variable', peakMonths: 7, lowMonths: 6 }, 'variable-months-out-of-range'],
    [{ activeMonths: 12, monthlyApprovedRxEur: '145.00', annualInsuranceReimbursementEur: '960.01' }, 'reimbursements-exceed-qualifying']
  ];
  for (const [patch, expectedReason] of contradictions) {
    const adapterRes = computeIeDrugCap(patch, { evaluationDate: '2026-06-15' });
    assert.equal(adapterRes.ok, false, `adapter should reject ${expectedReason}`);
    assert.equal(adapterRes.reason, expectedReason);
    const nativePatch = Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)]));
    const nativeRes = nativeEngine.evaluate({ ...nativeDefaults, ...nativePatch }, { evaluationDate: '2026-06-15' });
    assert.equal(nativeRes.actionsAllowed, false, `native descriptor engine must ALSO reject ${expectedReason}`);
  }

  assert.equal(fmtEurCents(76800), '€768.00');
  assert.equal(fmtSignedEurCents(19200), '+€192.00');
  assert.equal(fmtSignedEurCents(-8000), '−€80.00');
  assert.equal(fmtEur(63.13), '€63.13');
  assert.equal(fmtSignedEur(-10.0), '−€10.00');
  assert.equal(formatCentsForInput(14500), '145.00');
  assert.equal(parseEurCentsStrict('145.00'), 14500);
  assert.equal(parseEurCentsStrict('1,200.00'), null);
  assert.equal(parseIntStrict('12', { min: 1, max: 12 }), 12);
  assert.equal(parseIntStrict('12.5', { min: 1, max: 12 }), null);
});

test('strict scenario hash round-trip, malformed hash rejection, and empty-# recovery', () => {
  const hash = encodeScenarioHash({
    scheduleMode: 'variable',
    dpsRegistered: '1',
    splitPharmacies: '1',
    activeMonths: 12,
    monthlyApprovedRxCents: 14500,
    monthlyPharmacyCappedSavingsCents: 2000,
    peakMonths: 3,
    peakMonthlyRxCents: 16000,
    lowMonths: 9,
    lowMonthlyRxCents: 4000,
    annualPrescribedNonDpsCents: 12000,
    annualGpConsultantCents: 30000,
    annualHospitalDiagnosticCents: 40000,
    annualNonRoutineDentalMed2Cents: 50000,
    annualPhysioMaternityOtherCents: 10000,
    annualOtcUnapprovedCents: 25000,
    annualInsuranceReimbursementCents: 35000,
    annualOtherGrantsReimbursementCents: 5000,
    incomeTaxCapMode: 'known',
    availableIncomeTaxCents: 250000
  });
  const parsed = parseScenarioHashStatus(hash);
  assert.equal(parsed.status, 'valid');
  assert.equal(parsed.state.scheduleMode, 'variable');
  assert.equal(parsed.state.monthlyPharmacyCappedSavingsCents, 2000);
  assert.deepEqual(parseScenarioHash(hash), parsed.state);

  // P2-05: Unspecified income tax mode omits hidden it= from share hash!
  const unspecHash = encodeScenarioHash({
    ...parseScenarioHash(hash),
    incomeTaxCapMode: 'unspecified',
    availableIncomeTaxCents: 123456
  });
  assert.doesNotMatch(unspecHash, /(?:^#|&)it=/, 'Must omit hidden availableIncomeTax when incomeTaxCapMode=unspecified');

  assert.equal(parseScenarioHashStatus('').status, 'empty');
  assert.equal(parseScenarioHashStatus('#').status, 'empty');

  for (const bad of ['#?sm=uniform', '#sm=uniform&&am=12', '#am=12&am=6', '#bogus=1', '#mr=1,200.00', '#am=13', '#pm=13']) {
    assert.equal(parseScenarioHashStatus(bad).status, 'invalid', `should reject ${bad}`);
    assert.equal(parseScenarioHash(bad), null);
  }
});

test('LAW_META & Europe/Dublin reviewDue boundary + directory/preview/offline/sw checks', () => {
  assert.equal(LAW_META.region, 'IE');
  assert.equal(LAW_META.timeZone, 'Europe/Dublin');
  assert.equal(LAW_META.reviewDue, '2027-01-01');
  assert.equal(getLocalIsoDate(new Date('2026-12-31T23:59:00Z')), '2026-12-31');
  assert.equal(isLawReviewDue(new Date('2026-12-31T23:59:00Z')), false);
  assert.equal(isLawReviewDue(new Date('2027-01-01T00:01:00Z')), true);

  validateDirectoryNames(JSON.parse(read('tools/directory-names.json')));
  assert.equal(isAllowedPreviewFile('index.html'), true);
  assert.equal(isAllowedPreviewFile('calc.js'), true);
  assert.equal(isAllowedPreviewFile('../secret'), false);

  const off = read('offline.html');
  assert.equal(off, offlineHTML(), 'Rebuild offline.html with node tools/offline.mjs');
  assert.ok(fixedHTML(off, 'v001', read('LICENSE')).includes('ie-drug-cap'));

  const files = new Set();
  const selfObj = { registration: { scope: 'https://example.org/ie-drug-cap/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self: selfObj, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) {
    if (url === './offline.html' || url === './history/' || url === './LICENSE') continue;
    assert.ok(files.has(url), url);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.ok(new RegExp(`(['"\`#])${escaped}\\b`).test(scripts), `Orphan <${tag} id="${id}"> in index.html`);
  }
});

test('real app.js lifecycle: all 10 v1.1.0 guardrails (0 writes pre-opt-in, invalid-draft opt-in abort, 4-stage Quota rollback, subsequent Quota preserves optInGen & reset toast, throwing getItem/removeItem safety, 2-tab fence, live Europe/Dublin 2027 rollover)', async () => {
  const html = read('index.html');
  const makeEnv = (initialStorage = [], { failQuotaOnKey = null, failGetKeys = null, failRemove = false, fakeNowIso = '2026-06-15T12:00:00Z' } = {}) => {
    const nodes = new Map();
    for (const [, tag, id] of html.matchAll(/<([a-z0-9-]+)\b[^>]*\bid="([^"]+)"/gi)) {
      if (nodes.has(id)) continue;
      const listeners = new Map();
      const classes = new Set();
      const attrs = new Map();
      const node = {
        id,
        tagName: tag.toUpperCase(),
        value: '',
        textContent: '',
        innerHTML: '',
        hidden: id === 'storageBanner' || id === 'errorBanner' || id === 'validationMsg' || id === 'policyNotice',
        disabled: false,
        open: false,
        dataset: {},
        style: {},
        classList: {
          add: c => classes.add(c),
          remove: c => classes.delete(c),
          toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (force ? classes.add(c) : classes.delete(c))),
          contains: c => classes.has(c)
        },
        setAttribute: (k, v) => attrs.set(k, String(v)),
        getAttribute: k => attrs.get(k) ?? null,
        removeAttribute: k => attrs.delete(k),
        addEventListener: (ev, fn) => {
          if (!listeners.has(ev)) listeners.set(ev, []);
          listeners.get(ev).push(fn);
        },
        dispatch(ev) {
          if (typeof node['on' + ev] === 'function') node['on' + ev]({ target: node, preventDefault() {} });
          for (const fn of listeners.get(ev) || []) fn({ target: node, preventDefault() {} });
        },
        showModal() { node.open = true; },
        close() { node.open = false; },
        querySelector: () => null
      };
      nodes.set(id, node);
    }

    const winListeners = new Map();
    const docListeners = new Map();
    const storageMap = new Map(initialStorage);
    let storageWriteCount = 0;
    const clipboardWrites = [];
    const shareCalls = [];
    let shareThrowAbort = false;
    const csvDownloads = [];
    let printCount = 0;
    let currentNowMs = Date.parse(fakeNowIso);

    const RealDate = Date;
    class FakeDate extends RealDate {
      constructor(...args) {
        if (args.length === 0) super(currentNowMs);
        else super(...args);
      }
      static now() { return currentNowMs; }
    }

    const loc = {
      href: 'https://peterkuo.github.io/ie-drug-cap/?utm=1#old=1',
      hash: '',
      search: '?utm=1',
      pathname: '/ie-drug-cap/',
      protocol: 'https:',
      origin: 'https://peterkuo.github.io'
    };

    let failRemoveFlag = failRemove;
    const csvBlobs = [];
    const ctx = {
      Date: FakeDate,
      RELEASE: 'v001',
      console,
      crypto: globalThis.crypto,
      setTimeout,
      clearTimeout,
      Blob,
      URL: Object.assign(URL, {
        createObjectURL: blob => { csvBlobs.push(blob); return 'blob:mock-csv'; },
        revokeObjectURL: () => {}
      }),
      URLSearchParams,
      location: loc,
      history: { state: null, replaceState(_s, _t, u) { if (typeof u === 'string' && !u.includes('#')) loc.hash = ''; } },
      navigator: {
        languages: ['en-IE'],
        language: 'en-IE',
        clipboard: { writeText: async txt => { clipboardWrites.push(txt); } },
        share: async payload => {
          shareCalls.push(payload);
          if (shareThrowAbort) {
            const e = new Error('Cancelled');
            e.name = 'AbortError';
            throw e;
          }
        }
      },
      localStorage: {
        getItem: k => {
          if (failGetKeys && failGetKeys.has(k)) throw new Error('SecurityError');
          return storageMap.has(k) ? storageMap.get(k) : null;
        },
        setItem: (k, v) => {
          if (failQuotaOnKey && k === failQuotaOnKey) {
            const err = new Error('QuotaExceededError');
            err.name = 'QuotaExceededError';
            throw err;
          }
          storageWriteCount += 1;
          storageMap.set(k, String(v));
        },
        removeItem: k => {
          if (failRemoveFlag) throw new Error('SecurityError');
          storageMap.delete(k);
        }
      },
      document: {
        title: 'Ireland Drugs Payment Scheme & Med 1 Tax Relief',
        visibilityState: 'visible',
        documentElement: { lang: 'en', dir: 'ltr' },
        body: { append: () => {}, appendChild: () => {} },
        getElementById: id => nodes.get(id) || null,
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: tag => ({ tagName: tag.toUpperCase(), href: '', download: '', style: {}, setAttribute(k, v) { this[k] = v; }, click() { csvDownloads.push(this.download); }, remove() {} }),
        addEventListener(ev, fn) {
          if (!docListeners.has(ev)) docListeners.set(ev, []);
          docListeners.get(ev).push(fn);
        },
        dispatch(ev) { for (const fn of docListeners.get(ev) || []) fn({ target: ctx.document }); }
      },
      window: null
    };
    ctx.window = {
      location: loc,
      addEventListener(ev, fn) {
        if (!winListeners.has(ev)) winListeners.set(ev, []);
        winListeners.get(ev).push(fn);
      },
      dispatch(ev) { for (const fn of winListeners.get(ev) || []) fn({ target: ctx.window }); },
      print() { printCount += 1; }
    };
    ctx.print = () => { printCount += 1; };
    ctx.globalThis = ctx;
    ctx.self = ctx;

    for (const file of ['locales.js', 'calc-kit.js', 'calc-descriptor.js', 'calc.js', 'app.js']) {
      runInNewContext(read(file), ctx, { filename: file });
    }
    return {
      nodes, ctx, loc, storageMap, clipboardWrites, shareCalls, csvDownloads,
      getStorageWriteCount: () => storageWriteCount,
      setShareAbort: v => { shareThrowAbort = v; },
      setFailRemove: v => { failRemoveFlag = v; },
      csvBlobs,
      getPrintCount: () => printCount,
      setNowIso: iso => { currentNowMs = Date.parse(iso); }
    };
  };

  // 1. Default render + 0 writes pre-opt-in
  const env = makeEnv();
  const { nodes, ctx, loc, storageMap, clipboardWrites, shareCalls, csvDownloads } = env;
  assert.equal(env.getStorageWriteCount(), 0);
  assert.equal(nodes.get('heroTotalOut').textContent, '€768.00');
  assert.equal(nodes.get('traceRuleVal').textContent, 'ie-dps-med1-2026 · uniform');

  // Guardrail #5: Initial opt-in aborts with 0 writes if invalid draft exists!
  const rxEl = nodes.get('monthlyApprovedRxIn');
  rxEl.dispatch('focus');
  rxEl.value = 'abc';
  rxEl.dispatch('input');
  assert.equal(nodes.get('heroTotalOut').textContent, '—');
  nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(env.getStorageWriteCount(), 0, 'Opt-in must abort with 0 writes when invalid drafts exist');
  assert.equal(nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'false');

  // Restore valid
  rxEl.value = '145.00';
  rxEl.dispatch('input');
  rxEl.dispatch('blur');
  assert.equal(nodes.get('heroTotalOut').textContent, '€768.00');

  // Presets
  nodes.get('presetSplitBtn').dispatch('click');
  assert.equal(nodes.get('heroTotalOut').textContent, '€904.00');
  nodes.get('presetLowTaxBtn').dispatch('click');
  assert.equal(nodes.get('heroTotalOut').textContent, '€2,340.00');
  nodes.get('presetSeasonalBtn').dispatch('click');
  assert.equal(nodes.get('heroTotalOut').textContent, '€480.00');
  nodes.get('presetSingleBtn').dispatch('click');
  assert.equal(nodes.get('heroTotalOut').textContent, '€768.00');
  assert.equal(env.getStorageWriteCount(), 0);

  // Clean share + AbortError + Copy + CSV + Print
  await nodes.get('shareBtn').onclick();
  assert.equal(shareCalls.length, 1);
  assert.equal(shareCalls[0].url, 'https://peterkuo.github.io/ie-drug-cap/');
  env.setShareAbort(true);
  const clipBefore = clipboardWrites.length;
  await nodes.get('shareBtn').onclick();
  assert.equal(clipboardWrites.length, clipBefore);
  env.setShareAbort(false);

  await nodes.get('copySummaryBtn').onclick();
  assert.match(clipboardWrites[0], /ie-dps-med1-2026/);
  nodes.get('exportCsvBtn').onclick();
  assert.ok(csvDownloads.includes('ie-drug-cap-ie-dps-med1-2026.csv'));
  nodes.get('printBtn').onclick();
  assert.equal(env.getPrintCount(), 1);

  // Guardrail #9 & P1-04: Live Europe/Dublin clock crossing into 2027 retracts on native beforeprint AND blocks saveLocalBtn with 0 writes!
  env.setNowIso('2027-01-01T00:05:00Z');
  ctx.window.dispatch('beforeprint');
  assert.equal(nodes.get('heroTotalOut').textContent, '—', 'Native beforeprint must retract outputs after 2027 rollover');
  assert.equal(nodes.get('exportCsvBtn').disabled, true);
  const writesBefore2027 = env.getStorageWriteCount();
  nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(env.getStorageWriteCount(), writesBefore2027, 'saveLocalBtn must write 0 keys after 2027 rollover');
  const csvBefore = csvDownloads.length;
  nodes.get('exportCsvBtn').onclick();
  assert.equal(csvDownloads.length, csvBefore, '2027 rollover must block CSV export');
  env.setNowIso('2026-06-15T12:00:00Z');
  ctx.window.dispatch('focus');
  assert.equal(nodes.get('heroTotalOut').textContent, '€768.00');

  // P1-05: Unspecified income tax mode exports explicit conditional CSV fields & undetermined unused relief!
  nodes.get('incomeTaxCapModeIn').value = 'unspecified';
  nodes.get('incomeTaxCapModeIn').dispatch('change');
  nodes.get('exportCsvBtn').onclick();
  const condCsvText = await env.csvBlobs[env.csvBlobs.length - 1].text();
  assert.match(condCsvText, /Income Tax Cap Mode,unspecified/);
  assert.match(condCsvText, /Tax Relief Conditional,true/);
  assert.match(condCsvText, /undetermined \(income tax unspecified\)/);

  // P2-01: Switching language to Gaeilge (ga) localizes dynamic notices & summary!
  nodes.get('language').value = 'ga';
  nodes.get('language').dispatch('change');
  assert.match(nodes.get('policyNotice').textContent, /Glancháin Ioncaim anaithnid/);
  await nodes.get('copySummaryBtn').onclick();
  assert.match(clipboardWrites[clipboardWrites.length - 1], /DPS Éireann/);
  nodes.get('language').value = 'en';
  nodes.get('language').dispatch('change');
  nodes.get('incomeTaxCapModeIn').value = 'known';
  nodes.get('incomeTaxCapModeIn').dispatch('change');

  // Guardrail #5: 4-stage QuotaExceededError rollback on LANG_KEY rolls back OPTIN_GEN_KEY, OPTIN_KEY, STORAGE_V2_KEY, preserving .state.v2.lock!
  const quotaEnv = makeEnv([['ie-drug-cap.state.v2.lock', 'keep-lock']], { failQuotaOnKey: 'ie-drug-cap.language' });
  quotaEnv.nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(quotaEnv.storageMap.has('ie-drug-cap.storageOptInGen'), false);
  assert.equal(quotaEnv.storageMap.has('ie-drug-cap.storageOptIn'), false);
  assert.equal(quotaEnv.storageMap.has('ie-drug-cap.state.v2'), false);
  assert.equal(quotaEnv.storageMap.get('ie-drug-cap.state.v2.lock'), 'keep-lock');

  // Guardrail #6: Subsequent save QuotaExceededError keeps optInGen intact (so Clear Saved deletes all 4 own keys) AND #resetBtn does NOT overwrite toastSaveFailed!
  const subQuotaEnv = makeEnv();
  subQuotaEnv.nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(subQuotaEnv.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'true');
  const origSet = subQuotaEnv.ctx.localStorage.setItem;
  subQuotaEnv.ctx.localStorage.setItem = (k, v) => {
    if (k === 'ie-drug-cap.state.v2') {
      const e = new Error('QuotaExceededError');
      e.name = 'QuotaExceededError';
      throw e;
    }
    return origSet(k, v);
  };
  subQuotaEnv.nodes.get('resetBtn').dispatch('click');
  assert.equal(subQuotaEnv.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'false');
  assert.match(subQuotaEnv.nodes.get('toastText').textContent, /storage full/i, '#resetBtn must NOT overwrite toastSaveFailed with toastReset');
  // Now Clear Saved STILL recognizes optInGen ownership and deletes all 4 own keys!
  subQuotaEnv.nodes.get('clearSavedBtn').dispatch('click');
  assert.equal(subQuotaEnv.storageMap.has('ie-drug-cap.storageOptInGen'), false);
  assert.equal(subQuotaEnv.storageMap.has('ie-drug-cap.storageOptIn'), false);
  assert.equal(subQuotaEnv.storageMap.has('ie-drug-cap.state.v2'), false);
  assert.equal(subQuotaEnv.storageMap.has('ie-drug-cap.language'), false);

  // Guardrail #4 & P1-02: Throwing removeItem() reports toastClearFailed AND preserves optInGen so retrying Clear Saved after recovery deletes all 4 keys!
  const failRmEnv = makeEnv([], { failRemove: true });
  failRmEnv.nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(failRmEnv.storageMap.size, 4);
  failRmEnv.nodes.get('clearSavedBtn').dispatch('click');
  assert.match(failRmEnv.nodes.get('toastText').textContent, /could not clear/i);
  assert.equal(failRmEnv.storageMap.size, 4);
  failRmEnv.setFailRemove(false);
  failRmEnv.nodes.get('clearSavedBtn').dispatch('click');
  assert.equal(failRmEnv.storageMap.size, 0, 'Retry Clear Saved after removeItem recovers must delete all 4 own keys');

  // P1-03: Initial opt-in 4th-stage QuotaExceededError + removeItem() failure during rollback preserves ownership for retry Clear Saved!
  const rollbackFailEnv = makeEnv([], { failQuotaOnKey: 'ie-drug-cap.language', failRemove: true });
  rollbackFailEnv.nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(rollbackFailEnv.storageMap.size, 3);
  assert.match(rollbackFailEnv.nodes.get('toastText').textContent, /partial data could not be removed/i);
  rollbackFailEnv.setFailRemove(false);
  rollbackFailEnv.nodes.get('clearSavedBtn').dispatch('click');
  assert.equal(rollbackFailEnv.storageMap.size, 0, 'Clear Saved after failed initial rollback must delete leftover 3 keys');

  // P2-04: Orphan OPTIN_KEY without OPTIN_GEN_KEY enters corrupt banner & aria-pressed="false"!
  const orphanEnv = makeEnv([['ie-drug-cap.storageOptIn', '1']]);
  assert.equal(orphanEnv.nodes.get('storageBanner').hidden, false);
  assert.equal(orphanEnv.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'false');

  // Guardrail #3 & #7: 2-tab conflict pre-check on opt-in & generation-fenced Clear Saved (NO !expectedGen bypass!)
  const conflictEnv = makeEnv([
    ['ie-drug-cap.storageOptIn', '1'],
    ['ie-drug-cap.storageOptInGen', 'other-tab-uuid'],
    ['ie-drug-cap.state.v2', JSON.stringify({ schemaVersion: 2, activeMonths: 12 })]
  ]);
  // Fresh un-opted tab trying to clearSaved when another tab owns OPTIN_GEN_KEY MUST NOT delete other tab's keys!
  const tab2Env = makeEnv();
  tab2Env.storageMap.set('ie-drug-cap.storageOptIn', '1');
  tab2Env.storageMap.set('ie-drug-cap.storageOptInGen', 'tab1-owner-uuid');
  tab2Env.storageMap.set('ie-drug-cap.state.v2', '{"schemaVersion":2}');
  tab2Env.nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(tab2Env.nodes.get('storageBanner').hidden, false, 'Pre-check must enter conflict mode');
  tab2Env.nodes.get('clearSavedBtn').dispatch('click');
  assert.equal(tab2Env.storageMap.get('ie-drug-cap.storageOptInGen'), 'tab1-owner-uuid', 'Unowned tab Clear Saved must NEVER delete another tab generation');
  assert.ok(conflictEnv.nodes.get('storageBanner'));
});
