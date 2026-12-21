# Portfolio

Two versions of the same portfolio, served by Vercel from this repo.

| Path | What it is |
|---|---|
| `/` | The desk: a top-down desk you move a lamp over. Each object opens a file. |
| `/formal/` | The formal version: a conventional one-page portfolio. |
| `/sybil-desk/` | The sybil-desk cluster explorer, copied from `AhsonNoaman/sybil-desk` (`docs/index.html`). |
| `/preseason/` | Date ranges for internships that haven't opened yet, from past openings. The dates are a snapshot, not a live feed. |

The desk does not link to the formal version. Old `/desk/` addresses redirect to `/`.

## Choosing the homepage

The root of the domain is the desk. To switch:

- **One click:** Actions tab → **Switch homepage** → **Run workflow** → pick `desk` or `formal`.
- **By hand:** in `vercel.json`, add a redirect from `/` to `/formal/` (or remove it) and commit.

Vercel redeploys on every push to `main`. The redirect is temporary (307), so browsers do not
cache it and a switch takes effect as soon as the deploy finishes.
