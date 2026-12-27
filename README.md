# Portfolio

Two versions of the same portfolio, served by Vercel from this repo.

| Path | What it is |
|---|---|
| `/` | The desk: a top-down desk you move a lamp over. Each object opens a file. |
| `/formal/` | The formal version: a conventional one-page portfolio. |
| `/sybil-desk/` | The sybil-desk cluster explorer, copied from `AhsonNoaman/sybil-desk` (`docs/index.html`). |
| `/preseason/` | Date ranges for internships that haven't opened yet, from past openings. The dates are a snapshot, not a live feed. |
| anything else | `404.html` sends wrong addresses to the desk. `/work`, `/route`, `/resume`, `/contact`, `/about`, `/ledger` and `/off` open that file. |

The desk does not link to the formal version. Old `/desk/` addresses redirect to `/`.

## Links to a single file

Every file on the desk has its own link, for example `/#work` or `/#resume`. It skips the entrance and opens the file.

## Visitor counts

Vercel Web Analytics is on for the project. It counts visits, and which files and moments get opened, without cookies.
On the desk each one appears as a page: `/work`, `/resume`, `/poker-hand`, `/late-show`, `/your-visit`. The formal version is not counted.

The visit replay on the desk ("watch it back") is separate. It is made in the browser and is not saved or sent.

## Choosing the homepage

The root of the domain is the desk. To switch:

- **One click:** Actions tab → **Switch homepage** → **Run workflow** → pick `desk` or `formal`.
- **By hand:** in `vercel.json`, add a redirect from `/` to `/formal/` (or remove it) and commit.

Vercel redeploys on every push to `main`. The redirect is temporary (307), so browsers do not
cache it and a switch takes effect as soon as the deploy finishes.
