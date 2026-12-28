# CampusFind

CampusFind is a campus lost-and-found frontend for finding reported items, privately submitting a claim, and letting staff review claims and confirm returns.

## Run locally

From this directory, serve the files with a static web server (the app uses `fetch` for its demo data):

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Screens in this frontend slice

- `#browse` (default): landing page, filters, status tabs, and item cards.
- `#claim/0002`: item details and private claim form. Other item IDs can be opened from their cards.
- `#admin`: staff dashboard with claim review, post review, and return confirmation.

The router keeps other hash routes available for teammate screens. Teammate code can register a renderer with `window.CampusFind.registerScreen("activity", renderActivity)` and navigate with `window.CampusFind.navigate("#activity")`.

## Backend integration

The interface calls a small data adapter exposed as `window.CampusFind.api`. Set `window.CAMPUSFIND_API_BASE_URL` before `js/script.js` is loaded to enable the backend adapter; when unset, the app uses demo items in `data/db.json` and loads the separate admin demo queue from `data/admin-demo.json` only when the admin screen is opened.

For example, set `window.CAMPUSFIND_API_BASE_URL = "/api"` in an inline script in the page `<head>` before the deferred `js/script.js` script tag.

The adapter currently expects:

| Method | Suggested endpoint |
| --- | --- |
| `getItems()` | `GET /items` |
| `getItem(id)` | `GET /items/:id` |
| `submitClaim(data)` | `POST /claims` |
| `getAdminDashboard()` | `GET /admin/dashboard` |
| `reviewClaim(id, status)` | `PATCH /admin/claims/:id` |
| `confirmReturn(id)` | `POST /admin/claims/:id/confirm-return` |
| `reviewPost(id, status)` | `PATCH /admin/posts/:id` |

These are frontend integration defaults, not a required backend implementation. The backend team can agree on routes and update the adapter in `js/script.js`. Public item responses may include a verification question, but must never include its expected answer or a claimant's phone number. Only authorized staff responses should include claim answers and student details; client-side visibility is not an access-control boundary.

`GET /items` returns an array with `id`, `title`, `status`, `category`, `location`, `date`, and `description`; `locationDetail`, `icon`, and `verificationQuestion` are optional. `POST /claims` accepts `{ "itemId": "...", "answer": "...", "phone": "..." }` and returns `{ "id": "...", "status": "review", "submittedAt": "YYYY-MM-DD" }`. The staff dashboard returns `{ "summary": { "claimsToReview": 0, "postsAwaitingApproval": 0, "awaitingPickup": 0, "returnedCount": 0 }, "claims": [], "posts": [] }`; claim rows include `itemId`, `status`, `question`, `expectedAnswer`, `claimantAnswer`, and the associated item/student display fields. Claim row statuses are `review`, `pickup`, `rejected`, or `returned`; post statuses are `pending`, `approved`, or `deleted`. The claims queue count includes claims awaiting review and approved claims awaiting pickup.

Both demo JSON files are publicly served static fixtures, not protected storage. They contain illustrative data only; never put real claim answers, phone numbers, or student records in them. The backend must enforce staff access for claim details. Successful demo actions update the current page state only.
