# Projector Row
**Look from your seat before you book.**

A small, original cinema-booking prototype. Start above the entire room, then fly into any one of **120 seats**, including the back corners. It is deliberately a fictional cinema: no third-party account, theater assets, payment or real ticketing.

## Try it
[Open the live GitHub Pages demo](https://himesh94raj.github.io/Projector-Row/).

1. Choose a fictional film and showtime.
2. Tap **K12** in the full overhead plan to see a back corner. Try **F6** for a different angle.
3. Drag, use the arrow keys, or tap the on-screen directions to look around. **Face screen** resets the view. **Top view** always returns you to the full map.
4. Open **Compare views** to see two seats side by side, or use **Find seats together** to look for adjacent seats under a total budget.
5. Add seats, hold for five minutes, then confirm a demo ticket. Unavailable seats can still be previewed.

Compare views reports an approximate screen distance and lateral sightline angle. The group finder scores contiguous available blocks by angle and distance, never across the central aisle. A suggestion only selects seats, and does not hold or book them.

## Run
Requires Node.js 22.12+ or Node.js 24.
```sh
npm ci
npm run dev
npm run build
npx playwright install chromium
npm test
```

## How it works
- **One hall definition:** Each seat has a label, price, row, and 3D coordinates. The HTML map and procedural Three.js auditorium use those same records.
- **Seat-height camera:** An eased move lands at the seat's eye position. The default direction targets the screen; horizontal look-around is not clamped and the vertical tilt stops short of flipping. Reduced-motion users get a direct cut.
- **Performance:** The HTML map opens without loading the 3D engine. The theater loads on the first preview and renders on changes and batches repeated seat geometry. The map is usable without WebGL; a software-rendered perspective preserves the seat preview and look-around.
- **Booking simulation:** IndexedDB serializes write transactions across tabs in one browser profile. A second tab can't take a seat already held by the first. Holds are scoped by film and showtime. This is not cross-device or production inventory; it does not use a server, collect payments, or issue valid tickets.

`src/hall.js` is the data model; `src/theatre.js` renders the room; `src/ledger.js` handles reservations; `src/main.js` connects the interface. Browser tests cover the last-row flight, look-around, unavailable preview, a booking, hold expiry, mobile layout, same-browser concurrency, comparison without WebGL, and budget-aware group selection.
