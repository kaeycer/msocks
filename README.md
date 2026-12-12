# MSocks shop

The page the MSocks poster QR code opens. Customers choose socks, pick delivery
(within 2.6 km) or pickup (home or Soshanguve Mall), and send the order on WhatsApp.

## Stock and prices: the Google Sheet (no code)
1. Import `stock-template.csv` (or MSocks-stock.xlsx) into a new Google Sheet.
2. In Google Sheets: File > Share > Publish to web > choose the Stock sheet > Comma-separated values (.csv) > Publish.
3. Copy the link and paste it into `sheetCsvUrl` in `config.js` (one time only).
From then on, change stock and prices in the sheet. The site reads it on every visit
(Google refreshes the published copy within about 5 minutes).
Sizes (optional `sizes` column): `S, M, L` shares the stock number; `S:5, M:10, L:0` sets stock per size.
Packs that include a sock with sizes are hidden, since a pack can't ask for a size.
If the sheet can't be read, the site falls back to the products in `config.js`.

## Other settings
WhatsApp number, delivery centre, fees, pickup places and times, deals, packs and
the wholesale switch are all in `config.js`.

## Hosting
Static site on Vercel: Framework "Other", no build command.
