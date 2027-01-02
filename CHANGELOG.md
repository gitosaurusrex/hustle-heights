# Changelog

All notable changes to Hustle Heights are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/2.0.0/), and the game uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html). While the game is below 1.0.0, a new feature bumps the minor number and a fix bumps the patch number.

## [Unreleased]

### Added

- Zero-dependency Web Audio soundtrack and sound effects in `audio.js`: a procedural mellow lo-fi town loop that softens as the week's sun sets and gently ducks inside shops, paired with tactile SFX for footsteps, scooter rides, shop doors, shifts, purchases, classes, graduations, scratch cards, Heights Daily alerts, weekly updates, and victory.
- Mute toggle buttons on the title screen and top bar, plus separate Music and Sound effects volume sliders in the pause menu (saved in `localStorage`).
- Bundler-free ES modules (`constants.js` and `sim.js`) separating pure simulation, pricing, news rules, save validation and computer player logic from the DOM/3-D layers.
- Headless Node.js test suite (`tests/sim.test.js`, run via `npm test`) and GitHub Actions CI workflow (`.github/workflows/test.yml`) covering pricing, `shop-scenes.js` pricing hooks, AI banking and multi-week play, weekly turn lifecycle, news pacing and save validation.
- Keyboard town navigation: a **Places** stop picker in the top bar (arrow keys, Home/End, Enter, Escape), direct arrow-key ring-road map navigation, and location panel focus management that moves focus into opened buildings and restores it on close.
- Three.js CDN and WebGL initialization failure recovery dialog, plus SHA-384 Subresource Integrity (`integrity`), `crossorigin="anonymous"`, and strict referrer policy metadata on third-party scripts.
- Save-data schema versioning and defensive normalization (`validateSave`) so corrupted or older `localStorage` saves recover cleanly instead of crashing **Continue**.
- A browser test that opens the real game in headless Chrome and plays a turn, run on every pull request alongside the existing tests.
- An MIT license for the game (`LICENSE`).
- Hustle Heights can be installed as an app. In Chrome, use the install icon in the address bar (or the menu on a phone) and the game opens in its own window with its own skyline icon. It keeps no offline copy, so an installed game updates exactly like the website and still needs an internet connection.

### Changed

- The README's Play link now opens the Vercel build, which always checks for the latest files. Saves belong to one web address, so games saved on the old GitHub Pages copy don't carry over and can't be opened once that copy is switched off.
- Migrated the modal overlay to native `<dialog>` with `showModal()`, `aria-labelledby`, `closedby` (with Safari fallback) and `inert` on the closed Heights Daily phone overlay.
- Reaching all four goals now starts a final round instead of ending the game on the spot. Everyone still to play that week gets their turn, then the best total of the four scores wins, counting only players who reached every goal. Ties go to the higher net worth, then to whoever got there first. Between identical computer players, the first seat used to win about half of all four-player games and the last seat under a tenth; now each wins about a quarter. The top bar, week summary and win screen all show the final round.
- The game saves after every walk and action instead of only at the start of a turn, so a reload no longer wipes the week so far (or undoes a bad one). Existing saves still load.
- Batched town trees, flower bushes, road dashes and streetlights with `THREE.InstancedMesh` and shared repeated geometries/materials (cars, clouds, hills, cinema bulbs, lamp halos/pools) to cut draw calls and GPU memory.
- Merged the town's plain-colored parts (buildings, roads, benches, hills, cars, clouds and player figures) and gave each building's window walls one shared texture, cutting a title-screen frame from 874 draw calls to 234 with the same look.
- Streetlights now drop out of the lighting calculation until dusk, and their night shaders are built at load so dusk doesn't stutter.
- The town draws at about 30 frames a second when nothing but background life is moving, to save battery. Walking, camera moves, time-of-day changes and the title screen keep the full frame rate.
- Replaced `shop-scenes.js` clerk nameplate `innerHTML` with DOM node construction and structured clerk metadata, and synced typewriter dialogue to `requestAnimationFrame` instead of `setInterval`.

### Fixed

