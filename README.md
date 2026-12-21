# Portfolio

Two versions of the same portfolio, served by Vercel from this repo.

| Path | What it is |
|---|---|
| `/desk/` | The desk: a top-down desk you move a lamp over. Each object opens a file. |
| `/formal/` | The formal version: a conventional one-page portfolio. |
| `/sybil-desk/` | The sybil-desk cluster explorer, copied from `AhsonNoaman/sybil-desk` (`docs/index.html`). |
| `/preseason/` | Date ranges for internships that haven't opened yet, from past openings. The dates are a snapshot, not a live feed. |

Each version links to the other, so a visitor can always switch.

## Choosing the homepage

The root of the domain redirects to one of the two. To switch:

- **One click:** Actions tab → **Switch homepage** → **Run workflow** → pick `desk` or `formal`.
- **By hand:** in `vercel.json`, change `"destination": "/desk/"` to `"/formal/"` (or back) and commit.

Vercel redeploys on every push to `main`. The redirect is temporary (307), so browsers do not
cache it and a switch takes effect as soon as the deploy finishes.
