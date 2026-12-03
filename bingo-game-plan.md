# Photo Bingo — Build Plan

A web app, built for phones, that a group of friends plays together. One person hosts and shares a link. Everyone submits bingo squares, the host deals cards, and players mark squares by taking a photo as proof.

## Stack and deployment (decided)
- **Front end:** a static, mobile-first web app. Plain HTML/JS or a light framework, with the Firebase JS SDK loaded from a CDN.
- **Hosting:** GitHub Pages (e.g. `username.github.io/bingo`). The user works from a phone, so Claude Code in the Claude app commits to the GitHub repo and Pages publishes it automatically. Firebase Hosting is **not** used.
- **Backend:** Firebase on the **Blaze plan** with a budget alert of about $1 (the user has chosen this).
  - Firestore: realtime game state
  - Anonymous Authentication: a hidden per-device ID, with no login screen
  - Cloud Storage: photos (needs the Blaze plan; the free usage allowance still applies)
- **Manual console tasks for the user, done in a phone browser:**
  - Paste the Firestore and Storage security rules into the console rules editors.
  - Add the GitHub Pages domain to Firebase Auth → Authorized domains.
  - Add a Storage lifecycle rule that deletes objects older than 1 day.
- **What the user provides:** the Firebase web app config snippet (apiKey, projectId, etc.). It is not secret.

## Game flow
1. **Create:** the host enters a name and taps New Game. The app creates a short code (e.g. `K7QX`) and a share link `/…#K7QX` (or a `?g=` parameter, whichever works on GitHub Pages).
2. **Join:** players open the link and enter a name. The anonymous auth ID and localStorage let them rejoin after a refresh.
3. **Submit squares:** each player submits 8–10 squares. The lobby shows who has joined, each player's count, and the total pool against the 24 minimum.
   - The submitter is stored only to enforce the per-player limit and is **never shown** to other players.
4. **Host setup:**
   - Choose the win pattern: any line, X, four corners, blackout, and so on.
   - Remove duplicate or inappropriate squares before dealing.
5. **Deal:** the Create Cards button is enabled only when the pool has at least 24 squares.
   - Each player gets a 5×5 card with a FREE center and 24 random squares from the pool, each card shuffled separately.
   - A player's own submissions **can** appear on their own card.
6. **Play:** marking a square requires a photo (details below). Each player sees mini boards of the other players, showing only filled or empty dots, plus an "X away" hint. No square text and no photos appear on mini boards.
7. **Winners:** the game **keeps going** after the first bingo.
   - A ranked winners list builds up (1st, 2nd, 3rd…).
   - Each new bingo shows a banner on every phone and reveals the winner's card with photo thumbnails so the group can verify it.
   - The host confirms or rejects each bingo.
   - Winners keep playing.
8. **End:** the host taps End Game, or Play Again to reuse the squares and deal new cards.

## Marking with photos
- Tapping an unmarked square opens the camera directly with `<input type="file" accept="image/*" capture="environment">`. Some Android phones may also offer the gallery; that is acceptable.
- The player sees a preview with Use Photo / Retake.
- **Downscale on the phone before upload:**
  - Resize so the longest side is at most 800 px, then save as a JPEG at about 0.8 quality via canvas.
  - Handle EXIF orientation correctly. Re-encoding strips metadata, including GPS location.
  - Target size is roughly 100–200 KB.
- While uploading, the square shows a spinner. A failed upload shows Retry instead of losing the photo.
- After the photo, a sheet asks whether to mark the square for others:
  - **Just me** (the default)
  - **Everyone:** every card that contains that square
  - **Choose players:** checkboxes, listing only players whose card has that square
- One photo serves as the proof for every card it is applied to.
- Each mark stores `markedBy` and `photoPath`. Squares marked by someone else show a small initial, and the affected players get a toast, e.g. "Sam marked 'Dow wearing a hat' for you".
- The FREE space needs no photo.
- Tapping a marked square opens its photo full screen, with who took it and a Remove mark button.

## Removing marks
- The **card owner** can remove any mark on their own card.
- The **person who made a mark** can remove it, including through Undo right after a group mark, which removes it from every card it was applied to.
- The **host cannot remove marks.** The security rules must enforce this.
- A confirmation step prevents accidental removals.
- When the last mark that uses a photo is removed, delete the photo from Storage.
- If removing a mark breaks a player's bingo, remove them from the winners list and notify the group.
- Re-check for wins after every mark or unmark, including marks made by other players.

## Photo cleanup
- When the host starts New Game or Play Again, the host's client deletes the previous game's folder, `games/{code}/…`.
- As a safety net, the Storage lifecycle rule deletes anything older than 24 hours.
- Photos are not kept.

## Data model (Firestore)
`games/{code}`:
- `hostId`
- `status`: `lobby | playing | finished`
- `pattern`
- `createdAt`
- `winners: [{playerId, place, at, confirmed}]`

`games/{code}/squares/{id}`:
- `text`
- `submitterId` (hidden in the UI)

`games/{code}/players/{uid}`:
- `name`
- `card`: 25 square IDs, index 12 = FREE
- `marks`: `{index: {markedBy, photoPath, at}}`

Storage path: `games/{code}/{uid}/{timestamp}.jpg`

## Security rules (summary)
- Only signed-in (anonymous) users have access.
- Only the host can change game settings, status, the pattern, square removal, and dealing, and can confirm winners.
- Players can create up to 10 squares each.
- **Adding marks:**
  - Any player can add a mark to any card, but only at an index that card actually has.
  - The `markedBy` value must equal the caller's ID.
- **Removing marks:** only the card owner or the mark's `markedBy` user can remove it. The host has no override.
- **Storage:** uploads must be images under about 1 MB, under the uploader's own uid folder. The host can delete the game folder during cleanup.

## Build phases
1. Create and join a game, plus the lobby
2. Submitting squares and the host's review
3. Dealing cards and the card view
4. Photo marking, downscaling, and sharing a mark with other players
5. Mini boards
6. Win detection, the winners list, and bingo reveal and confirm
7. Removing marks and Undo
8. Photo cleanup and Play Again
9. Polish: sounds, confetti, offline and retry handling

## Setup checklist for the user
1. Create the Firebase project (Analytics optional).
2. Upgrade to Blaze and set a budget alert of about $1 in Google Cloud Billing.
3. Enable Firestore, Anonymous Auth, and Storage in the same US region.
4. Register a web app, skip Firebase Hosting, and copy the config snippet.
5. Create a free GitHub account and repo, and turn on GitHub Pages.
6. After the first build, paste the security rules, add the Pages domain to the authorized domains, and add the Storage lifecycle rule.
