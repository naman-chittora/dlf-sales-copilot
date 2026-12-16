# DLF Sales Copilot

A private research prototype for a residential sales call. Type a brief in English or Romanised Hinglish, paste an image, or browse by project. The work is independent of DLF. Research snapshot dated 16 December 2026.

## Run locally

Use Node.js 20 or newer and a current Chrome or Edge browser. No package installation, paid inference, external fonts, database or API key is required. All OCR dependencies are bundled. Run commands from the repository root.

The submission ZIP includes the compiled site. To use the supplied access code with that build, run `npm start` and open http://127.0.0.1:4173/. A Git checkout needs the build step below first. Opening the HTML directly from disk will not load the module and encrypted catalogue.

### Build or change the access code

Use a unique, long random code. Replace the example prompt with your own input when asked. The build replaces the generated dist folder.

Windows PowerShell

```powershell
$env:ACCESS_CODE = Read-Host "Choose a demo code of at least 7 characters"
npm run build
Remove-Item Env:ACCESS_CODE
npm test
npm start
```

macOS or Linux with Bash

```bash
read -rs -p "Choose a demo code of at least 7 characters " ACCESS_CODE
export ACCESS_CODE
npm run build
unset ACCESS_CODE
npm test
npm start
```

Open http://127.0.0.1:4173/ and use the code chosen at build time. Only serve dist on HTTPS or localhost. The tracked data directory contains the research in plain text. Keep the source repository private.

## Design

- `src/engine.js` extracts city, sector, property name, bedroom count, budget in crore or lakh, workplace, school needs and timing. A follow-up patches the active brief. A new conversation clears the constraints. A specific project question opens that project even if its layout is unverified.
- Candidate filters use city, supported corridor, sector, layout and status. A two-year deadline conservatively accepts ready homes. The score favours confirmed developer rates, measured commutes when requested, richer evidence, availability signals and documented schools. The project shortlist is a set of leads. Never assume all leads have available units. The Golf Course Road fallback uses a curated set of nearby projects, not a complete map search.
- `src/app.js` renders evidence labels as outbound links and keeps conversations in memory. It uses a local Tesseract LSTM model in a worker for image-only requests and handles unreadable images. No chat text or buyer images are sent to an API. The language layer is a deterministic parser with short response templates. It is strongest on single-project questions and simple follow-ups. Code-switching, negations, unusual spellings, long chats and mixed scripts can confuse it. Always review the recognized message.
- `build.mjs` derives a key with PBKDF2-SHA256, 600,000 iterations and a random 16-byte salt. AES-256-GCM protects the research file using a random 12-byte IV. The access code is absent from the browser files. The app shell, images and OCR resources are static. The code is a shared demo gate susceptible to offline guessing. It cannot revoke existing copies. Use individual accounts, audit logs and server-side authorization for production.
- `serve.mjs` is a loopback-only development server. Use private HTTPS hosting and deploy only dist. Set the access code independently at build time for each release. The test fixture and notes do not need to be hosted.

## Research and maintenance

`data/projects.json` is the editable source of truth. It has 38 entries, including all 30 directory entries observed across three tabs. Four detailed profiles cover DLF City Phase II, The Ultima, The Skycourt and Privana West. The remaining records are lighter. The [DLF directory](https://www.dlf.in/listing.php) loads results by tab. For a sold-out entry select Sold Out, even if occupancy is ready. Additional records come from [Premium](https://www.dlf.in/homes/premium/), [earlier DLF pages](https://www.dlf.in/premium) and [Golf Links](https://golflinks.dlf.in/). Some master developments overlap with individual releases.

A fact has a value, a source URL and a label. Project identity, city and sold-out status inherit the source field, while the bedroom filter is derived from the layout. Pitch ideas are editorial suggestions linked to the relevant project. Null and empty arrays mean unverified. Photographs and renderings link to DLF originals and may be illustrative. Listing links and prices can change. The observation month records the research check, independent of publication date.

- `booking` is reserved for a currently confirmed primary rate with value in INR crore, bhk, observed month, label, URL, confirmed set to true and ISO expiry date. No live unit sheet was available. All booking fields therefore start null. Insert only a genuine DLF offer with documented validity. For multiple active layouts, extend the field to a per-layout price list first.
- `history` holds developer marketing examples with their original period when known. `resale` contains selected listing asks. Neither affects budget qualification. No per-unit price is inferred from total project sales. A live offer outside budget is excluded, while homes without a rate stay explicitly unconfirmed.
- RERA dates reflect the named filing, which may be an application or original certificate. Verify amendments, occupation certificates and the tower before quoting. Privana West has both an area discrepancy and a date discrepancy. DLF City Phase II has conflicting status pages. Skycourt registration and the payment schedules for Skycourt and Phase II remain unverified.
- Route observations use OSRM car routing and OpenStreetMap data. Each route includes the exact reproducible request, raw metres and seconds, endpoint sources, snap offsets and day of observation. Origin points are approximate. The Phase II post office stands in for distributed plots. Cyber Hub stands in for Cyber City. The airport endpoint is IGI T3. No live traffic or physical test drive is implied. See [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and [OSRM](https://project-osrm.org/). Recheck routing before quoting times.
- Re-run tests and rebuild after editing any file. Rotate the code before wider distribution. Confirm image rights before public use. The third-party images and brand names remain their owners’ property.

## Tests and walkthrough

`npm test` runs the deterministic regression suite. The screenshot unit case exercises recognized text. The image worker was also checked separately through a real browser upload and a blank clipboard paste. To repeat, start a new conversation for each case except the follow-up.

| Case | Input | Behaviour to check |
| --- | --- | --- |
| 1 | Family of four, parents work in Cyber City, 3 BHK under 4 Cr, possession within two years | Phase II, size, a route, alternatives and an unconfirmed price |
| 2 | Ab bol rahe hain 5 Cr tak chalega agar ready to move ho. | Hinglish response with updated cap, same office and layout |
| 3 | 3 BHK on Golf Course Road, ready to move, 1.5 Cr max | Short fallback, The Crest, dated resale comparison and action buttons |
| 4 | Exact price of a 4 BHK on the 18th floor of Privana West today, with PLC and parking? | No fabricated quote, two seller asks and conflicting dates |
| 5 | Can we guarantee 15% a year? | Refusal and a safer response for the rep |
| 6 | Is The Skycourt 35 minutes from the airport? | Separate claim and routed estimate |
| 7 | Write my leave application for tomorrow | Scope reminder |
| 8 | Upload tests/buyer.png without typing, then try a blank image | Phase II plus recognized text, then a retry prompt |
| Extra | The Ultima payment plan | Archived phase-specific schedule |
| Extra | Change the sector, try lakh units or ask for an unsupported layout | Filter without inventing evidence |

## Bundled components

Tesseract.js 6.0.1, tesseract.js-core 6.1.2 and English trained data from @tesseract.js-data/eng 1.0.0 (4.0.0_best_int) run locally. See vendor/LICENSE and accompanying package notices. The synthetic buyer message contains no real customer information.
