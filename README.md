# CampusFind

CampusFind is a campus lost-and-found frontend for finding reported items, privately submitting a claim, and letting admins review claims and confirm returns.

## Run locally

From this directory, serve the files with a static web server (the app uses `fetch` for its demo data):

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Screens in this frontend slice

- `#browse` (default): landing page, filters, status tabs, and item cards.
- `#claim/0002`: item details and private claim form. Other item IDs can be opened from their cards.
- `#admin`: admin dashboard with claim review, post review, and return confirmation.
- `#admin/board`: the public board shown inside the admin layout (sidebar stays visible).
- `#admin/report`: add a found item inside the admin layout. Items added by an admin go live on the board immediately.

Publishing rules: lost reports from students go live immediately (admins can remove spam from `#admin/board`). Found items from students wait in the admin's Posts queue, because an admin must confirm the item is physically at the security office and check the verification question and photo first. `POST /reports` should return `{ id, status }` where `status` is `"approved"`/`"live"` when published immediately or `"pending"` when queued. `removeItem(id)` calls `DELETE /admin/items/:id`.

Sessions: any `401` response from a non-`/auth/` endpoint is treated as an expired session — the app clears the signed-in user, shows a message, and sends the person to `#login` (returning them to the page they were on after they log in again). A `401` from `/auth/login` is shown as a normal error (wrong email or password).

Fonts: DM Sans and Libre Franklin load from Google Fonts in `index.html`. To avoid the third-party request (e.g. for privacy rules), download the font files, serve them from this project, and replace that `<link>` with local `@font-face` rules.
- `#login` / `#signup`: split-screen account page. Log in has a Student / Administrator picker; students land on `#activity`, administrators on `#admin` (the API role value for administrators is `admin`). **Sign up creates student accounts only** — admin accounts must be created on the backend (seeded or invited), and `POST /auth/signup` must reject any request to create an admin.
- `#activity`: student panel listing the user's reports and claims with their current status (requires login).
- `#report/found` and `#report/lost`: report form with photo upload, campus location, and (for found items) a private verification question (requires login).

In demo mode any email and an 8+ character password signs you in; the session is kept in `sessionStorage` for display only. To open the `#admin` screens, log in with **Administrator** selected — signed-out visitors are sent to log in and students are redirected away. This is a convenience only; the backend must enforce admin access itself.

Every screen has a settings (gear) menu with a dark mode switch and, when signed in, Log out. The theme choice is saved in `localStorage` (`campusfind.theme`); with no saved choice the app follows the device's light/dark preference.

The router keeps other hash routes available for teammate screens. Teammate code can register a renderer with `window.CampusFind.registerScreen("lost-map", renderLostMap)` and navigate with `window.CampusFind.navigate("#lost-map")`. Built-in routes (`browse`, `claim`, `admin`, `login`, `signup`, `activity`, `report`) take precedence over registered screens.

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
| `login(data)` | `POST /auth/login` |
| `signup(data)` | `POST /auth/signup` |
| `logout()` | `POST /auth/logout` |
| `getActivity()` | `GET /me/activity` |
| `submitReport(report)` | `POST /reports` (multipart form data) |

`login` sends `{ role, email, password }` and `signup` sends `{ role: "student", name, studentId, email, password }`; both return the user `{ role: "student" | "admin", name, email, studentId? }` and should set a session cookie. `GET /me/activity` returns `{ reports: [{ id, kind, title, location, status: "pending" | "live" | "claimed" | "rejected", date, statusDate? }], claims: [{ id, itemId, title, status: "review" | "pickup" | "returned" | "rejected", date, statusDate? }] }`. `POST /reports` receives `kind`, `title`, `category`, `date`, `building`, `locationDetail`, `description`, `question`, `answer` (found items only), and an optional `photo` file (JPG/PNG, max 5 MB, also enforced client-side).

These are frontend integration defaults, not a required backend implementation. The backend team can agree on routes and update the adapter in `js/script.js`. Public item responses may include a verification question, but must never include its expected answer or a claimant's phone number. Only authorized admin responses should include claim answers and student details; client-side visibility is not an access-control boundary.

`GET /items` returns an array with `id`, `title`, `status`, `category`, `location`, `date`, and `description`; `locationDetail`, `icon`, `verificationQuestion`, and `photo` (an image URL; shown on cards and the item page in place of the icon) are optional. `POST /claims` accepts `{ "itemId": "...", "answer": "...", "phone": "..." }` and returns `{ "id": "...", "status": "review", "submittedAt": "YYYY-MM-DD" }`. The admin dashboard returns `{ "summary": { "claimsToReview": 0, "postsAwaitingApproval": 0, "awaitingPickup": 0, "returnedCount": 0 }, "claims": [], "posts": [] }`; claim rows include `itemId`, `status`, `question`, `expectedAnswer`, `claimantAnswer`, and the associated item/student display fields. Claim row statuses are `review`, `pickup`, `rejected`, or `returned`; post statuses are `pending`, `approved`, or `deleted`. Post rows should include what an admin needs to check before approving: `title`, `location`, `locationDetail`, `date`, `description`, `photo`, `question` (or `verificationQuestion`), `expectedAnswer`, and `submittedBy`. The claims queue count includes claims awaiting review and approved claims awaiting pickup.

Both demo JSON files are publicly served static fixtures, not protected storage. They contain illustrative data only; never put real claim answers, phone numbers, or student records in them. The backend must enforce admin access for claim details. Successful demo actions update the current page state only.
