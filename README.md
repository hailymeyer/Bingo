# 🙄 Judgy BINGO for Shitty People

A phone-first bingo game for a group of friends. One person hosts and shares a link,
everyone adds squares, the host deals cards, and you mark a square by taking a photo of it.

**Play:** https://hailymeyer.github.io/Bingo/

- First-time setup (Firebase rules, auth domain, photo auto-delete, GitHub Pages): see **[SETUP.md](SETUP.md)**.
- The full design: **[bingo-game-plan.md](bingo-game-plan.md)**.

## How it's built

A static site with no build step, hosted on GitHub Pages. It loads the Firebase JS SDK from the CDN.

| File | What it does |
| --- | --- |
| `index.html`, `css/style.css` | Page layout and styles |
| `js/app.js` | Game screens, live sync, marking, winners, host controls |
| `js/patterns.js` | Win patterns and "X away" math |
| `js/image.js` | On-phone photo downscale (≤800 px JPEG, EXIF-rotated, metadata stripped) |
| `js/fx.js` | Sounds, confetti, vibration |
| `js/firebase.js` | Firebase config and setup |
| `firestore.rules`, `storage.rules` | Security rules. Paste them into the Firebase console. |
| `tests/` | Optional rules tests for the Firebase emulator (`cd tests && npm i && npm test`, needs Java) |

### Data (Firestore)

- `games/{code}`: `hostId`, `hostName`, `status` (`lobby`/`playing`/`finished`), `pattern`, `round`, `createdAt`
- `games/{code}/players/{uid}`: `name`, `card` (25 square IDs, index 12 = `FREE`), `round`
- `games/{code}/squares/{uid}_{0-9}`: `text`, `submitterId` (never shown). The ID slot caps it at 10 each.
- `games/{code}/marks/{round}_{owner}_{index}`: `markedBy`, `markedByName`, `photoPath`, `groupId`, `at`
- `games/{code}/winners/{round}_{uid}`: `playerId`, `confirmed` (`null` / `true` / `false`), `at`. Places are ordered by time.

Marks and winners are their own documents, not fields inside the player and game docs. That lets the security
rules check each one separately. For example, only the card owner or the mark's maker can delete a mark, and the
host has no override.

Photos are stored at `games/{code}/{uid}/{timestamp}.jpg`.

For local testing with the Firebase emulators, open the site with `?emulator` in the URL.

**Sponsor ad:** `js/ad.js` shows a full-screen Premier Duo Permanent Lighting ad at a random time about once an hour
(45–75 min apart). It must be watched for 10 seconds before it can be closed, and tapping it opens the website.
Photos are in `img/ad/`. To preview it right away, add `?ad` to the URL: https://hailymeyer.github.io/Bingo/?ad

**Texts from Emmett:** `js/textmsg.js` holds 48 fake iPhone Messages texts from "Emmett Hall". The host sends them from
a hidden panel: tap the **HOST** badge in the host panel, pick players, then send a random message (different for each
player), a specific one, or your own (`{name}` becomes the player's name). Texts go through `games/{code}/texts`, which
only the recipient and the host can read. Preview one: https://hailymeyer.github.io/Bingo/?text

## Home Screen app

`manifest.webmanifest`, the icons and the iPhone launch screens in `img/app/` make the site open full screen, like an app, when it's added to a Home Screen. The start screen shows a "Make it an app" tip with the steps (hidden once installed or dismissed). `img/app/icon.svg` is the icon's source.

## Music

`js/music.js` plays an original, generated game-show theme (no audio files) on the start, join and lobby screens, and goes quiet once cards are dealt. Stingers: dun-dun-DUNNN when cards are dealt, a fanfare for a bingo, and a sad trombone when the host rejects one. 🎵 in the header turns the theme on/off; 🔇 silences everything.
