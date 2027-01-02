# Hustle Heights

A 3-D life-sim board game for the browser, built with [three.js](https://threejs.org/).

**[▶ Play Hustle Heights in your browser](https://hustle-heights-alpha.vercel.app/)**

Fourteen stops around one ring road and sixty hours a week. Land a job, earn degrees, build your savings and keep smiling. Reach all four goals to trigger the final round, then finish it with the best total score.

## Inspiration

Hustle Heights is directly inspired by *Jones in the Fast Lane*, the 1990 life-sim board game from Sierra On-Line. It borrows the genre and the core idea: a weekly time budget, a town of shops and workplaces, and goals for wealth, happiness, education and career. The town, buildings, characters, names, art, rules and numbers are all original. It is a fan-made homage, not affiliated with or endorsed by Sierra or the owners of that game, and it contains none of the original's assets.

## Play

Play the live build at **https://hustle-heights-alpha.vercel.app/**. No install needed.

To give it a window and icon of its own, install it: in Chrome on a computer, click the install icon at the right of the address bar; on Android, open the menu, then choose **Install and create shortcut** and **Install**. The installed game needs an internet connection and is always the same version as the website. Saves made in Chrome at that address carry over.

To run it yourself: the game uses native ES modules with no build step—`index.html` (3-D town, HUD and game loop), `constants.js` (town layout, jobs, degrees, items and news catalog), `sim.js` (pure simulation, pricing, save validation and computer player logic), `shop-scenes.js` (3-D shop interiors and clerks), and `audio.js` (the zero-dependency Web Audio soundtrack and sound effects). It loads three.js (with Subresource Integrity) and three Google Fonts from CDNs, so you need an internet connection.

Because browsers block ES module imports over `file://`, serve the folder over local HTTP and open it in a browser:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Testing

Simulation, pricing, news, save-validation and headless AI tests run on Node.js (20+) with zero dependencies:

```bash
npm test
```

A browser test opens the real `index.html` in headless Chrome and plays a turn, and checks that a broken or half-updated copy shows an error with a working reload button instead of a blank page. It needs Google Chrome, and its two dev dependencies stay in `tests/browser`, so the game itself still has none:

```bash
npm ci --prefix tests/browser
npm run test:browser
```

Both run on every pull request.

## How it works

- **Weeks:** every player gets 60 hours a week. Walking one block costs 2 hours, or 1 with a scooter. Click a building to walk there, then choose an action. The sun sets as your hours run out.
- **Needs:** eat every week at Sizzle Shack, or keep groceries at home. Skip it and you start the next week weak. Rent is due every 4 weeks at Keystone Realty. Late rent means half your wages go to the landlord.
- **Jobs:** 28 jobs across 8 levels. Each needs the right clothes, experience (shifts worked) and sometimes degrees. Clothes wear out.
- **Education:** 8 degrees at Northgate College, with prerequisites. Enroll, then attend classes.
- **Money:** savings earn interest, the City Index fund moves every week, and the economy shifts every month.
- **Luck:** random weekend events, break-ins at the cheap apartment, appliances that break, scratch cards at the pawn shop.
- **Town news:** from week 6, headlines in the Heights Daily phone app shake up prices, pay, rent, jobs and classes for a few weeks at a time.
- **Goals:** wealth, happiness, education and career. You set their targets before the game starts.
- **Winning:** when a player reaches all four goals, everyone still to play that week gets their turn. Then the highest total of the four scores wins, counting only players who reached every goal. Ties go to the higher net worth, then to whoever got there first.

## Players

1–4 players sharing one screen. Each seat can be a human or a computer player. The game saves itself in the browser after every walk and action, so a reload picks up where you left off.

## Controls

- Click or tap a building to walk there.
- Keyboard navigation: use **Places** in the top bar (arrow keys / Home / End / Enter) or focus the ring-road map control and browse stops with arrow keys and Enter. Press **Escape** to close open dialogs, menus or location panels.
- Drag to orbit the camera; scroll or pinch to zoom.
- **End week** ends your turn early. **Me** shows your stats. **Skip ahead** speeds through computer turns.

## Installable app

`manifest.json` makes the game installable, and its paths are relative so it works at any address. Keep its `id` as it is: changing it would make browsers treat installed copies as a different app. There is deliberately no service worker. Chrome doesn't need one to install the game, and caching files in one could pair a new page with old scripts after a deploy.

## Versions and releases

Hustle Heights uses [Semantic Versioning](https://semver.org/). The current version is shown on the title screen, and every release is listed in [CHANGELOG.md](CHANGELOG.md). Until 1.0.0, a new feature bumps the minor number (0.2.0 to 0.3.0) and a fix bumps the patch number (0.2.0 to 0.2.1).

To release a new version:

1. As you make changes, add them under `## [Unreleased]` in `CHANGELOG.md`, grouped as Added, Changed, Fixed or Removed.
2. Pick the new version number, then rename `[Unreleased]` to `[X.Y.Z] - YYYY-MM-DD`, add a fresh empty `## [Unreleased]` above it, and update the compare links at the bottom of the file.
3. Update `VERSION` in `constants.js` (and `"version"` in `package.json`).
4. Commit to `main`, then tag and publish the release:

```bash
git tag -a vX.Y.Z -m "vX.Y.Z"
git push origin vX.Y.Z
gh release create vX.Y.Z --title "vX.Y.Z" --notes "Paste this version's CHANGELOG section here"
```

Vercel redeploys the live game from `main`, so it shows the new number once the commit lands. GitHub Pages still serves a copy at the old address, which can lag by about 10 minutes.

## License

Hustle Heights is released under the [MIT License](LICENSE). Copyright (c) 2026 gitosaurusrex.

three.js (MIT) and the Google Fonts Baloo 2, Caveat and Nunito (SIL Open Font License 1.1) load from CDNs, aren't included in this repository, and keep their own licenses.
