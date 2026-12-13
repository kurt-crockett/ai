# Mahjong Hand Finder – Updating the Hands

How hand changes are saved, and how to publish them so everyone gets the new card.

---

## 1. Where your edits are saved

Changes made in the **Hand builder** or **Edit hands** are saved only in the browser on the device where you made them. They are **not** saved to a file you can see in the Files app or Finder.

| Where you edited | Where it's kept |
|---|---|
| iPhone / iPad – Safari | Safari's website data for `kurt-crockett.github.io` |
| iPhone / iPad – Home Screen icon | That web app's own storage (separate from Safari) |
| Mac | The website data of the browser you used (Safari, Chrome…) |

- Each device and each browser has its **own copy**. Nothing syncs between them.
- **Locked card:** while a locked card is open, edits last only until you close the app or the browser tab.

### When saved edits can disappear

- Clearing website data (e.g. **Settings → Safari → Clear History and Website Data**).
- Safari may delete a website's saved data if you haven't used the site in Safari for a few days. Apps opened from the Home Screen aren't affected the same way.

> **Treat your local edits as a draft.** Publish them (below) so they're safe and everyone gets them.

---

## 2. Everyone else reads `mahjong_hands.json` on GitHub

Players' apps load the card from:

```
https://kurt-crockett.github.io/ai/mahjong/mahjong_hands.json
```

They only see your changes after that file is replaced with your new version.

---

## 3. Get the contents of your card

Both buttons are in admin mode under **Edit hands**.

| Button | What you get |
|---|---|
| **Copy as JSON** | Plain, unlocked JSON. Anyone who opens the file can read it. |
| **Lock with password** | A scrambled copy that needs the password. **Use this one** – the live file is locked. |

### Lock with password, step by step

1. Tap **Lock with password**.
2. Type a password (at least 6 characters) in **Password** and **Type it again**. **Lock** turns on when they match.
3. Tap **Lock**. The box now shows the locked contents in a text area, with two buttons:
   - **Copy locked JSON** – copies all of it.
   - **Download file** – saves it as `mahjong_hands.json`:
     - **iPhone / iPad:** goes to **Files → Downloads**
     - **Mac:** goes to your **Downloads** folder

> **Download only works on the GitHub site** (`kurt-crockett.github.io/ai/mahjong/`). In the Claude preview, downloads are blocked – use **Copy locked JSON** there.
>
> If copying is blocked, the text in the box is selected for you – press and hold (or **Cmd+C**) to copy it.

> **No password recovery.** If you forget the lock password, the locked file can't be opened. Keep an unlocked copy safe.

---

## 4. Publish it to GitHub

Pick one:

**A. Send it to Claude**
Paste the copied text in the chat. Claude saves it as `mahjong_hands.json` and pushes it to `ai/mahjong`.

**B. Edit on github.com**
1. Open `ai/mahjong/mahjong_hands.json` on github.com.
2. Tap the **pencil** (Edit).
3. Select all, paste the new contents.
4. Tap **Commit changes**.

**C. Upload the downloaded file**
Upload the `mahjong_hands.json` you downloaded to the `ai/mahjong` folder on GitHub, replacing the old one.

After a minute or two, everyone gets the new card the next time they open the app. A phone that already saved an older card may need a reload.

---

## Quick checklist

- [ ] Sign in to admin mode (tap the title 5 times)
- [ ] Make changes in the **Hand builder**
- [ ] **Edit hands → Lock with password → Lock**
- [ ] **Copy locked JSON** (or **Download file**)
- [ ] Publish: send to Claude, edit on github.com, or upload the file
- [ ] Open the app and check the new hands appear
