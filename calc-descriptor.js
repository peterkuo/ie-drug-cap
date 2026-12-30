'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "ie-drug-cap",
  "revision": "1.1.0",
  "mode": "production",
  "templates": [
    "A",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "IE",
    "jurisdiction": "Ireland",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Oireachtas / HSE / Revenue Commissioners — Health Act 1970 §59(2), S.I. No. 577/2017, S.I. No. 77/2022 (€80/mo DPS cap), Taxes Consolidation Act 1997 §469 & Revenue TDM Part 15-01-12 (March 2026)",
    "officialUrl": "https://www2.hse.ie/services/schemes-allowances/drugs-payment-scheme/card/",
    "checkedAt": "2026-12-30",
    "timeZone": "Europe/Dublin",
    "sources": [
      "irishstatutebook.ie — Health Act 1970 §59(2), S.I. No. 577/2017 (Health Services Drug Payment Scheme Regulations 2017), and S.I. No. 77/2022 (€80.00/calendar month household threshold eff. 2022-03-01).",
      "hse.ie — Drugs Payment Scheme Card & Refunds (family unit incl. spouse/partner, children <18, <23 in full-time education, and 18+ incapacitated dependent children; HSE approved reimbursement price basis; free HRT).",
      "revenue.ie — Taxes Consolidation Act 1997 §469, Notes for Guidance Part 15 (§469(3)(a) joint assessment, §469(3)(c) received + receivable reimbursements, §469(5) year-of-treatment election), and March 2026 TDM Part 15-01-12 (20% standard rate, 2026 Common Conditions Service pharmacist consultations/prescriptions, Form Med 2, myAccount/ROS, 4-year rule, 6-year retention / Receipts Tracker)."
    ],
    "exclusions": [
      "Nursing home care at marginal Income Tax rate (up to 40%, requiring 24-hour on-site nursing care) is out of scope.",
      "Medical Card (€1.50/item €15/mo under-70; €1.00/item €10/mo over-70; plus exemptions), Long-Term Illness (LTI) Scheme, and High-Tech Drug Scheme are out of scope.",
      "Routine dental (fillings, extractions, scaling, dentures), routine ophthalmic (eye tests, glasses, contact lenses), non-reconstructive cosmetic surgery, non-prescribed OTC items, and HSE reimbursement-price vs retail-markup disputes are excluded."
    ],
    "assumptions": [
      "All arithmetic uses exact BigInt integer euro cents (zero floats); nearest-cent HALF_UP is a deterministic model precision policy.",
      "Models a single paying taxpayer or jointly-assessed married/civil-partner couple under TCA 1997 §469(3)(a); cohabiting partners must enter only their own paid share.",
      "Split-pharmacy HSE refund is a conditional estimate assuming retail price equals HSE approved DPS reimbursement price at GMS-contracted pharmacies."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "ie-dps-med1-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "ie2026"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "scheduleMode",
      "type": "enum",
      "options": [
        "uniform",
        "variable"
      ],
      "default": "uniform",
      "privacy": "public",
      "required": true
    },
    {
      "id": "dpsRegistered",
      "type": "enum",
      "options": [
        "1",
        "0"
      ],
      "default": "1",
      "privacy": "private",
      "required": true
    },
    {
      "id": "splitPharmacies",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "activeMonths",
      "type": "integer",
      "min": "1",
      "max": "12",
      "default": "12",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "monthlyApprovedRxEur",
      "type": "money",
      "min": "0",
      "max": "2500000",
      "default": "145.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "monthlyPharmacyCappedSavingsEur",
      "type": "money",
      "min": "0",
      "max": "2500000",
      "default": "0.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "peakMonths",
      "type": "integer",
      "min": "0",
      "max": "12",
      "default": "3",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "peakMonthlyRxEur",
      "type": "money",
      "min": "0",
      "max": "2500000",
      "default": "160.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "lowMonths",
      "type": "integer",
      "min": "0",
      "max": "12",
      "default": "9",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "lowMonthlyRxEur",
      "type": "money",
      "min": "0",
      "max": "2500000",
      "default": "40.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "annualPrescribedNonDpsEur",
      "type": "money",
      "min": "0",
      "max": "25000000",
      "default": "0.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "annualGpConsultantEur",
      "type": "money",
      "min": "0",
      "max": "25000000",
      "default": "0.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "annualHospitalDiagnosticEur",
      "type": "money",
      "min": "0",
      "max": "25000000",
      "default": "0.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "annualNonRoutineDentalMed2Eur",
      "type": "money",
      "min": "0",
      "max": "25000000",
      "default": "0.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "annualPhysioMaternityOtherEur",
      "type": "money",
      "min": "0",
      "max": "25000000",
      "default": "0.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "annualOtcUnapprovedEur",
      "type": "money",
      "min": "0",
      "max": "25000000",
      "default": "0.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "annualInsuranceReimbursementEur",
      "type": "money",
      "min": "0",
      "max": "25000000",
      "default": "0.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "annualOtherGrantsReimbursementEur",
      "type": "money",
      "min": "0",
      "max": "25000000",
      "default": "0.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "incomeTaxCapMode",
      "type": "enum",
      "options": [
        "known",
        "unspecified"
      ],
      "default": "known",
      "privacy": "private",
      "required": true
    },
    {
      "id": "availableIncomeTaxEur",
      "type": "money",
      "min": "0",
      "max": "50000000",
      "default": "5000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "dpsSinglePharmacy",
      "kind": "official",
      "values": {
        "scheduleMode": "uniform",
        "dpsRegistered": "1",
        "splitPharmacies": "0",
        "activeMonths": "12",
        "monthlyApprovedRxEur": "145.00",
        "monthlyPharmacyCappedSavingsEur": "0.00",
        "peakMonths": "3",
        "peakMonthlyRxEur": "160.00",
        "lowMonths": "9",
        "lowMonthlyRxEur": "40.00",
        "annualPrescribedNonDpsEur": "0.00",
        "annualGpConsultantEur": "0.00",
        "annualHospitalDiagnosticEur": "0.00",
        "annualNonRoutineDentalMed2Eur": "0.00",
        "annualPhysioMaternityOtherEur": "0.00",
        "annualOtcUnapprovedEur": "0.00",
        "annualInsuranceReimbursementEur": "0.00",
        "annualOtherGrantsReimbursementEur": "0.00",
        "incomeTaxCapMode": "known",
        "availableIncomeTaxEur": "5000.00"
      }
    },
    {
      "id": "splitPharmacyInsurance",
      "kind": "official",
      "values": {
        "scheduleMode": "uniform",
        "dpsRegistered": "1",
        "splitPharmacies": "1",
        "activeMonths": "6",
        "monthlyApprovedRxEur": "130.00",
        "monthlyPharmacyCappedSavingsEur": "0.00",
        "peakMonths": "3",
        "peakMonthlyRxEur": "160.00",
        "lowMonths": "9",
        "lowMonthlyRxEur": "40.00",
        "annualPrescribedNonDpsEur": "0.00",
        "annualGpConsultantEur": "600.00",
        "annualHospitalDiagnosticEur": "400.00",
        "annualNonRoutineDentalMed2Eur": "0.00",
        "annualPhysioMaternityOtherEur": "0.00",
        "annualOtcUnapprovedEur": "0.00",
        "annualInsuranceReimbursementEur": "350.00",
        "annualOtherGrantsReimbursementEur": "0.00",
        "incomeTaxCapMode": "known",
        "availableIncomeTaxEur": "4000.00"
      }
    },
    {
      "id": "lowIncomeTaxCap",
      "kind": "official",
      "values": {
        "scheduleMode": "uniform",
        "dpsRegistered": "1",
        "splitPharmacies": "0",
        "activeMonths": "12",
        "monthlyApprovedRxEur": "100.00",
        "monthlyPharmacyCappedSavingsEur": "0.00",
        "peakMonths": "3",
        "peakMonthlyRxEur": "160.00",
        "lowMonths": "9",
        "lowMonthlyRxEur": "40.00",
        "annualPrescribedNonDpsEur": "0.00",
        "annualGpConsultantEur": "0.00",
        "annualHospitalDiagnosticEur": "0.00",
        "annualNonRoutineDentalMed2Eur": "1500.00",
        "annualPhysioMaternityOtherEur": "0.00",
        "annualOtcUnapprovedEur": "0.00",
        "annualInsuranceReimbursementEur": "0.00",
        "annualOtherGrantsReimbursementEur": "0.00",
        "incomeTaxCapMode": "known",
        "availableIncomeTaxEur": "120.00"
      }
    },
    {
      "id": "seasonalVariable",
      "kind": "official",
      "values": {
        "scheduleMode": "variable",
        "dpsRegistered": "1",
        "splitPharmacies": "0",
        "activeMonths": "12",
        "monthlyApprovedRxEur": "145.00",
        "monthlyPharmacyCappedSavingsEur": "0.00",
        "peakMonths": "3",
        "peakMonthlyRxEur": "160.00",
        "lowMonths": "9",
        "lowMonthlyRxEur": "40.00",
        "annualPrescribedNonDpsEur": "0.00",
        "annualGpConsultantEur": "0.00",
        "annualHospitalDiagnosticEur": "0.00",
        "annualNonRoutineDentalMed2Eur": "0.00",
        "annualPhysioMaternityOtherEur": "0.00",
        "annualOtcUnapprovedEur": "0.00",
        "annualInsuranceReimbursementEur": "0.00",
        "annualOtherGrantsReimbursementEur": "0.00",
        "incomeTaxCapMode": "known",
        "availableIncomeTaxEur": "2000.00"
      }
    }
  ],
  "params": {
    "ie2026": {
      "dpsMonthlyCapCents": "8000",
      "healthReliefRatePct": "20",
      "maxMonthlyRxCents": "2500000",
      "maxAnnualMedicalCents": "25000000",
      "maxIncomeTaxCents": "50000000"
    }
  },
  "nodes": [
    {
      "id": "zero",
      "op": "const",
      "value": {
        "int": "0"
      }
    },
    {
      "id": "one",
      "op": "const",
      "value": {
        "int": "1"
      }
    },
    {
      "id": "twelve",
      "op": "const",
      "value": {
        "int": "12"
      }
    },
    {
      "id": "hundred",
      "op": "const",
      "value": {
        "int": "100"
      }
    },
    {
      "id": "dpsCapCents",
      "op": "const",
      "value": {
        "int": "8000"
      }
    },
    {
      "id": "reliefRatePct",
      "op": "const",
      "value": {
        "int": "20"
      }
    },
    {
      "id": "isVariable",
      "op": "logic.eq",
      "args": [
        "$in.scheduleMode",
        "variable"
      ]
    },
    {
      "id": "isUniform",
      "op": "logic.eq",
      "args": [
        "$in.scheduleMode",
        "uniform"
      ]
    },
    {
      "id": "isDpsReg",
      "op": "logic.eq",
      "args": [
        "$in.dpsRegistered",
        "1"
      ]
    },
    {
      "id": "isSplit",
      "op": "logic.eq",
      "args": [
        "$in.splitPharmacies",
        "1"
      ]
    },
    {
      "id": "notSplit",
      "op": "logic.not",
      "args": [
        "$n.isSplit"
      ]
    },
    {
      "id": "isTaxUnknown",
      "op": "logic.eq",
      "args": [
        "$in.incomeTaxCapMode",
        "unspecified"
      ]
    },
    {
      "id": "guardSplitDpsBool",
      "op": "logic.or",
      "args": [
        "$n.notSplit",
        "$n.isDpsReg"
      ]
    },
    {
      "id": "guardSplitDpsNum",
      "op": "logic.if",
      "args": [
        "$n.guardSplitDpsBool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardSplitDps",
      "op": "round.clamp",
      "args": [
        "$n.guardSplitDpsNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "splitPharmacies"
    },
    {
      "id": "pharmCappedZero",
      "op": "logic.eq",
      "args": [
        "$in.monthlyPharmacyCappedSavingsEur",
        "0"
      ]
    },
    {
      "id": "guardPharmCappedSplitBool",
      "op": "logic.or",
      "args": [
        "$n.isSplit",
        "$n.pharmCappedZero"
      ]
    },
    {
      "id": "guardPharmCappedSplitNum",
      "op": "logic.if",
      "args": [
        "$n.guardPharmCappedSplitBool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardPharmCappedSplit",
      "op": "round.clamp",
      "args": [
        "$n.guardPharmCappedSplitNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "monthlyPharmacyCappedSavingsEur"
    },
    {
      "id": "varTotalMonths",
      "op": "math.add",
      "args": [
        "$in.peakMonths",
        "$in.lowMonths"
      ]
    },
    {
      "id": "varMonthsGe1",
      "op": "logic.gte",
      "args": [
        "$n.varTotalMonths",
        "$n.one"
      ]
    },
    {
      "id": "varMonthsLe12",
      "op": "logic.lte",
      "args": [
        "$n.varTotalMonths",
        "$n.twelve"
      ]
    },
    {
      "id": "varMonthsValid",
      "op": "logic.and",
      "args": [
        "$n.varMonthsGe1",
        "$n.varMonthsLe12"
      ]
    },
    {
      "id": "guardVarMonthsBool",
      "op": "logic.or",
      "args": [
        "$n.isUniform",
        "$n.varMonthsValid"
      ]
    },
    {
      "id": "guardVarMonthsNum",
      "op": "logic.if",
      "args": [
        "$n.guardVarMonthsBool",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardVarMonths",
      "op": "round.clamp",
      "args": [
        "$n.guardVarMonthsNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "peakMonths"
    },
    {
      "id": "varPeakRawExcess",
      "op": "math.sub",
      "args": [
        "$in.peakMonthlyRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "varPeakExcessMo",
      "op": "math.max",
      "args": [
        "$n.varPeakRawExcess",
        "$n.zero"
      ]
    },
    {
      "id": "varLowRawExcess",
      "op": "math.sub",
      "args": [
        "$in.lowMonthlyRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "varLowExcessMo",
      "op": "math.max",
      "args": [
        "$n.varLowRawExcess",
        "$n.zero"
      ]
    },
    {
      "id": "varMaxTierExcess",
      "op": "math.max",
      "args": [
        "$n.varPeakExcessMo",
        "$n.varLowExcessMo"
      ]
    },
    {
      "id": "uniMonthRawExcessGuard",
      "op": "math.sub",
      "args": [
        "$in.monthlyApprovedRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "uniMonthExcessGuard",
      "op": "math.max",
      "args": [
        "$n.uniMonthRawExcessGuard",
        "$n.zero"
      ]
    },
    {
      "id": "primaryMonthExcessCents",
      "op": "logic.if",
      "args": [
        "$n.isVariable",
        "$n.varMaxTierExcess",
        "$n.uniMonthExcessGuard"
      ]
    },
    {
      "id": "pharmCappedWithinExcess",
      "op": "logic.lte",
      "args": [
        "$in.monthlyPharmacyCappedSavingsEur",
        "$n.primaryMonthExcessCents"
      ]
    },
    {
      "id": "guardPharmCappedExcessNum",
      "op": "logic.if",
      "args": [
        "$n.pharmCappedWithinExcess",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardPharmCappedExcess",
      "op": "round.clamp",
      "args": [
        "$n.guardPharmCappedExcessNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "monthlyPharmacyCappedSavingsEur"
    },
    {
      "id": "uniGrossRxCents",
      "op": "math.mul",
      "args": [
        "$in.activeMonths",
        "$in.monthlyApprovedRxEur"
      ]
    },
    {
      "id": "uniMonthCappedNet",
      "op": "math.min",
      "args": [
        "$in.monthlyApprovedRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "uniMonthNet",
      "op": "logic.if",
      "args": [
        "$n.isDpsReg",
        "$n.uniMonthCappedNet",
        "$in.monthlyApprovedRxEur"
      ]
    },
    {
      "id": "uniNetRxCents",
      "op": "math.mul",
      "args": [
        "$in.activeMonths",
        "$n.uniMonthNet"
      ]
    },
    {
      "id": "uniMonthRawExcess",
      "op": "math.sub",
      "args": [
        "$in.monthlyApprovedRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "uniMonthExcess",
      "op": "math.max",
      "args": [
        "$n.uniMonthRawExcess",
        "$n.zero"
      ]
    },
    {
      "id": "uniTotalExcess",
      "op": "math.mul",
      "args": [
        "$in.activeMonths",
        "$n.uniMonthExcess"
      ]
    },
    {
      "id": "uniDpsSavingsCents",
      "op": "logic.if",
      "args": [
        "$n.isDpsReg",
        "$n.uniTotalExcess",
        "$n.zero"
      ]
    },
    {
      "id": "uniMissedDpsCents",
      "op": "logic.if",
      "args": [
        "$n.isDpsReg",
        "$n.zero",
        "$n.uniTotalExcess"
      ]
    },
    {
      "id": "uniSplitUpfrontPerMo",
      "op": "math.sub",
      "args": [
        "$in.monthlyApprovedRxEur",
        "$in.monthlyPharmacyCappedSavingsEur"
      ]
    },
    {
      "id": "uniMonthUpfront",
      "op": "logic.if",
      "args": [
        "$n.isSplit",
        "$n.uniSplitUpfrontPerMo",
        "$n.uniMonthNet"
      ]
    },
    {
      "id": "uniUpfrontRxCents",
      "op": "math.mul",
      "args": [
        "$in.activeMonths",
        "$n.uniMonthUpfront"
      ]
    },
    {
      "id": "uniSplitRawRefPerMo",
      "op": "math.sub",
      "args": [
        "$n.uniSplitUpfrontPerMo",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "uniSplitRefPerMo",
      "op": "math.max",
      "args": [
        "$n.uniSplitRawRefPerMo",
        "$n.zero"
      ]
    },
    {
      "id": "uniSplitRefTotal",
      "op": "math.mul",
      "args": [
        "$in.activeMonths",
        "$n.uniSplitRefPerMo"
      ]
    },
    {
      "id": "uniHseRefundEstCents",
      "op": "logic.if",
      "args": [
        "$n.isSplit",
        "$n.uniSplitRefTotal",
        "$n.zero"
      ]
    },
    {
      "id": "uniGtCap",
      "op": "logic.gt",
      "args": [
        "$in.monthlyApprovedRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "uniGteCap",
      "op": "logic.gte",
      "args": [
        "$in.monthlyApprovedRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "uniExceedCount",
      "op": "logic.if",
      "args": [
        "$n.uniGtCap",
        "$in.activeMonths",
        "$n.zero"
      ]
    },
    {
      "id": "uniAtOrAboveCount",
      "op": "logic.if",
      "args": [
        "$n.uniGteCap",
        "$in.activeMonths",
        "$n.zero"
      ]
    },
    {
      "id": "varPeakGross",
      "op": "math.mul",
      "args": [
        "$in.peakMonths",
        "$in.peakMonthlyRxEur"
      ]
    },
    {
      "id": "varLowGross",
      "op": "math.mul",
      "args": [
        "$in.lowMonths",
        "$in.lowMonthlyRxEur"
      ]
    },
    {
      "id": "varGrossRxCents",
      "op": "math.add",
      "args": [
        "$n.varPeakGross",
        "$n.varLowGross"
      ]
    },
    {
      "id": "varPeakCappedNet",
      "op": "math.min",
      "args": [
        "$in.peakMonthlyRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "varLowCappedNet",
      "op": "math.min",
      "args": [
        "$in.lowMonthlyRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "varPeakMonthNet",
      "op": "logic.if",
      "args": [
        "$n.isDpsReg",
        "$n.varPeakCappedNet",
        "$in.peakMonthlyRxEur"
      ]
    },
    {
      "id": "varLowMonthNet",
      "op": "logic.if",
      "args": [
        "$n.isDpsReg",
        "$n.varLowCappedNet",
        "$in.lowMonthlyRxEur"
      ]
    },
    {
      "id": "varPeakNetTotal",
      "op": "math.mul",
      "args": [
        "$in.peakMonths",
        "$n.varPeakMonthNet"
      ]
    },
    {
      "id": "varLowNetTotal",
      "op": "math.mul",
      "args": [
        "$in.lowMonths",
        "$n.varLowMonthNet"
      ]
    },
    {
      "id": "varNetRxCents",
      "op": "math.add",
      "args": [
        "$n.varPeakNetTotal",
        "$n.varLowNetTotal"
      ]
    },
    {
      "id": "varPeakExcessTotal",
      "op": "math.mul",
      "args": [
        "$in.peakMonths",
        "$n.varPeakExcessMo"
      ]
    },
    {
      "id": "varLowExcessTotal",
      "op": "math.mul",
      "args": [
        "$in.lowMonths",
        "$n.varLowExcessMo"
      ]
    },
    {
      "id": "varTotalExcess",
      "op": "math.add",
      "args": [
        "$n.varPeakExcessTotal",
        "$n.varLowExcessTotal"
      ]
    },
    {
      "id": "varDpsSavingsCents",
      "op": "logic.if",
      "args": [
        "$n.isDpsReg",
        "$n.varTotalExcess",
        "$n.zero"
      ]
    },
    {
      "id": "varMissedDpsCents",
      "op": "logic.if",
      "args": [
        "$n.isDpsReg",
        "$n.zero",
        "$n.varTotalExcess"
      ]
    },
    {
      "id": "varPeakPharmCapMo",
      "op": "math.min",
      "args": [
        "$in.monthlyPharmacyCappedSavingsEur",
        "$n.varPeakExcessMo"
      ]
    },
    {
      "id": "varLowPharmCapMo",
      "op": "math.min",
      "args": [
        "$in.monthlyPharmacyCappedSavingsEur",
        "$n.varLowExcessMo"
      ]
    },
    {
      "id": "varPeakSplitUpfrontMo",
      "op": "math.sub",
      "args": [
        "$in.peakMonthlyRxEur",
        "$n.varPeakPharmCapMo"
      ]
    },
    {
      "id": "varLowSplitUpfrontMo",
      "op": "math.sub",
      "args": [
        "$in.lowMonthlyRxEur",
        "$n.varLowPharmCapMo"
      ]
    },
    {
      "id": "varPeakUpfrontMo",
      "op": "logic.if",
      "args": [
        "$n.isSplit",
        "$n.varPeakSplitUpfrontMo",
        "$n.varPeakMonthNet"
      ]
    },
    {
      "id": "varLowUpfrontMo",
      "op": "logic.if",
      "args": [
        "$n.isSplit",
        "$n.varLowSplitUpfrontMo",
        "$n.varLowMonthNet"
      ]
    },
    {
      "id": "varPeakUpfrontTotal",
      "op": "math.mul",
      "args": [
        "$in.peakMonths",
        "$n.varPeakUpfrontMo"
      ]
    },
    {
      "id": "varLowUpfrontTotal",
      "op": "math.mul",
      "args": [
        "$in.lowMonths",
        "$n.varLowUpfrontMo"
      ]
    },
    {
      "id": "varUpfrontRxCents",
      "op": "math.add",
      "args": [
        "$n.varPeakUpfrontTotal",
        "$n.varLowUpfrontTotal"
      ]
    },
    {
      "id": "varPeakRawRefMo",
      "op": "math.sub",
      "args": [
        "$n.varPeakSplitUpfrontMo",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "varPeakRefMo",
      "op": "math.max",
      "args": [
        "$n.varPeakRawRefMo",
        "$n.zero"
      ]
    },
    {
      "id": "varLowRawRefMo",
      "op": "math.sub",
      "args": [
        "$n.varLowSplitUpfrontMo",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "varLowRefMo",
      "op": "math.max",
      "args": [
        "$n.varLowRawRefMo",
        "$n.zero"
      ]
    },
    {
      "id": "varPeakRefTotal",
      "op": "math.mul",
      "args": [
        "$in.peakMonths",
        "$n.varPeakRefMo"
      ]
    },
    {
      "id": "varLowRefTotal",
      "op": "math.mul",
      "args": [
        "$in.lowMonths",
        "$n.varLowRefMo"
      ]
    },
    {
      "id": "varSplitRefTotal",
      "op": "math.add",
      "args": [
        "$n.varPeakRefTotal",
        "$n.varLowRefTotal"
      ]
    },
    {
      "id": "varHseRefundEstCents",
      "op": "logic.if",
      "args": [
        "$n.isSplit",
        "$n.varSplitRefTotal",
        "$n.zero"
      ]
    },
    {
      "id": "varPeakGtCap",
      "op": "logic.gt",
      "args": [
        "$in.peakMonthlyRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "varLowGtCap",
      "op": "logic.gt",
      "args": [
        "$in.lowMonthlyRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "varPeakExceedCnt",
      "op": "logic.if",
      "args": [
        "$n.varPeakGtCap",
        "$in.peakMonths",
        "$n.zero"
      ]
    },
    {
      "id": "varLowExceedCnt",
      "op": "logic.if",
      "args": [
        "$n.varLowGtCap",
        "$in.lowMonths",
        "$n.zero"
      ]
    },
    {
      "id": "varExceedCount",
      "op": "math.add",
      "args": [
        "$n.varPeakExceedCnt",
        "$n.varLowExceedCnt"
      ]
    },
    {
      "id": "varPeakGteCap",
      "op": "logic.gte",
      "args": [
        "$in.peakMonthlyRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "varLowGteCap",
      "op": "logic.gte",
      "args": [
        "$in.lowMonthlyRxEur",
        "$n.dpsCapCents"
      ]
    },
    {
      "id": "varPeakAtCnt",
      "op": "logic.if",
      "args": [
        "$n.varPeakGteCap",
        "$in.peakMonths",
        "$n.zero"
      ]
    },
    {
      "id": "varLowAtCnt",
      "op": "logic.if",
      "args": [
        "$n.varLowGteCap",
        "$in.lowMonths",
        "$n.zero"
      ]
    },
    {
      "id": "varAtOrAboveCount",
      "op": "math.add",
      "args": [
        "$n.varPeakAtCnt",
        "$n.varLowAtCnt"
      ]
    },
    {
      "id": "annualGrossApprovedRxCents",
      "op": "logic.if",
      "args": [
        "$n.isVariable",
        "$n.varGrossRxCents",
        "$n.uniGrossRxCents"
      ]
    },
    {
      "id": "annualNetApprovedRxCents",
      "op": "logic.if",
      "args": [
        "$n.isVariable",
        "$n.varNetRxCents",
        "$n.uniNetRxCents"
      ]
    },
    {
      "id": "annualDpsSavingsCents",
      "op": "logic.if",
      "args": [
        "$n.isVariable",
        "$n.varDpsSavingsCents",
        "$n.uniDpsSavingsCents"
      ]
    },
    {
      "id": "annualMissedDpsSavingsCents",
      "op": "logic.if",
      "args": [
        "$n.isVariable",
        "$n.varMissedDpsCents",
        "$n.uniMissedDpsCents"
      ]
    },
    {
      "id": "annualUpfrontApprovedRxCents",
      "op": "logic.if",
      "args": [
        "$n.isVariable",
        "$n.varUpfrontRxCents",
        "$n.uniUpfrontRxCents"
      ]
    },
    {
      "id": "annualHseRefundEstCents",
      "op": "logic.if",
      "args": [
        "$n.isVariable",
        "$n.varHseRefundEstCents",
        "$n.uniHseRefundEstCents"
      ]
    },
    {
      "id": "monthsExceedingCapCount",
      "op": "logic.if",
      "args": [
        "$n.isVariable",
        "$n.varExceedCount",
        "$n.uniExceedCount"
      ]
    },
    {
      "id": "monthsAtOrAboveCapCount",
      "op": "logic.if",
      "args": [
        "$n.isVariable",
        "$n.varAtOrAboveCount",
        "$n.uniAtOrAboveCount"
      ]
    },
    {
      "id": "qualifyingRxOutOfPocketCents",
      "op": "math.add",
      "args": [
        "$n.annualNetApprovedRxCents",
        "$in.annualPrescribedNonDpsEur"
      ]
    },
    {
      "id": "medSub1",
      "op": "math.add",
      "args": [
        "$in.annualGpConsultantEur",
        "$in.annualHospitalDiagnosticEur"
      ]
    },
    {
      "id": "medSub2",
      "op": "math.add",
      "args": [
        "$in.annualNonRoutineDentalMed2Eur",
        "$in.annualPhysioMaternityOtherEur"
      ]
    },
    {
      "id": "otherQualifyingMedicalCents",
      "op": "math.add",
      "args": [
        "$n.medSub1",
        "$n.medSub2"
      ]
    },
    {
      "id": "grossQualifyingHealthCents",
      "op": "math.add",
      "args": [
        "$n.qualifyingRxOutOfPocketCents",
        "$n.otherQualifyingMedicalCents"
      ]
    },
    {
      "id": "reimbursementsCents",
      "op": "math.add",
      "args": [
        "$in.annualInsuranceReimbursementEur",
        "$in.annualOtherGrantsReimbursementEur"
      ]
    },
    {
      "id": "reimbWithinQual",
      "op": "logic.lte",
      "args": [
        "$n.reimbursementsCents",
        "$n.grossQualifyingHealthCents"
      ]
    },
    {
      "id": "guardReimbNum",
      "op": "logic.if",
      "args": [
        "$n.reimbWithinQual",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardReimb",
      "op": "round.clamp",
      "args": [
        "$n.guardReimbNum"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "annualInsuranceReimbursementEur"
    },
    {
      "id": "guardMul1",
      "op": "math.mul",
      "args": [
        "$n.guardSplitDps",
        "$n.guardPharmCappedSplit"
      ]
    },
    {
      "id": "guardMul2",
      "op": "math.mul",
      "args": [
        "$n.guardVarMonths",
        "$n.guardPharmCappedExcess"
      ]
    },
    {
      "id": "guardMul3",
      "op": "math.mul",
      "args": [
        "$n.guardMul1",
        "$n.guardMul2"
      ]
    },
    {
      "id": "guardAll",
      "op": "math.mul",
      "args": [
        "$n.guardMul3",
        "$n.guardReimb"
      ]
    },
    {
      "id": "netQualifyingHealthCentsRaw",
      "op": "math.sub",
      "args": [
        "$n.grossQualifyingHealthCents",
        "$n.reimbursementsCents"
      ]
    },
    {
      "id": "netQualifyingHealthCents",
      "op": "math.mul",
      "args": [
        "$n.netQualifyingHealthCentsRaw",
        "$n.guardAll"
      ]
    },
    {
      "id": "reliefNum",
      "op": "math.mul",
      "args": [
        "$n.netQualifyingHealthCents",
        "$n.reliefRatePct"
      ]
    },
    {
      "id": "theoreticalMaxTaxReliefCents",
      "op": "math.divRound",
      "args": [
        "$n.reliefNum",
        "$n.hundred"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "cappedTaxReliefCents",
      "op": "math.min",
      "args": [
        "$n.theoreticalMaxTaxReliefCents",
        "$in.availableIncomeTaxEur"
      ]
    },
    {
      "id": "estimatedTaxReliefCents",
      "op": "logic.if",
      "args": [
        "$n.isTaxUnknown",
        "$n.theoreticalMaxTaxReliefCents",
        "$n.cappedTaxReliefCents"
      ]
    },
    {
      "id": "unusedTaxReliefCents",
      "op": "math.sub",
      "args": [
        "$n.theoreticalMaxTaxReliefCents",
        "$n.estimatedTaxReliefCents"
      ]
    },
    {
      "id": "grossSub1",
      "op": "math.add",
      "args": [
        "$n.annualGrossApprovedRxCents",
        "$in.annualPrescribedNonDpsEur"
      ]
    },
    {
      "id": "grossSub2",
      "op": "math.add",
      "args": [
        "$n.otherQualifyingMedicalCents",
        "$in.annualOtcUnapprovedEur"
      ]
    },
    {
      "id": "totalGrossHealthcareSpendCents",
      "op": "math.add",
      "args": [
        "$n.grossSub1",
        "$n.grossSub2"
      ]
    },
    {
      "id": "savSub1",
      "op": "math.add",
      "args": [
        "$n.annualDpsSavingsCents",
        "$n.reimbursementsCents"
      ]
    },
    {
      "id": "totalCombinedSavingsCents",
      "op": "math.add",
      "args": [
        "$n.savSub1",
        "$n.estimatedTaxReliefCents"
      ]
    },
    {
      "id": "finalNetOutOfPocketCents",
      "op": "math.sub",
      "args": [
        "$n.totalGrossHealthcareSpendCents",
        "$n.totalCombinedSavingsCents"
      ]
    }
  ],
  "outputs": [
    {
      "id": "dpsMonthlyCapCents",
      "ref": "$n.dpsCapCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "annualGrossApprovedRxCents",
      "ref": "$n.annualGrossApprovedRxCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "annualNetApprovedRxCents",
      "ref": "$n.annualNetApprovedRxCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "annualDpsSavingsCents",
      "ref": "$n.annualDpsSavingsCents",
      "type": "money",
      "role": "primary"
    },
    {
      "id": "annualMissedDpsSavingsCents",
      "ref": "$n.annualMissedDpsSavingsCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "annualUpfrontApprovedRxCents",
      "ref": "$n.annualUpfrontApprovedRxCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "annualHseRefundEstCents",
      "ref": "$n.annualHseRefundEstCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "monthsExceedingCapCount",
      "ref": "$n.monthsExceedingCapCount",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "monthsAtOrAboveCapCount",
      "ref": "$n.monthsAtOrAboveCapCount",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "qualifyingRxOutOfPocketCents",
      "ref": "$n.qualifyingRxOutOfPocketCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "otherQualifyingMedicalCents",
      "ref": "$n.otherQualifyingMedicalCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "grossQualifyingHealthCents",
      "ref": "$n.grossQualifyingHealthCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "reimbursementsCents",
      "ref": "$n.reimbursementsCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "netQualifyingHealthCents",
      "ref": "$n.netQualifyingHealthCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "theoreticalMaxTaxReliefCents",
      "ref": "$n.theoreticalMaxTaxReliefCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "estimatedTaxReliefCents",
      "ref": "$n.estimatedTaxReliefCents",
      "type": "money",
      "role": "primary"
    },
    {
      "id": "unusedTaxReliefCents",
      "ref": "$n.unusedTaxReliefCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "taxReliefIsConditional",
      "ref": "$n.isTaxUnknown",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "totalGrossHealthcareSpendCents",
      "ref": "$n.totalGrossHealthcareSpendCents",
      "type": "money",
      "role": "primary"
    },
    {
      "id": "totalCombinedSavingsCents",
      "ref": "$n.totalCombinedSavingsCents",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "finalNetOutOfPocketCents",
      "ref": "$n.finalNetOutOfPocketCents",
      "type": "money",
      "role": "primary"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "finalNetOutOfPocketCents",
          "annualDpsSavingsCents",
          "estimatedTaxReliefCents",
          "totalGrossHealthcareSpendCents"
        ]
      },
      {
        "type": "compare"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "ie-dps-01-standard-single-pharmacy",
      "ie-dps-02-below-cap-plus-gp",
      "ie-dps-03-split-pharmacy-and-insurance",
      "ie-dps-04-split-pharmacy-partial-capped-at-pharmacy1",
      "ie-dps-05-income-tax-cap-120",
      "ie-dps-06-zero-income-tax-dps-still-applies",
      "ie-dps-07-mixed-non-dps-and-excluded-otc",
      "ie-dps-08-unregistered-missed-dps",
      "ie-dps-09-rounding-6313-unknown-tax",
      "ie-dps-10-rounding-6312-unknown-tax",
      "ie-dps-11-seasonal-3m-peak-9m-low",
      "ie-dps-12-exact-80-cap-at-vs-exceeding",
      "ie-dps-13-cliff-7999-single-month",
      "ie-dps-14-cliff-8001-single-month",
      "ie-dps-15-zero-spend-all-categories",
      "ie-dps-16-full-insurance-reimbursement-zero-net",
      "ie-dps-17-other-grants-plus-insurance-reimb",
      "ie-dps-18-ccs-pharmacist-and-physio",
      "ie-dps-19-otc-only-no-relief",
      "ie-dps-20-high-cost-rx-500-per-month",
      "ie-dps-21-variable-both-tiers-above-cap",
      "ie-dps-22-variable-split-with-pharmacy-cap",
      "ie-dps-23-variable-unregistered-missed-dps",
      "ie-dps-24-exact-tax-cap-match",
      "ie-dps-25-tax-cap-1-cent-below",
      "ie-dps-26-rounding-point2-cents-down",
      "ie-dps-27-rounding-point8-cents-up",
      "ie-dps-28-med2-dental-plus-insurance-cap",
      "ie-dps-29-window-start-2026-01-01",
      "ie-dps-30-window-end-2026-12-31",
      "ie-dps-31-all-categories-combined",
      "ie-dps-32-variable-split-both-tiers-capped"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
