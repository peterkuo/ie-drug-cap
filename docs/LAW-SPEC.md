# LAW-SPEC — `ie-drug-cap` (`Ireland` `2026`)

> **Truth-First Constitution (R274 r3 #3431 生效)**：
> 1. **沒有經過查核的真實知識規格，不開發。**（寫任何 `descriptor.json`、`calc.js`、`app.js` 或 Oracle 之前，必須先完成本文件並通過 R0 獨立雙核。）
> 2. **沒有確認真實依據的變動，不修改既有計算規則。**（凡例行巡檢或外界回報異動，必先走「變更核實閘門」確認是否為已生效修法；只要確認本文件不合現況，即使舊自動化測試全綠，App 也必須連動修改。）
> 3. **Oracle 必須獨立推導自一次官方法源**，禁止從 `descriptor.json` 或程式執行結果反推標準答案。

---

## 1. Metadata & Effective Window

- **App Slug**: `ie-drug-cap`
- **Primary Model / Region**: `M20` (L2) · `IE` (`timeZone`: `Europe/Dublin`)
- **Active Law Window**: `2026-01-01` to `2026-12-31` (`reviewDue`: `2027-01-01`; `2026-12-31` is the 2026 tax-year model review horizon, not a statutory sunset date for S.I. 77/2022 or TCA 1997 §469)
- **R0 Status**: `R0-VERIFIED` · Checked At: `2026-12-30`
- **Rule pin**:
  - `ie-dps-2026` (`v2026.01.01`, in-force `2022-03-01`–`2026-12-31` review horizon, *Health Act 1970* §59(2) + *S.I. No. 577 of 2017* + *S.I. No. 77 of 2022 Health Services (Amendment) Regulations 2022*): **Drugs Payment Scheme (DPS)** monthly household cap = **`€80.00/calendar month`** (`8000n` cents; derived 12-month maximum `€960.00` when each calendar month independently reaches `€80.00`) per individual or family who is ordinarily resident in Ireland (intending ≥ 1 year) without a Medical Card. Not means-tested. Family registration covers: adult + spouse/cohabiting partner + dependent children **`<18`**, OR **`<23` in full-time education**, **OR aged `18+` (no upper age limit) who cannot maintain themselves due to a physical disability, intellectual disability, or mental health condition** (with medical report). Applies strictly **per calendar month** (never annualised) to HSE-approved prescribed drugs, medicines, and specified medical appliance rentals (CPAP, oxygen). Prescribed Hormone Replacement Therapy (HRT) for menopause/perimenopause is **`€0.00`** at participating pharmacies for DPS cardholders.
  - **DPS Single-Pharmacy Cap vs Split-Pharmacy Conditional Refund**: At a single GMS-contracted pharmacy, approved items are capped at `€80.00/mo` at point of sale. If prescriptions are split across multiple GMS pharmacies in a calendar month, excess paid above `€80.00` may be claimed via the **HSE DPS Refund Claim Form**, **strictly calculated on HSE approved DPS reimbursement prices** (not retail prices above the HSE reimbursement price — e.g., retail `€90` vs HSE reimbursement `€70` yields `€0` refund). Where pharmacy #1 already applied a partial DPS cap (`monthlyPharmacyCappedSavingsCents`), only the net upfront amount paid above `€80.00` (`max(0, upfrontPaid - €80)`) is conditionally refundable.
  - `ie-med1-s469-2026` (`v2026.01.01`, in-force `2026-01-01`–`2026-12-31` review horizon, *Taxes Consolidation Act 1997* §469 + Revenue *Tax and Duty Manual Part 15-01-12* (March 2026) + Revenue *Notes for Guidance Part 15*): **Health Expenses Tax Relief** (formerly paper **Form Med 1**, now claimed online via **Revenue myAccount** / **ROS**) grants **`20%` standard-rate Income Tax relief** on qualifying **unreimbursed** health expenses.
  - **Taxpayer / Payer Unit (`TCA 1997 §469(3)(a)`)**: While DPS aggregates across a household, `§469` relief belongs strictly to the **individual who actually paid** the qualifying expenses (except married couples / civil partners under **Joint Assessment** per `§469(3)(a)`). This calculator models a **single paying taxpayer OR a jointly-assessed married/civil-partner couple** paying the entered expenses; cohabiting partners who split costs must enter only their own paid share separately.
  - **Qualifying Expenses, Reimbursements & 2026 CCS (`§469(3)(c)`, 2026 TDM §3.2)**: Qualifying expenses include net out-of-pocket prescribed medicines (prescribed by a registered medical practitioner, dentist, or qualifying **2026 Common Conditions Service (CCS) pharmacist**; for DPS items, only actual net out-of-pocket paid up to `€80/mo` — never the DPS-covered excess), GP/consultant/CCS pharmacist consultation fees, hospital/diagnostic procedures (on practitioner advice), non-routine dental (**Form Med 2**; separate Med 2 required per tax year for multi-year treatment), and physiotherapy/appliances prescribed or referred by a practitioner. All reimbursements **already received OR receivable/expected** (`§469(3)(c)`) from HSE/DPS, private health insurance, public authorities, or compensation MUST be deducted before applying `20%`.
  - **Non-Refundable Income Tax Credit Cap**: `§469` relief reduces **net Irish Income Tax liability** (after other non-refundable tax credits) and **cannot refund USC or PRSI** or carry forward unused relief. When available net Income Tax liability is **known** (`incomeTaxCapMode = 'known'`), estimated relief = `min(theoreticalMaxTaxRelief, availableIncomeTax)`. When **unknown** (`incomeTaxCapMode = 'unspecified'`), the calculator outputs `theoreticalMaxTaxRelief` and flags `estimatedNetOutOfPocketConditional` explicitly as a **conditional estimate assuming sufficient net Income Tax liability** (distinguishing tax reduction from cash refund).
  - **4-Year Claim Window, `§469(5)` Election & Receipts**: Claims must be made within **4 years** of the end of the selected claim tax year (`2026` deadline: `2030-12-31`; under `§469(5)`, expenses paid in a later year may be elected into the year treatment was received, subject to consistency). Retain receipts and Form Med 2 for **6 years** (paper originals not required if qualifying images are uploaded to **Revenue Receipts Tracker** in `myAccount`).
  - **Scope exclusions**: Nursing home care at marginal Income Tax rate (up to `40%`, requiring 24-hour on-site nursing care), Medical Card prescription charges (`€1.50/item`, `€15/mo` cap under-70; `€1.00/item`, `€10/mo` cap over-70; plus statutory exemptions), Long-Term Illness (LTI) Scheme, High-Tech Drug Scheme, routine dental (fillings, extractions, scaling, dentures), routine ophthalmic (eye tests, glasses, contact lenses), non-reconstructive cosmetic surgery, non-prescribed OTC items, HSE reimbursement-price vs retail-markup variance disputes, and kidney-patient / coeliac / diabetic flat-rate allowance schedules are explicitly out of scope.
  - **Fail-closed validation**: Refuse calculation and retract outputs on negative/non-numeric inputs, `activeMonths` outside `1..12` (or invalid 12-month array), or cross-field contradictions (`qualifyingReimbursements > grossQualifyingHealthExpenses`, `splitPharmacies === true` when `dpsRegistered === false`, `monthlyPharmacyCappedSavings > max(0, monthlyApprovedRx - 8000n)`, or `monthlyPharmacyCappedSavings > 0` when `splitPharmacies === false`).
- **Review**: Independently audited against Irish primary legislation (`irishstatutebook.ie`), HSE (`hse.ie`), Revenue Commissioners (`revenue.ie` + 2026 TDM 15-01-12 + Notes for Guidance Part 15), and Citizens Information (`citizensinformation.ie`) + Codex R0 dual-audit (`01a2c793-6e47-7313-a01f-5e63ea1f9be5`). All 5 P1 and 6 P2 findings resolved.

---

## 2. Official Primary Sources（一次官方法源）

| # | Authority / Statute / Gazette | Effective Window | Status | Official URL |
|---|---|---|---|---|
| S1 | Oireachtas — *Health Act, 1970* (No. 1 of 1970), Section 59 (as amended) & *Health Services (Drug Payment Scheme) Regulations 2017* (**S.I. No. 577 of 2017**) — statutory framework for the Drugs Payment Scheme | `2017-12-13` – `2026-12-31` | `in-force` | https://www.irishstatutebook.ie/eli/2017/si/577/made/en/pdf |
| S2 | Minister for Health — *Health Services (Amendment) Regulations 2022* (**S.I. No. 77 of 2022**, signed `2022-02-21`, operative `2022-03-01`) — sets DPS monthly household threshold at **`€80.00`** | `2022-03-01` – `2026-12-31` | `in-force` | https://www.irishstatutebook.ie/eli/2022/si/77/made/en/print |
| S3 | Oireachtas — *Taxes Consolidation Act, 1997* (No. 39 of 1997), **Section 469** (as amended) & Revenue *Notes for Guidance — Part 15* (incl. `§469(3)(a)` joint assessment, `§469(3)(c)` received & receivable reimbursements, `§469(5)` year-of-treatment election) | `1997-11-30` – `2026-12-31` | `in-force` | https://www.revenue.ie/en/tax-professionals/documents/notes-for-guidance/tca/part15.pdf |
| S4 | Health Service Executive (`hse.ie`) — *Drugs Payment Scheme Card* (`€80/calendar month` cap, family definition incl. `<18`, `<23` full-time education, and `18+` incapacitated dependent children, no means test, approved items) | `2022-03-01` – `2026-12-31` | `in-force` | https://www2.hse.ie/services/schemes-allowances/drugs-payment-scheme/card/ |
| S5 | Health Service Executive (`hse.ie`) — *Drugs Payment Scheme Refunds* & *Free HRT Scheme* (split-pharmacy refund rules, HSE approved reimbursement price basis, retail vs reimbursement price caveat, free HRT at participating pharmacies) | `2025-06-01` – `2026-12-31` | `in-force` | https://www2.hse.ie/services/schemes-allowances/drugs-payment-scheme/refunds/ |
| S6 | Revenue Commissioners (`revenue.ie`) — *Tax and Duty Manual Part 15-01-12 (Health Expenses — Qualifying Expenses)* (March 2026 update, incl. §3.2 2026 Common Conditions Service pharmacist consultations/prescriptions, practitioner referrals, Form Med 2, routine dental/ophthalmic exclusions) | `2026-01-01` – `2026-12-31` | `in-force` | https://www.revenue.ie/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-15/15-01-12.pdf |
| S7 | Revenue Commissioners (`revenue.ie`) — *Health expenses*, *How to claim*, *Tax credits*, *Four-year rule*, and *Receipts Tracker* (`20%` standard rate, nursing home marginal rate up to `40%`, non-refundable Income Tax credit cap / no USC or PRSI refund, myAccount/ROS replacing retired Form Med 1, 4-year window, 6-year retention / Receipts Tracker) | `2026-01-01` – `2026-12-31` | `in-force` | https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/health-and-age/health-expenses/index.aspx |
| S8 | Health Service Executive (`hse.ie`) — *Medical Card Prescription Charges* (`€1.50/item` / `€15/mo` cap under-70; `€1.00/item` / `€10/mo` cap over-70; exemptions — out-of-scope reference) | `2026-01-01` – `2026-12-31` | `in-force` | https://www2.hse.ie/services/schemes-allowances/medical-cards/about-the-medical-card/prescription-charges/ |

---

## 3. Statutory Parameters, Tables & Calculation Semantics

### 3.1 Parameters & Thresholds (`2026`)

| Parameter | `2026` Statutory Value | Statutory Basis |
|---|---|---|
| **DPS Monthly Household Cap** | **`€80.00` / calendar month** (`8000n` cents; derived 12-month max `€960.00` if every month reaches `€80.00`) | S1, S2 (`S.I. 77/2022`), S4 |
| **DPS Household Unit** | Individual + spouse/cohabiting partner + dependent children **`<18`**, **`<23` in full-time education**, **OR `18+` (no upper age limit) unable to maintain themselves due to physical/intellectual disability or mental health condition** (with medical report) | S4 |
| **DPS Means Test / Residency** | **No means test**; ordinarily resident in Ireland (intending ≥ 1 year) without a Medical Card | S1, S4 |
| **DPS Covered Items** | HSE-approved prescribed drugs, medicines, and specified appliance rentals (CPAP, oxygen); prescribed HRT for menopause/perimenopause is **`€0.00`** at participating pharmacies | S2, S4, S5 |
| **DPS Split-Pharmacy Refund** | Conditional estimate on excess paid above `€80.00/calendar month` via **HSE DPS Refund Claim Form**, strictly calculated on **HSE approved DPS reimbursement prices** at GMS-contracted pharmacies (excess retail markup over HSE price is non-refundable) | S5 |
| **Revenue Health Expenses Tax Relief Rate (`§469`)** | **`20%`** (Standard Rate of Income Tax) on qualifying unreimbursed health expenses | S3, S6, S7 |
| **Taxpayer / Payer Unit (`§469(3)(a)`)** | Single paying taxpayer OR jointly-assessed married/civil-partner couple paying the entered expenses (cohabiting partners claim their own paid shares separately) | S3, S7 |
| **Nursing Home Care Exception** | **Marginal (highest) Income Tax rate (up to `40%`)** for approved 24-hour on-site nursing care *(out of scope for this 20% calculator)* | S3, S7 |
| **De Minimis / Disallowance Threshold** | **`€0.00`** (no initial excess/disallowance) | S3, S6 |
| **Reimbursement Deduction Rule (`§469(3)(c)`)** | **100% of received AND receivable/expected reimbursements deducted** before applying `20%` (DPS cap savings/refunds, private health insurance, public grants, compensation) | S3, S6, S7 |
| **Non-Refundable Income Tax Credit Cap** | Cannot exceed taxpayer's **available net Irish Income Tax liability** after other non-refundable credits (**`€0.00`** refund from USC or PRSI; no carry-forward). When unknown, outputs theoretical maximum relief and conditional net out-of-pocket only. | S3, S7 |
| **Claim Window, `§469(5)` & Receipts** | **4 years** from end of selected claim tax year (`2026` deadline: `2030-12-31`; `§469(5)` allows electing year of treatment for cross-year payments); claimed online via **Revenue myAccount** / **ROS** (paper Form Med 1 retired); retain receipts & annual Form Med 2 for **6 years** (paper originals not needed if uploaded to **Receipts Tracker**) | S3, S6, S7 |

### 3.2 Formula, Calculation Order & Exact BigInt Rational Rounding

All monetary arithmetic is performed in **exact `BigInt` integer euro cents** (`€1.00 = 100n`; zero IEEE-754 floats).

1. **Model Precision Policy (Nearest-Cent Half-Up)**:
   - `roundHalfUpCents(num, den) = (num * 2n + den) / (den * 2n)` (for `num >= 0n, den > 0n`).
   - Note: This is a deterministic model precision policy (Revenue does not publish a statutory annual cent-rounding algorithm for `§469`). Note also that `20%` (`1/5`) of integer euro cents produces only `.0, .2, .4, .6, .8` cents (never an exact `.5` cent tie).
   - Applied once to the annual `20%` standard-rate relief: `theoreticalMaxTaxReliefCents = roundHalfUpCents(netQualifyingHealthCents * 20n, 100n)`.
2. **Drugs Payment Scheme (DPS) Calendar-Month Cap (`S1, S2, S4, S5`)**:
   - Let `DPS_MONTHLY_CAP_CENTS = 8000n` (`€80.00`).
   - Inputs represent **HSE-approved DPS reimbursement prices** (`monthlyApprovedRxCents >= 0n`). Supports:
     - **Uniform Monthly Mode**: `activeMonths ∈ {1..12}` with identical `monthlyApprovedRxCents` in each active month, OR
     - **Two-Tier Seasonal Mode (`variable`)**: `peakMonths ∈ {0..12}` @ `peakMonthlyRxCents` + `lowMonths ∈ {0..12}` @ `lowMonthlyRxCents`, with `1 <= peakMonths + lowMonths <= 12`.
   - For split-pharmacy claims (`splitPharmacies === true`), optional `monthlyPharmacyCappedSavingsCents` (`>= 0n`, default `0n`; must be `<= max(0n, maxTierMonthlyRx - 8000n)`) records any DPS cap discount already applied at point of sale by pharmacy #1 per month; in two-tier seasonal mode, each tier applies `tierPharmacyCapped = min(monthlyPharmacyCappedSavingsCents, tierExcessAbove80)` so both peak and low months above `€80.00` deduct pharmacy-capped savings accurately (e.g., 2 peak months @ `€150` + 4 low months @ `€120` with `€30/mo` capped → gross `€780`, upfront `€600`, conditional HSE refund `€120`).
   - For each calendar month `m`:
     - If `dpsRegistered === true`:
       - `monthNetApprovedRxCents[m] = min(monthApprovedRxCents[m], 8000n)`
       - `monthDpsSavingsCents[m] = max(0n, monthApprovedRxCents[m] - 8000n)`
       - `monthMissedDpsSavingsCents[m] = 0n`
       - If `splitPharmacies === true`:
         - `monthUpfrontPaidCents[m] = monthApprovedRxCents[m] - monthPharmacyCappedSavingsCents[m]`
         - `monthHseRefundEstCents[m] = max(0n, monthUpfrontPaidCents[m] - 8000n)` *(conditional estimate assuming retail price = HSE approved reimbursement price at GMS-contracted pharmacies)*
       - Else (single GMS pharmacy):
         - `monthUpfrontPaidCents[m] = monthNetApprovedRxCents[m]`
         - `monthHseRefundEstCents[m] = 0n` *(capped at point of sale)*
     - If `dpsRegistered === false`:
       - `monthNetApprovedRxCents[m] = monthApprovedRxCents[m]`
       - `monthDpsSavingsCents[m] = 0n`
       - `monthMissedDpsSavingsCents[m] = max(0n, monthApprovedRxCents[m] - 8000n)`
       - `monthUpfrontPaidCents[m] = monthApprovedRxCents[m]`
       - `monthHseRefundEstCents[m] = 0n`
   - Annual DPS totals:
     - `annualGrossApprovedRxCents = Σ monthApprovedRxCents[m]`
     - `annualNetApprovedRxCents = Σ monthNetApprovedRxCents[m]`
     - `annualDpsSavingsCents = Σ monthDpsSavingsCents[m]`
     - `annualMissedDpsSavingsCents = Σ monthMissedDpsSavingsCents[m]`
     - `annualHseRefundEstCents = Σ monthHseRefundEstCents[m]`
     - `monthsExceedingCapCount = count(m where monthApprovedRxCents[m] > 8000n)`
     - `monthsAtOrAboveCapCount = count(m where monthApprovedRxCents[m] >= 8000n)`
3. **Non-DPS Prescription & Excluded Expenses Classification (`S3, S5, S6`)**:
   - `annualPrescribedNonDpsCents` (`>= 0n`): Medicines prescribed by a registered medical practitioner, dentist, or qualifying **2026 Common Conditions Service (CCS) pharmacist** that are NOT on the HSE DPS reimbursement list. Does **NOT** count toward `€80.00/mo` DPS cap; **DOES qualify** for `20%` Revenue `§469` tax relief.
   - `otherQualifyingMedicalCents = annualGpConsultantCents + annualHospitalDiagnosticCents + annualNonRoutineDentalMed2Cents + annualPhysioMaternityOtherCents` (each `>= 0n`; includes qualifying 2026 CCS pharmacist consultation fees, practitioner-referred diagnostics/physiotherapy/appliances, and Form Med 2 non-routine dental).
   - `annualOtcUnapprovedCents` (`>= 0n`): Non-prescribed OTC products, routine dental, routine ophthalmic, or non-qualifying cosmetic expenses. Excluded from BOTH DPS cap and `§469` relief.
4. **Revenue Health Expenses 20% Tax Relief & Non-Refundable Credit Cap (`S3, S6, S7`)**:
   - **Taxpayer scope**: Single paying taxpayer OR jointly-assessed married/civil-partner couple (`§469(3)(a)`).
   - `qualifyingRxOutOfPocketCents = annualNetApprovedRxCents + annualPrescribedNonDpsCents` *(DPS-covered excess above `€80.00/mo` is NEVER eligible for `§469` relief)*.
   - `grossQualifyingHealthCents = qualifyingRxOutOfPocketCents + otherQualifyingMedicalCents`
   - `reimbursementsCents = annualInsuranceReimbursementCents + annualOtherGrantsReimbursementCents` *(covers BOTH already received AND receivable/expected reimbursements under `§469(3)(c)`)*.
     - Validation gate: reject if `reimbursementsCents > grossQualifyingHealthCents`.
   - `netQualifyingHealthCents = grossQualifyingHealthCents - reimbursementsCents`
   - `theoreticalMaxTaxReliefCents = roundHalfUpCents(netQualifyingHealthCents * 20n, 100n)`
   - **Income Tax Liability Cap (`incomeTaxCapMode ∈ {'known', 'unspecified'}`)**:
     - If `incomeTaxCapMode === 'known'` (with `availableIncomeTaxCents >= 0n`, representing net Irish Income Tax liability remaining after other non-refundable credits, excluding USC & PRSI):
       - `estimatedTaxReliefCents = min(theoreticalMaxTaxReliefCents, availableIncomeTaxCents)`
       - `unusedTaxReliefCents = theoreticalMaxTaxReliefCents - estimatedTaxReliefCents`
       - `taxReliefIsConditional = false`
     - If `incomeTaxCapMode === 'unspecified'`:
       - `estimatedTaxReliefCents = theoreticalMaxTaxReliefCents` *(labelled explicitly as **Theoretical Max Relief — Conditional on Sufficient Net Income Tax**)*
       - `unusedTaxReliefCents = 0n`
       - `taxReliefIsConditional = true`
5. **Combined Out-of-Pocket & Savings Accounting Identity**:
   - `totalGrossHealthcareSpendCents = annualGrossApprovedRxCents + annualPrescribedNonDpsCents + otherQualifyingMedicalCents + annualOtcUnapprovedCents`
   - `totalCombinedSavingsCents = annualDpsSavingsCents + reimbursementsCents + estimatedTaxReliefCents`
   - `finalNetOutOfPocketCents = totalGrossHealthcareSpendCents - totalCombinedSavingsCents`
   - Exact invariant: `finalNetOutOfPocketCents === (netQualifyingHealthCents - estimatedTaxReliefCents) + annualOtcUnapprovedCents` (labelled conditional when `taxReliefIsConditional === true`).

### 3.3 Eligibility, Exceptions & Exclusions

- **DPS Eligibility (`S4`)**: Ordinarily resident in Ireland (≥ 1 year) without a Medical Card; no means test; covers adult + spouse/partner + children `<18`, `<23` in full-time education, or `18+` incapacitated dependent children (with medical report).
- **§469 Tax Relief Eligibility (`S3, S6, S7`)**: Paid by the claimant (or spouse/civil partner under Joint Assessment per `§469(3)(a)`) with available net Irish Income Tax liability.
- **Exclusions**:
  1. **Nursing home care** (marginal rate up to `40%`, requiring 24-hour on-site nursing care).
  2. **Medical Card** (`€1.50/item`, `€15/mo` cap under-70; `€1.00/item`, `€10/mo` cap over-70; plus statutory exemptions) and **Long-Term Illness (LTI) Scheme**.
  3. **Routine dental** (fillings, extractions, scaling, dentures), **routine ophthalmic** (eye tests, glasses, contact lenses), **non-reconstructive cosmetic surgery**, and **non-prescribed OTC products**.
  4. **HSE reimbursement price variance**: Retail pharmacy markups above the HSE approved DPS reimbursement price are not refundable by HSE.

---

## 4. Independent Ground-Truth Spot Checks（9 筆獨立手算官方算例）

> Derived directly from Section 2–3 primary statutory text BEFORE coding (exact `BigInt` euro-cent arithmetic; all cases assume a single paying taxpayer or jointly-assessed married/civil-partner couple under `TCA 1997 §469(3)(a)`):

1. **Case 1 (Single-Pharmacy DPS Household Above €80/mo + Standard 20% Relief, Known Net Income Tax)**: `dpsRegistered = true`, `splitPharmacies = false`, `activeMonths = 12`, `monthlyApprovedRx = €145.00`, `annualPrescribedNonDps = €0.00`, `otherQualifyingMedical = €0.00`, `annualOtcUnapproved = €0.00`, `reimbursements = €0.00`, `incomeTaxCapMode = known`, `availableIncomeTax = €5,000.00` → Annual Gross Approved Rx = `12 × €145.00` = **`€1,740.00`**; Net Approved Rx = `12 × €80.00` = **`€960.00`**; Annual DPS Savings = `12 × €65.00` = **`€780.00`** (`monthsExceedingCapCount = 12`, HSE Refund Est = `€0.00`); Net Qualifying Health (`§469`) = **`€960.00`** (NOT `€1,740.00`); 20% Tax Relief = `20% × €960.00` = **`€192.00`**; Total Combined Savings = **`€972.00`**; Final Net Out-of-Pocket = `€1,740.00 - €972.00` = **`€768.00`** (`€64.00/mo` effective).
2. **Case 2 (Below €80/mo DPS Cap — No DPS Savings, Only 20% Tax Relief)**: `dpsRegistered = true`, `splitPharmacies = false`, `activeMonths = 12`, `monthlyApprovedRx = €55.00`, `annualGpConsultant = €240.00`, `reimbursements = €0.00`, `incomeTaxCapMode = known`, `availableIncomeTax = €3,000.00` → Annual Gross & Net Approved Rx = `12 × €55.00` = **`€660.00`**; Annual DPS Savings = **`€0.00`** (`monthsExceedingCapCount = 0`); Net Qualifying Health = `€660.00 + €240.00` = **`€900.00`**; 20% Tax Relief = `20% × €900.00` = **`€180.00`**; Final Net Out-of-Pocket = `€900.00 - €180.00` = **`€720.00`**.
3. **Case 3 (Split Pharmacies — Conditional HSE DPS Refund + Partial Private Insurance Reimbursement)**: `dpsRegistered = true`, `splitPharmacies = true`, `activeMonths = 6`, `monthlyApprovedRx = €130.00` (assuming HSE approved reimbursement prices = retail, `monthlyPharmacyCappedSavings = €0.00`), `annualGpConsultant = €600.00`, `annualHospitalDiagnostic = €400.00`, `annualInsuranceReimbursement = €350.00` (received + expected per `§469(3)(c)`), `incomeTaxCapMode = known`, `availableIncomeTax = €4,000.00` → Annual Gross Approved Rx = `6 × €130.00` = **`€780.00`** (paid upfront); Net Approved Rx = `6 × €80.00` = **`€480.00`**; Annual DPS Savings = **`€300.00`**; Conditional HSE DPS Refund Est = **`€300.00`** (note: if Pharmacy 1 already capped `€20/mo` at point of sale, `monthlyPharmacyCappedSavings = €20.00` → upfront paid = `€110/mo`, conditional HSE refund = `€30/mo` = `€180.00`); Gross Qualifying Health = `€480.00 + €600.00 + €400.00` = **`€1,480.00`**; Less Insurance Reimbursement = `-€350.00` → Net Qualifying Health = **`€1,130.00`**; 20% Tax Relief = **`€226.00`**; Combined Savings = `€300.00 + €350.00 + €226.00` = **`€876.00`**; Final Net Out-of-Pocket = `€1,780.00 - €876.00` = **`€904.00`**.
4. **Case 4 (Non-Refundable Income Tax Liability Cap — €120 Available Net Income Tax, USC/PRSI Non-Refundable)**: `dpsRegistered = true`, `activeMonths = 12`, `monthlyApprovedRx = €100.00`, `annualNonRoutineDentalMed2 = €1,500.00` (Form Med 2), `reimbursements = €0.00`, `incomeTaxCapMode = known`, `availableIncomeTax = €120.00` → Annual Gross Approved Rx = **`€1,200.00`**; Net Approved Rx = **`€960.00`**; DPS Savings = **`€240.00`**; Net Qualifying Health = `€960.00 + €1,500.00` = **`€2,460.00`**; Theoretical Max 20% Relief = **`€492.00`**; Estimated Relief (capped) = `min(€492.00, €120.00)` = **`€120.00`**; Unused Relief = **`€372.00`** (cannot refund USC/PRSI or carry forward); Final Net Out-of-Pocket = `€2,700.00 - (€240.00 + €120.00)` = **`€2,340.00`**.
5. **Case 5 (Zero Available Net Income Tax — €0.00 Tax Relief, Non-Means-Tested DPS Cap Still Applies)**: `dpsRegistered = true`, `activeMonths = 12`, `monthlyApprovedRx = €180.00`, `annualGpConsultant = €300.00`, `incomeTaxCapMode = known`, `availableIncomeTax = €0.00` → Annual Gross Approved Rx = **`€2,160.00`**; Net Approved Rx = **`€960.00`**; DPS Savings = **`€1,200.00`**; Net Qualifying Health = **`€1,260.00`**; Theoretical Max 20% Relief = **`€252.00`**; Estimated Relief = **`€0.00`**; Unused Relief = **`€252.00`**; Final Net Out-of-Pocket = `€2,460.00 - €1,200.00` = **`€1,260.00`**.
6. **Case 6 (Mixed Expense Classification: Approved DPS Rx + Prescribed Non-DPS / 2026 CCS Rx + Excluded OTC / Routine Dental)**: `dpsRegistered = true`, `activeMonths = 12`, `monthlyApprovedRx = €95.00`, `annualPrescribedNonDps = €360.00` (practitioner or 2026 CCS pharmacist prescribed, non-DPS), `annualOtcUnapproved = €420.00` (OTC + routine dental/ophthalmic), `reimbursements = €0.00`, `incomeTaxCapMode = known`, `availableIncomeTax = €5,000.00` → Annual Gross Approved Rx = **`€1,140.00`**; Net Approved Rx = **`€960.00`**; DPS Savings = **`€180.00`**; Net Qualifying Health (`§469`) = `€960.00 + €360.00` = **`€1,320.00`** (`€420.00` excluded from both DPS and `§469`); 20% Tax Relief = **`€264.00`**; Total Gross Spend = **`€1,920.00`**; Final Net Out-of-Pocket = `€1,920.00 - (€180.00 + €264.00)` = **`€1,476.00`**.
7. **Case 7 (Unregistered for DPS — No DPS Refund Claimable/Expected Under `§469(3)(c)`, Missed Savings Diagnostic)**: `dpsRegistered = false`, `splitPharmacies = false`, `activeMonths = 12`, `monthlyApprovedRx = €150.00` (premise: unregistered and no retroactive DPS refund receivable under `§469(3)(c)`), `reimbursements = €0.00`, `incomeTaxCapMode = known`, `availableIncomeTax = €5,000.00` → Annual Gross & Net Approved Rx = **`€1,800.00`**; Actual DPS Savings = **`€0.00`**; Missed DPS Savings = `12 × €70.00` = **`€840.00`**; Net Qualifying Health = **`€1,800.00`**; 20% Tax Relief = **`€360.00`**; Final Net Out-of-Pocket (without DPS) = **`€1,440.00`** (vs **`€768.00`** with DPS — net saving of **`€672.00/yr`** from registering).
8. **Case 8 (Exact Model Rounding Precision Boundary — Odd-Cent Qualifying Spend, Conditional Unknown Income Tax Mode)**: `dpsRegistered = true`, `activeMonths = 1`, `monthlyApprovedRx = €63.13` (`6313n`), `reimbursements = €0.00`, `incomeTaxCapMode = unspecified` → Net Qualifying Health = **`€63.13`**; Exact `20%` = `1262.6` cents → Model nearest-cent half-up rounds to **`€12.63`** (Theoretical Max Relief; `taxReliefIsConditional = true`); Conditional Net Out-of-Pocket = `€63.13 - €12.63` = **`€50.50`** (companion check: `€63.12` → `1262.4` cents → **`€12.62`**, Conditional Net = **`€50.50`**).
9. **Case 9 (Variable 12-Month Schedule — Strict Calendar-Month Cap Independence)**: `dpsRegistered = true`, `splitPharmacies = false`, 12-month approved Rx = `[€160, €160, €160, €40, €40, €40, €40, €40, €40, €40, €40, €40]` (3 peak months @ `€160.00`, 9 low months @ `€40.00`; annual gross = `€840.00`, average `€70.00/mo < €80.00/mo`), `reimbursements = €0.00`, `incomeTaxCapMode = known`, `availableIncomeTax = €2,000.00` → Peak months: Net = `3 × €80.00 = €240.00`, DPS Savings = `3 × €80.00 = €240.00`; Low months: Net = `9 × €40.00 = €360.00`, DPS Savings = `€0.00`; Annual Net Approved Rx = **`€600.00`**; Annual DPS Savings = **`€240.00`** (`monthsExceedingCapCount = 3`, `monthsAtOrAboveCapCount = 3`); 20% Tax Relief = **`€120.00`**; Final Net Out-of-Pocket = `€840.00 - (€240.00 + €120.00)` = **`€480.00`**.

---

## 5. Uncertainties & Open Questions

- None.

---

## 6. Change Verification Gate Log（既有 App 變更核實紀錄）

| Date | Reported Change | Classification | Primary Evidence | Action Taken |
|---|---|---|---|---|
| `2026-12-30` | Initial R0 statutory research + Codex R0 dual-audit (`01a2c793-6e47-7313-a01f-5e63ea1f9be5`) fixes: split-pharmacy conditional refund & pharmacy-capped offset (`P1-01`), `18+` incapacitated adult dependent children (`P1-02`), known vs unknown available net Income Tax cap (`P1-03`), `§469(3)(a)` single-payer / jointly-assessed unit (`P1-04`), `§469(3)(c)` received + receivable reimbursements & 2026 Common Conditions Service pharmacist prescriptions (`P1-05`), plus `S.I. 577/2017`, `2026-03` TDM `15-01-12`, `§469(5)` election, Receipts Tracker, Medical Card over-70 cap, `monthsExceedingCapCount`, and model rounding policy (`P2-01..P2-06`) | `verified-enacted-in-force` | S1, S2, S3, S4, S5, S6, S7, S8 | Updated `docs/LAW-SPEC.md`, closed Section 5, marked `R0-VERIFIED`; cleared for build |
