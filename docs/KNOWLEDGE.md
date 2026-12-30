# KNOWLEDGE — `ie-drug-cap`

## 🎯 願景、憲法與真人原話
- Truth-First（R274 r3 #3431）：先完成官方一次法源查核與 Codex R0 雙核，再建置 BigInt 雙引擎與 30+ 獨立手算 Oracle。
- 降低真人介入：一次內建全部 10 項 `v1.1.0` 防線，首輪即通過 4 道自動化閘門與 4 張實機截圖檢查。

## 💡 給人看的技術真相與決策依據
- **DPS 家庭單位 vs §469 納稅人單位**：DPS 可合併家庭處方藥，但 §469 原則上由實際付款者申報（夫妻／民事伴侶聯合課稅適用 `§469(3)(a)`）；同居伴侶分攤醫療費須各自輸入自付份額。
- **跨藥局 HSE 退款為條件式估值**：HSE 退款依核定補助價（reimbursement price）計算，不含藥局超額零售加價，且若第一間藥局已部分封頂須扣除已扣抵額。
- **2026 Common Conditions Service (CCS)**：依 2026 年 3 月 Revenue TDM 15-01-12 §3.2，合資格藥師諮詢費與藥師處方藥亦納入 §469 減免。
- **非可退現金抵免（Non-Refundable Credit）**：§469 僅抵減可用淨所得稅，不可退 USC／PRSI 且不可遞延；未知淨所得稅時僅標示理論最高減免與條件式自付淨額。

## ⭐ 核心決策與踩坑解法
- `offline.mjs` 動態計算所有內嵌 `<style>` 與 `<script>` 的 SHA-256 CSP 雜湊（零 `'unsafe-inline'`），且 `.bar-fill` 寬度改由 JS CSSOM 設定，避免任何內聯 `style=""` 觸發 CSP 違規。
- `app.js` 嚴格採用 `safeGetStorageItem(key)`、`clearAllAppStorage()` 布林回傳、4 階段初始 opt-in 回滾、保留 `optInGen` 的後續寫滿處理，以及即時 `Europe/Dublin` 日期跨年回檢。

## 📥 近期收件區
- `2026-12-30`：完成 R0 修正（5 P1 + 6 P2）與 `v1.1.0` 全套建置，待 Codex R1 審核。
