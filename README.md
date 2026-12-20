# Too Many Lemons

A billion lemons have buried your street. Start with a cutting board and a lemonade stand, then work your way up to a bucket-wheel digger and an automated press. Save the very last lemon for your own hands.

**[Play the GitHub Pages copy](https://leomarston.github.io/too-many-lemons/)** · [Play on Patch](https://patch.gg/play/jakey/too-many-lemons) · [Game page](https://patch.gg/games/jakey/too-many-lemons)

This public copy preserves Jakey’s editable 1.0.6 source and third-party credits. Solo play uses a WebGPU-capable browser. For Patch room-code multiplayer, use the original Patch release. The standalone build has local-tab co-op, which is not the same as online rooms.

## Build your remix

This is the source for version 1.0.6. Use Node.js 22 or newer and npm.

```sh
npm ci
npm run build
npm test
```

Open `build/index.html` in Chrome. The build embeds the art, audio, fonts and game code in one file. Run `npm run build` again after editing.

To publish a remix, start from the game's Remix action on Patch. Check that `project` in `patch.json` is your remix's handle and choose a version and channel for your project. The preview command in `package.json` also refers to the original game. Replace that handle with yours before using the online multiplayer preview.

## Using a press

Aim at the press you want and press **E** or tap the action button once. That unloads your carrier and runs one stroke. The chopping lever also presses the row it cuts. Hold to keep working.

If the previous press still has lemons or a partial pitcher, aim at the new press and use it to move the batch over. Empty a full dispenser first. In co-op, wait for your teammate to finish the current stroke before switching. The stomping vat still uses Jump.

After building, run `npm run test:presses` with Chrome installed to check workshop purchases, saved batches, touch controls and co-op.

## Completion times on Patch

The last sale reports `stand_completed`. Winning the factory finale reports `game_completed` before the credits. Both include `stand_seconds`, `mode` (solo or coop) and `party_size`. A win also reports `factory_seconds`, `factory_retries` and `total_seconds`. The total matches the scorecard, including saved play across sessions. Offline time and cutscenes are excluded.

Only the host reports a shared run. Replaying a completed finale does not report a new win. The game sends no player names or identifiers. These events are best effort and the game works without Patch.

To verify the timing after building, run `npm run preview -- --trace-events` and then `npm run test:completion` in another terminal. Compare the printed scorecard total with `total_seconds` in the trace. The sandbox test uses a saved checkpoint and does not enter live player analytics.

## Playing on a phone

Open the game in a browser with touch controls. Both orientations work. Landscape gives you more room to see the street. The first launch on a touchscreen selects Low graphics. You can change this in Settings → Graphics.

- Move with the left stick. Push it all the way to sprint. Drag anywhere else on the street to look around.
- Aim the dot at a lemon and tap Pick. Tap the compass to face your next stop or the garage icon to find the workshop.
- Hold the yellow action button to work. Slide your finger while holding to speed up a press. Hold Throw to aim and release to toss a lemon.
- Steer vehicles with the stick and tap Park to get out. In the factory, push forward to run and tap Jump to clear gaps. Tap the red button and the choices on the sign at the final desk.
- In co-op, tap Wave or stand next to another player and use Pass while carrying a lemon or cup.

After building, run `npm run test:mobile` with Chrome installed to check phone layouts, touch input, equipment, the finale and co-op in two local tabs. The tests use separate browser profiles and saved checkpoints. To try the game on a phone, serve the contents of `build/` on a trusted network and open that address in the phone’s browser.

## Where to start

- Adjust equipment prices, requirements and processing rates in [progression.js](src/progression.js). Automatic upgrades based on lifetime sales live in [stand.js](src/stand.js).
- Change the shape of the pile in [hill.js](src/hill.js) and the machines in [equipment.js](src/equipment.js). [works.js](src/works.js) runs the production line.
- Explore [the factory finale](src/finale.js) or [the co-op code](src/coop/live.js).
- Check a new balance with [the route simulator](qa/route.mjs) and [the endgame tests](qa/pacing-test.mjs). The tests check the original pacing and prices, so review those expectations when changing the economy.

## Playing together

Choose **Co-op** to host a room. Up to three friends can join with the six-character code. The host saves the shared street. Press **X** to pass a lemon or cup and **B** to wave.

For a local test, open the same HTML file in two tabs of one browser profile. Patch supplies the game SDK for online play. Run `npm run test:tabs` to check local co-op or `npm run test:menus` to check graphics settings. Both require Chrome.

## Credits

The project's code and art use the licence listed on its [Patch page](https://patch.gg/games/jakey/too-many-lemons). See [third-party notices](THIRD_PARTY.txt) and [audio credits](src/audio/CREDITS.md) for the libraries, fonts, recordings and their respective licences.


## Gameplay screenshots

Screenshots by Jakey from the [original Patch game page](https://patch.gg/games/jakey/too-many-lemons).

![Carrying two fresh lemons in front of a mountain of a billion more.](screenshot-lemon-pile.webp)

![Squeezing a lemon by hand into the pitcher at the cutting board.](screenshot-hand-press.webp)

![Carrying two cups of lemonade to customers under the red and white canopy.](screenshot-lemonade-stand.webp)

![Comparing equipment in the garage catalogue with the wheelbarrow selected.](screenshot-garage.webp)

![Rolling a loaded wheelbarrow toward the stand and the new presses.](screenshot-wheelbarrow.webp)

![A bucket wheel digs into the lemon hill and feeds a conveyor belt.](screenshot-bucket-wheel.webp)

![A conveyor carries lemons into an automated press beside the house.](screenshot-automated-press.webp)

