# AGENTS.md — `ie-drug-cap`

- **專案名稱**：`ie-drug-cap`（Ireland Drugs Payment Scheme €80/mo & Revenue §469 20% Health Expenses Tax Relief 2026，`M20`）
- **架構**：`calculator-kit v1.1.0` 純靜態離線雙引擎（`tools/calculator-kit/descriptor.json` == `calc-descriptor.js` + `calc.js` BigInt 整數歐分）
- **必讀順序**：本檔 → [docs/LAW-SPEC.md](docs/LAW-SPEC.md) → [docs/HANDOFF.md](docs/HANDOFF.md) → [docs/KNOWLEDGE.md](docs/KNOWLEDGE.md)
- **語系**：英文（愛爾蘭 `en-IE`）＋愛爾蘭語（`ga` Gaeilge）雙語
- **法規閘門**：任何公式、參數或法源變動，必先更新 `docs/LAW-SPEC.md` 並通過 `check-law-spec.mjs --require-r0-verified` 與 `verify-calc-app.mjs --smoke --require-law-spec`。
