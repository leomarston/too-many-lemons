# Too Many Lemons

A billion lemons have buried your street. Start with a cutting board and a lemonade stand, then work your way up to a bucket-wheel digger and an automated press. Save the very last lemon for your own hands.

[Play on Patch](https://patch.gg/play/jakey/too-many-lemons) · [Game page](https://patch.gg/games/jakey/too-many-lemons)

## Build your remix

This is the source for version 1.0.3. Use Node.js 22 or newer and npm.

```sh
npm ci
npm run build
npm test
```

Open `build/index.html` in Chrome. The build embeds the art, audio, fonts and game code in one file. Run `npm run build` again after editing.

To publish a remix, start from the game's Remix action on Patch. Check that `project` in `patch.json` is your remix's handle and choose a version and channel for your project. The preview command in `package.json` also refers to the original game. Replace that handle with yours before using the online multiplayer preview.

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
