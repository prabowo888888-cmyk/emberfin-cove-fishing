[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/prabowo888888-cmyk/emberfin-cove-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/prabowo888888-cmyk/emberfin-cove-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Emberfin Cove

A quiet little bay, a wooden dock, and a whole day of fishing squeezed into
seven minutes. Emberfin Cove is a hand-drawn canvas fishing game about
reading the water: charge your cast, watch the bobber tremble through false
nibbles, strike the instant it plunges, then play the line tension while
your catch surges and leaps against you.

## How a day on the dock works

Hold Space (or the mouse) to charge the cast and release to throw — the
farther the bobber lands, the older and heavier the fish that find it.
Once it settles, a shadow drifts in underneath and starts nosing the bait.
Those first dips are only nibbles; striking early spooks the fish for good.
When the bobber truly plunges and the alarm sounds, that is your moment.
Hooked fish fight back with surges and surface-shaking leaps, so you reel
in pulses: hold to gain line while tension sits in the green, ease off
before the red snaps you. Land it at the dock and it joins the day's catch
log with its species, weight and coin value.

## Spots, hours and species

Three spots fish very differently. The Old Dock is honest perch water with
rainbow trout at dawn. The Reed Beds hide painted koi among the lily pads,
with pike striking early. The Deep Channel belongs to whiskered catfish
after dark — and, if the light is fading and your lure is shiny enough,
the golden emberfin. Time matters as much as place: the clock runs from
dawn through golden hour into night, the sky and water change mood with
it, and each of the six species feeds on its own schedule.

## The shop

Every catch can be sold from the log panel, and the coins go straight back
into tackle. A longer rod reaches the far shore where the big fish live, a
stronger line widens the safe tension zone, and a shinier lure talks rare
species into biting. Each upgrade has three levels, and each one changes
how the next cast actually plays.

## Controls

- **Hold / release Space or mouse** — charge and throw the cast
- **Space or click on the bite** — set the hook
- **Hold / release while reeling** — gain line, then ease the tension
- **1 / 2 / 3** — Old Dock, Reed Beds, Deep Channel
- **S** — sell the day's unsold catch
- **H** — hide or show the log and shop panel

Sound is synthesized live with WebAudio — splashes, reel clicks and the
catch chime need no audio files. Everything on screen is drawn with canvas
code; there are no external assets, fonts or network calls.

## Running it

Assemble the deliverable (copies `game/` and `screenshots/` into `out/`
and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

To play, serve the folder statically and open the game, or simply open
`game/index.html` in a browser:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000/game/
```

Requires Node 22 or newer for `main.ts`; the game itself is plain
HTML, CSS and ES modules.

## Layout

- `game/src/main.js` — game state, phases and the render loop
- `game/src/fish-species.js` — species data, catch rolls, fish drawing
- `game/src/scene-render.js` — sky, water, spots, dock and angler
- `game/src/cast-and-reel.js` — cast distance, the fight, splash particles
- `game/src/shop-and-log.js` — catch log, tackle shop and HUD
- `game/src/input.js`, `game/src/sound.js` — controls and synthesized audio
- `game/src/shot-scenes.js` — deterministic staged screenshot moments

<sub>Entered on [make.fun](https://make.fun/?ref=mb5eswkm&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
