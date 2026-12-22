# Breakwater Frontier

A six-chapter science fiction game by Jay Owen. Explore an island by rover alone or with a squad of up to four. Part of [Owen Arcade](https://owenarcade.com). [Play it here](https://breakwater-frontier.jay-2fd.workers.dev/).

## Controls

Select Garage on the title screen to rotate and zoom both vehicles.

Use Map to place a pin. Drive through the pines to break them. Stumps and fallen trunks stay until you reset the session. Rocks and buildings remain solid. Tap Rover to summon your vehicle, Skip to board immediately, or Exit to walk. Collect two orange flight logs or reach chapter five to unlock the skiff.

On iPhone, hold the left stick to move. Drag the right side of the screen to look. Hold and drag the large orange button to fire and aim together. Use the magnifier to zoom. The arrows jump and dash.

On desktop, Tab opens the map, E calls or exits the rover and a second E during pickup skips the animation and V calls the skiff. Use WASD to move, Shift to sprint and the mouse to look. The left and right buttons fire and zoom. Space jumps, Q dashes, R reloads and P pauses.

Solo progress stays on the current device and in the current app or browser. Multiplayer rooms use an invite link or a code. The leader picks the chapter and runs the match. Leaving as the leader closes the room. Online sessions leave solo checkpoints intact.

## Build it

You need Node.js 20 or newer. From this folder run:

```bash
npm ci
npm run build
```

The web game goes into `frontier/dist`. To play it with multiplayer on your computer, run `npx wrangler dev` from the `frontier` folder.

To put your version online, change the name in `frontier/wrangler.jsonc` and deploy to your own Cloudflare account. Multiplayer uses Cloudflare Durable Objects.

For iPhone, set your server address in `frontier/src/link.js` and `frontier/ios/Breakwater/Game.swift`. Run the web build, open `frontier/ios/Breakwater.xcodeproj` in Xcode, then choose your own team and bundle ID.

The vehicle panels are already built. If you edit the hull shapes, rebuild them with Blender by running `blender -b -P src/bevel.py` from `frontier`.

## What you can do

You can play it, change it and share your version for free. Schools and charities can use it too.

- **Give credit.** Every copy you share must include LICENSE.md with its "Required Notice" line. Please also put "Based on Breakwater Frontier by Jay Owen, owenarcade.com" on your title screen.
- **No commercial use.** You can't sell the game or your version of it, and you can't run it to make money.
- **Use your own name.** The license covers the game's files. The Breakwater Frontier name and the Owen Arcade name and logo are not included, so give your version a new title.

The full terms are in [LICENSE.md](LICENSE.md) (PolyForm Noncommercial 1.0.0). Outside work is listed in [THIRD-PARTY.md](THIRD-PARTY.md). To ask about commercial use, contact Jay through [owenarcade.com](https://owenarcade.com).