- Fixed WebGL/GPU leaks and rendering overhead: player tokens are reused/repositioned instead of rebuilt on every turn, attract-mode tokens are disposed on stop, `shop-scenes.js` disposes all textures (including unattached canvas textures and steam materials), smokestack puffs use a pooled geometry, town and shop render loops plus title-screen timers/ticker pause when obscured or hidden, and mouse hover raycasts are rAF-throttled with cached bounds and transform-only tooltip positioning.
- Fixed computer player banking so AI players withdraw from savings (including `wdall`) for rent, clothes, degrees, appliances and Parkview Towers, and keep near-term cash reserves instead of immediately sweeping cash back into the bank.
- Reloading a save no longer renumbers the Heights Daily's story counter.
- Passed shared `price()` and `newsMul()` helpers into `shop-scenes.js` so clerk reactions reflect active news discounts and surcharges.
- Delayed week-end transition while a clerk is speaking so **Turn in for the week** and last-hour actions no longer cut off clerk goodbye lines.
- Keyboard focus now stays on the action you just used instead of dropping off the page. If the action runs out it stays focused and says why, a new job or course moves focus to its next step, and anything else that disappears moves focus to the panel heading. Starting a week also puts focus on the panel, and holding Enter no longer repeats an action.
- Tomato buttons, news badges and the title-screen ticker label use ink text instead of white (contrast up from 3.08:1 to 5.27:1), and disabled buttons are solid gray with readable text instead of see-through.
- A missing or outdated game file now shows an error message instead of a blank page, and its **Reload page** button fetches fresh copies of the game's files.

### Removed

- Dead code and leftover `window.claude.hot` hooks from `index.html`.

## [0.5.1] - 2026-12-21

### Fixed

- A news story now stays unread until you open its article. Reloading while a breaking-news alert was on screen used to mark the story as read, so Continue showed no alert and no unread dot. Unread stories now alert again after a reload, tapping Later keeps them unread, and the feed tags them as New.

## [0.5.0] - 2026-12-21

### Added

- Town news. Twenty headlines can hit the Heights, across the economy, housing, jobs, education and everyday life. Each one changes the game for a while: prices climb, paychecks grow, the City Index tumbles, Ironworks goes on strike, a heat wave eats your hours, Starlight runs a half-price film festival, and more. The minimum wage rise lasts for good.
- The Heights Daily, a news app on a phone that slides up when a headline breaks. Tap the alert to read the story and see what it means for you, with how long it lasts.
- A phone button in the top bar that counts the stories in effect and opens the news feed, with earlier stories below.
- News waits until players have settled in. Weeks 1 to 5 are quiet, a mild first headline lands in week 6, 7 or 8, and after that a headline is possible most weeks, with at least one quiet week between headlines. The harshest stories wait until week 10. At most three run at once.
- After the first headline, the monthly economy update arrives as news too.
- Unread news shows on the phone button as a red badge, or as a red dot when no story is in effect. Continuing a saved game opens any story you haven't read yet.
- A family safety net. If you have nothing to wear and no money to fix it for a week, Aunt Marjorie wires you just enough for casual clothes and a meal. Each bailout costs 3 happiness in guilt, and she gets less patient every time.

### Changed

- Clerks no longer repeat themselves. Clicking the same thing again (another shift, another deposit) gets no new line, and walking back in picks a different greeting when there is one.

### Fixed

- Computer players could get stuck for the rest of the game when their work clothes wore out and they couldn't afford new ones. They now set money aside for clothes before spending on fun and classes, fetch savings when they need to, and take a job their current clothes allow when they're short.

## [0.4.0] - 2026-12-15

### Added

- A title screen. The logo is spelled out in toy blocks that drop in and hop when you click them, under the skyline badge from the favicon, with a version sticker on the corner.
- A rotating sticker of tongue-in-cheek mottos under the logo. Click it for another one.
- A "Heights Bulletin" news ticker along the bottom, full of town gossip.
- While the title screen is up, four toy figures stroll the ring road, the camera drifts around the town and a full day passes in under a minute.
- Play, Continue (when a saved game exists) and How to play buttons on the title screen.

### Changed

- Game setup opens from the title screen's Play button, has a Back button, and warns when a new game would replace a saved one.
- Quitting a game from the menu, or playing again after a win, returns to the title screen.

## [0.3.3] - 2026-12-15

### Fixed

- The browser tab shows the game's own icon, a skyline in a white frame, instead of the favicon it borrowed from the gitosaurusrex.github.io domain.

## [0.3.2] - 2026-12-15

### Fixed

- The ducks at Willow Park swim head first instead of backwards.

## [0.3.1] - 2026-12-15

### Added

- A skull on the book stack at Northgate College.
- A printed "We check pockets for outside food" notice on the wall at Starlight Cinema.
- A roll of mints in the duck food dispenser at Willow Park.

### Changed

