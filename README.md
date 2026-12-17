# SC Mining Assistant v1.0

Mining companion for Star Citizen ship mining.

## Run
Node.js 20+, then `npm install`, `npm run dev`, or `npm run build`.

## Features
- 26 ship-mining mineral RS signatures, including summed contacts (1-7).
- Screen capture via browser Screen Capture API and custom region selection.
- Local OCR using Tesseract.js.
- UEX raw and refined market price imports.
- Cargo lots with material, quality, SCU and storage location.
- Refinery screenshot OCR with editable recognized text.
- Location notebook for mining, storage, refinery and sale.
- Local browser persistence and JSON backup/restore.

## Data quality
RS reference: STARVEIN community-verified signature table (https://starvein.app/en/signatures). Quality values are populated only where observed values are confirmed in the public Star Citizen Wiki; missing values are deliberately left blank. UEX prices are community-maintained, hourly snapshots and not guaranteed to match LIVE server availability. Prices are separated into raw and refined commodities, and the maximum latest sell price is displayed per material.

Screen capture requires a secure context (HTTPS or localhost). Select the game monitor in the browser's screen-sharing prompt while this app is open on the second monitor. Select the RS area in the preview and start OCR tracking.
\n\n## Refinery OCR\nThe refinery view extracts known mineral names and SCU quantities when the screenshot exposes them; verify and correct every extracted quantity before using the estimated refined-market value.\n