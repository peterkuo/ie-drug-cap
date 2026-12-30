# Ireland Drugs Payment Scheme & Med 1 Tax Relief (`ie-drug-cap`)

Exact BigInt 2026 calculator for Ireland's **HSE Drugs Payment Scheme (€80/calendar month household cap, S.I. No. 77/2022)** and **Revenue §469 20% Health Expenses Tax Relief** (claimed online via Revenue myAccount / ROS; formerly paper Form Med 1).

## Key Features
- **Strict Calendar-Month €80 DPS Cap**: Supports uniform monthly spend or seasonal peak/low schedules (`monthsExceedingCapCount` vs `monthsAtOrAboveCapCount`).
- **Single Pharmacy vs Split GMS Pharmacies**: Estimates conditional HSE split-pharmacy refunds (including partial Pharmacy #1 capped savings) with explicit HSE reimbursement-price disclosures.
- **Anti-Double-Counting §469 20% Relief**: Computes 20% relief strictly on unreimbursed net out-of-pocket expenses (net DPS Rx ≤ €80/mo + prescribed non-DPS / 2026 Common Conditions Service Rx + GP/consultant/CCS + hospital/diagnostic + Form Med 2 non-routine dental + physio/maternity/appliances minus received & expected reimbursements under §469(3)(c)).
- **Non-Refundable Income Tax Liability Cap**: Supports known net Irish Income Tax liability (`min(maxRelief, availableIncomeTax)`, €0 USC/PRSI refund) or unknown mode (theoretical max + conditional net out-of-pocket).
- **100% Offline, Bilingual (`en` / `ga`), Privacy-First**: Zero network calls, opt-in local storage, clean share URLs, CSV & A4 print export, and single-file `offline.html` with strict SHA-256 CSP.

## Official Sources
See [docs/LAW-SPEC.md](docs/LAW-SPEC.md).