- Elevator doors at Brickside, Meridian Tower and Parkview Towers now reach the floor.
- The pennant's NORTHGATE lettering shrinks toward the point, following the pennant's taper.
- Price tags at Second Chance Pawn use larger printed text instead of handwriting.
- The sold sign on Keystone Realty's model house is a bigger printed yard sign.
- Margaux's tape measure has markings and metal tips, so it reads as a tape measure.
- The grocer's tent card now advertises free samples from 2012.
- "(ish)" on the Ironworks safety board sits to the right of the number.
- Threadline's mirror hangs lower, clear of the shop sign.

### Removed

- Counter tent cards at Ironworks, Northgate, Threadline, Voltage, Parkview, Keystone, Meridian and Starlight.
- Northgate's stack of forms.
- The hard-to-read second line on the name tags of Dev, Skyler and Desmond.

### Fixed

- Hair no longer lets the top rim of a clerk's head poke through.
- Lowered eyelids now cover the whole eye, so no white shows above a weary or unimpressed look.
- The pawn shop trumpet's bell faces outward, Vinnie's toothpick sits in the corner of his mouth, and the shelf lamp no longer hides the taped note.
- Slanted books at Northgate keep their spine stripes in line with the book.
- The palm fronds at Parkview join the trunk.
- The hanging bulb at Brickside no longer casts a shadow on the wall.
- At Willow Park, the duck food note has no tape, the "Gerald, this means you" note fits on two lines, Fern's pocket no longer covers her name tag, and no willow strand pokes out above its canopy.

## [0.3.0] - 2026-12-15

### Added

- Shop scenes: visiting a location opens a small 3-D view of its interior beside the menu (above it on phones), with a blocky clerk behind the counter.
- Fourteen clerks, one per location, each with their own look, props and running jokes: Rhonda at Sizzle Shack, Mr. Pell at Granite Trust, Sal at Brickside, Tyler at Corner Grocer, Desmond at Starlight, Skyler at Meridian Tower, Trent at Keystone Realty, Bernard at Parkview Towers, Dev at Voltage, Margaux at Threadline, Dr. Halloway at Northgate, Gus at the Ironworks, Vinnie at Second Chance Pawn and Fern at Willow Park.
- Clerks say a dry line when you walk in, picked from your situation (already fed, rent owed, broke, working there), and react to what you buy or do, with a matching facial expression.
- Wall clocks in the shops show town time, from 8:00 at the start of the week to midnight when the hours run out.
- A sun-yellow scrollbar for the location menu that sits inside its rounded corners.

## [0.2.0] - 2026-12-15

### Added

- A version number on the title screen, this changelog, and release steps in the README.
- Streetlights that switch on at dusk, each with a warm light, a halo around the bulb and a soft pool of light on the ground.
- A ring path around the fountain that joins the four park paths.
- Flower bushes on the central park lawn.

### Changed

- The night is darker, so the streetlights stand out.
- Buildings sit 1 unit back from the sidewalk and the pavement is wider.
- The fountain now has a spout with six arcing water streams and ripples in the basin, in place of the ring of coloured balls and the bobbing white ball.

### Fixed

- Player pieces no longer clip awnings, crates, marquees, columns or signs when they walk past or stand at a door.
- The central park bench no longer sits in the pond, and the pond no longer spills onto the path.
- The hair on the two hatless player pieces no longer lets the top of the head poke through.

## [0.1.0] - 2026-12-15

### Added

- The first playable version of Hustle Heights, a 3-D life-sim board game in one `index.html` built with three.js.
- Fourteen stops around a ring road and a 60-hour week, with walking costs and a sun that sets as hours run out.
- 28 jobs across 8 levels, 8 degrees with prerequisites, rent, food, clothes that wear out, savings interest, the City Index fund, a shifting economy and random weekend events.
- Goals for wealth, happiness, education and career, set before each game.
- One to four players on one screen, each a human or a computer player, with a save at the start of every turn.
- A credit to *Jones in the Fast Lane* as the game's inspiration, in the README and the How to play panel.

[Unreleased]: https://github.com/gitosaurusrex/hustle-heights/compare/v0.5.1...HEAD
[0.5.1]: https://github.com/gitosaurusrex/hustle-heights/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/gitosaurusrex/hustle-heights/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/gitosaurusrex/hustle-heights/compare/v0.3.3...v0.4.0
[0.3.3]: https://github.com/gitosaurusrex/hustle-heights/compare/v0.3.2...v0.3.3
[0.3.2]: https://github.com/gitosaurusrex/hustle-heights/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/gitosaurusrex/hustle-heights/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/gitosaurusrex/hustle-heights/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/gitosaurusrex/hustle-heights/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/gitosaurusrex/hustle-heights/releases/tag/v0.1.0
