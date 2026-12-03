# Photo Bingo: setup steps (phone-friendly)

You only need to do these once. Each step works in a phone browser.
**Tip:** the Firebase and Google Cloud consoles are easier with **“Desktop site”** turned on
(Chrome: ⋮ menu → Desktop site. Safari: **aA** button → Request Desktop Website).

Your game will live at: **https://hailymeyer.github.io/Bingo/**

---

## 1. Turn on GitHub Pages

1. Open **github.com/hailymeyer/Bingo** and sign in.
2. Tap **Settings** (on a phone, it may be under the **···** menu at the top of the repo).
3. In the left menu, tap **Pages**.
4. Under **Build and deployment → Source**, choose **Deploy from a branch**.
5. Under **Branch**, choose **main** and folder **/ (root)**, then tap **Save**.
6. Wait 1–2 minutes and refresh. The page shows **“Your site is live at https://hailymeyer.github.io/Bingo/”**.

Every new commit to `main` republishes the site automatically. It takes about a minute.

---

## 2. Make sure Anonymous sign-in is on

1. Open **console.firebase.google.com** → project **photo-bingo**.
2. Menu (☰) → **Build → Authentication** → **Sign-in method** tab.
3. If **Anonymous** isn't listed as **Enabled**, tap **Add new provider → Anonymous → Enable → Save**.

---

## 3. Add the GitHub Pages domain to Authorized domains

1. Still in **Authentication**, tap the **Settings** tab.
2. Tap **Authorized domains** → **Add domain**.
3. Type **`hailymeyer.github.io`** (no `https://`, no `/Bingo`) → **Add**.

---

## 4. Paste the Firestore rules

1. Open **`firestore.rules`** in this repo on GitHub and tap the **Copy raw file** button (the two-squares icon).
   - If you can't find the button, tap **Raw**, then select all and copy.
2. Firebase console → ☰ → **Build → Firestore Database** → **Rules** tab.
3. Select everything in the editor, delete it, and paste.
4. Tap **Publish**.

## 5. Paste the Storage rules

1. Copy **`storage.rules`** from this repo, the same way.
2. Firebase console → ☰ → **Build → Storage** → **Rules** tab.
3. Replace everything with the copied text → **Publish**.
4. **If a popup asks to let Storage rules access Firestore** (“cross-service rules”), tap **Allow / Grant**.
   The rules use it to check who is in a game before letting them delete photos.

> If you change the rules later, paste them again and publish. Changes apply within about a minute.

---

## 6. Add the 1-day auto-delete rule for photos

This is a safety net: any photo older than 1 day is deleted automatically, even if the app didn't clean it up.

1. Open **console.cloud.google.com/storage/browser** and make sure the project at the top is **photo-bingo-e8ad1**.
2. Tap the bucket **`photo-bingo-e8ad1.firebasestorage.app`**.
3. Tap the **Lifecycle** tab (on a narrow screen, swipe the tab row sideways to find it).
4. Tap **+ Add a rule**.
5. **Select an action:** choose **Delete object** → **Continue**.
6. **Select object conditions:** tick **Age** and enter **1** (days) → **Continue**.
7. Tap **Create**.

You should now see one rule: *Delete object, Age: 1 day*.

---

## 7. Check the budget alert (already planned)

Google Cloud console → **Billing → Budgets & alerts**. There should be a budget of about **$1** with email alerts.
At friend-group scale, the app stays within the free allowance.

---

## 8. Try it

1. Open **https://hailymeyer.github.io/Bingo/** on your phone.
2. Enter your name → **New game** → **Share link** to send it to friends.
3. If you see **“Could not sign in”**, recheck steps 2 and 3.
   If something says **“That isn't allowed right now”**, recheck that the rules from steps 4–5 were published.

---

### What the rules enforce (quick reference)

- Only signed-in (anonymous) devices can read or write.
- Only the host can change the pattern or status, remove squares, deal cards, or confirm/reject bingos.
- Each player can submit at most 10 squares, only while in the lobby.
- Anyone in the game can mark any card, but only at a square that card really has, and only as themselves.
- **A mark can be removed only by the card's owner or the person who made it. The host cannot remove marks.**
- Photos: images under 1 MB, uploaded only into your own folder. Players in the game (including the host,
  for cleanup) can delete them.
