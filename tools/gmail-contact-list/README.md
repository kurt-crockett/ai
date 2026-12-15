# Contact list from Gmail

`cls-contact-list.gs` is a **Google Apps Script** that builds a list of everyone who used the contact form on [centerlinesports.app/contact](https://centerlinesports.app/contact/). It runs inside your own Google account, so the list stays private. **Never commit the resulting list (names or email addresses) to this public repo.**

## How it works

Every form message arrives in Gmail (Web3Forms → ImprovMX → Gmail) with a subject that starts with a tag such as `[CLS Hockey]` or `[CLS Coming Soon] Notify me: Volleyball`. The script searches Gmail for those subjects, reads the Name, Email, Topic, and Message fields from each one, and writes them into the Google Sheet it's attached to.

| Tab | Contents |
|---|---|
| **All messages** | One row per form message (newest first): date, name, email, topic, sport, message |
| **People** | One row per email address: name, every topic and sport they asked about, message count, first and last contact |

The site's own address and your replies (which don't start with `[CLS`) are skipped.

## Setup (one time)

1. Create a Google Sheet, for example "Center Line Sports contacts", using the Google account that receives the forwarded mail.
2. In the Sheet: **Extensions → Apps Script**. Delete the sample code, paste in `cls-contact-list.gs`, and **Save**.
3. Pick **refreshList** in the function menu and click **Run**. Approve access to Gmail and the Sheet. Google may say it "hasn't verified this app"; because it's your own script, click **Advanced → Go to … (unsafe)**.
4. Reload the Sheet. A **Center Line Sports** menu appears.

## Using it

- **Center Line Sports → Refresh list** rebuilds both tabs from Gmail at any time.
- **Center Line Sports → Copy Notify me emails for one sport…** asks for a sport (for example, `Volleyball`) and shows everyone who asked to be notified, ready to paste into **BCC**.
- **Daily refresh (optional):** in the Apps Script editor, run **turnOnDailyRefresh** once to refresh every morning at 6 a.m.

## Settings (top of the script)

| Setting | Default | Purpose |
|---|---|---|
| `GMAIL_QUERY` | `subject:"CLS" -in:trash -in:spam` | Which emails to read |
| `EXCLUDE_EMAILS` | the site's own address | Addresses to leave out (for example, test messages) |
| `MAX_THREADS` | `2000` | The most threads to read per refresh |

## When you email people from the list

- Email them only about what they asked for. A "Notify me: Volleyball" request is permission to hear about volleyball.
- Use **BCC** so recipients don't see each other's addresses.
- Include a way out ("Reply 'stop' and I'll remove you"), and honor it.

## If a column comes out empty

The script looks for lines like `Name: …` or `Name<tab>…` in the email text. If Web3Forms changes its email layout and the Name or Message column comes out blank, adjust the `field_` function to match the new layout.
