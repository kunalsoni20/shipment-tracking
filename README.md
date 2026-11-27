# ShipTrack: Shipment Tracking System

A full-stack shipment tracking app for a small logistics company. Warehouse admins create shipments and move them through the delivery steps, drivers update the shipments assigned to them, and customers follow their parcel on a public tracking page that updates live, without refreshing.

Built as a portfolio project with the MERN stack and Socket.IO.

## Features

- **Public tracking page (no login)**: enter a tracking ID to see the current status, a progress bar of the steps and the full history timeline. The customer phone number is never sent to this page.
- **Live updates**: when a status changes, the tracking page and the admin and driver screens update instantly through Socket.IO. A small "Live" indicator shows that the connection is open.
- **Login with roles**: JWT login with hashed passwords (bcryptjs). Two roles: `admin` and `driver`. Public sign-up always creates a driver.
- **Admin**: create shipments, assign or change the driver, search by tracking ID or customer name, filter by status, pagination, move a shipment to the next status, cancel a shipment, dashboard counts per status.
- **Driver**: sees only the shipments assigned to them and can move them from Dispatched to Out for Delivery to Delivered, with an optional note and location.
- **Status rules enforced on the server**: one step at a time, no skipping, no going back. Every change is added to the shipment history.
- **Validation and clear errors**: every error is JSON in the form `{ "error": "message" }` with the correct status code (400, 401, 403, 404, 409).
- **Responsive UI** in plain CSS: cards, status badges, tables that scroll sideways on phones, and loading, empty and error states.
- **Assistant**: ask "which shipments are delayed?", "which shipments have no driver?" or "where is SHP-GNR7F3UB?" in plain English. Works with no API key; can be upgraded to an AI model. A driver is only ever told about their own shipments.
- **Login attempt limit**: repeated failed logins are blocked for 15 minutes.
- **Automated API tests** with the built-in Node test runner.
- **Zero database setup**: if no MongoDB address is given, the server starts its own local MongoDB.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, React Router, plain CSS, socket.io-client |
| Backend | Node.js, Express 5 (ES modules), Socket.IO |
| Database | MongoDB with Mongoose |
| Auth | JSON Web Tokens (jsonwebtoken), bcryptjs |
| Tests | node:test (built into Node), mongodb-memory-server |

## Folder structure

```
shipment-tracking/
├── README.md
├── .gitignore
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── index.js            starts everything: database, seed, HTTP server, Socket.IO
│   │   ├── app.js              builds the Express app, routes and the central error handler
│   │   ├── db.js               connects to MongoDB (Atlas or the built-in local one)
│   │   ├── socket.js           Socket.IO rooms and the function that sends live updates
│   │   ├── statusFlow.js       the status rules (the most important file to understand)
│   │   ├── seed.js             demo users and shipments, added when the database is empty
│   │   ├── utils.js            small helpers (errors, validation, pagination)
│   │   ├── middleware/auth.js  JWT check and role check
│   │   ├── models/User.js
│   │   ├── models/Shipment.js
│   │   ├── routes/auth.js      register, login, me
│   │   ├── routes/shipments.js list, create, assign driver, change status, cancel, stats
│   │   ├── routes/track.js     public tracking
│   │   └── routes/users.js     list of drivers (admin)
│   └── test/api.test.js
└── client/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js          dev server on 5174, proxies /api and /socket.io to 5001
    ├── vercel.json             page-refresh fix for Vercel
    ├── public/_redirects       page-refresh fix for Netlify
    └── src/
        ├── main.jsx
        ├── App.jsx             all page routes and the login guard
        ├── api.js              one helper for all API calls
        ├── useSocket.js        opens the Socket.IO connection for a page
        ├── AuthContext.jsx     keeps the logged-in user
        ├── constants.js        status list and date formatting
        ├── styles.css          the only stylesheet
        ├── components/Header.jsx
        ├── components/Shared.jsx   StatusBadge, LiveIndicator, ProgressSteps, Timeline, Pagination
        └── pages/              TrackPage, LoginPage, RegisterPage, AdminDashboard,
                                NewShipmentPage, ShipmentDetailPage, DriverPage
```

## How to run locally

You need Node.js 22 or newer. You do not need to install MongoDB.

**Terminal 1: the API (port 5001)**

```bash
cd server
npm install
npm run dev
```

The very first start downloads a MongoDB program (about 80 MB) into `~/.cache/mongodb-binaries`, so it can take a few minutes. After that it starts in a few seconds. Data is stored in `server/data`, so it survives restarts. To start again with fresh demo data, stop the server and delete the `server/data` folder.

**Terminal 2: the website (port 5174)**

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5174

**Run the tests**

```bash
cd server
npm test
```

> Windows note: Windows cannot open file paths longer than 260 characters. Keep the project in a short folder such as `C:\projects\shipment-tracking`. If the local MongoDB still fails to start, set `MONGO_DATA_DIR` in `server/.env` to a short folder.

## Demo logins

All demo accounts use the password **`Demo@123`** (set in `server/src/seed.js`). The login page has quick-fill buttons for them.

| Role | Name | Email |
| --- | --- | --- |
| Admin | Asha Patel | admin@track.test |
| Driver | Ravi Solanki | driver1@track.test |
| Driver | Imran Shaikh | driver2@track.test |

Demo tracking IDs to try on the public page: `SHP-GNR7F3UB` (out for delivery), `SHP-AHD4K7Q2` (placed), `SHP-BRC2J6GH` (delivered), `SHP-NVS8L7QR` (cancelled).

**Try the live update:** open http://localhost:5174/track/SHP-AHD4K7Q2 in one window. In a second window log in as the admin, open that shipment with "Manage" and press "Mark as Packed". The first window changes at once.

## API endpoints

All routes start with `/api`. "Auth" means the request needs the header `Authorization: Bearer <token>`.

| Method | Path | Who | What it does |
| --- | --- | --- | --- |
| GET | `/health` | Public | Server check |
| POST | `/auth/register` | Public | Create a driver account. Body: `name`, `email`, `password` |
| POST | `/auth/login` | Public | Returns `{ token, user }` |
| GET | `/auth/me` | Auth | The logged-in user |
| GET | `/track/:trackingId` | Public | Public view of a shipment (no phone number) |
| GET | `/shipments` | Auth | List. Query: `search`, `status`, `page`, `limit`. Drivers get only their own |
| GET | `/shipments/stats` | Auth | Count of shipments per status |
| GET | `/shipments/:id` | Auth | One shipment with history |
| POST | `/shipments` | Admin | Create a shipment |
| PATCH | `/shipments/:id/driver` | Admin | Assign or change the driver. Body: `driverId` |
| PATCH | `/shipments/:id/status` | Auth | Move to the next step. Body: `status`, optional `note`, `location` |
| POST | `/shipments/:id/cancel` | Admin | Cancel (only Placed or Packed). Optional `note` |
| GET | `/users/drivers` | Admin | List of drivers for the dropdown |
| GET | `/ai/status` | Auth | Which assistant mode is active (`builtin` or `ai`) |
| POST | `/ai/ask` | Auth | Ask the assistant. Body: `question`. Admins are answered from all shipments, drivers only from their own |

Status codes: `400` invalid input or invalid status change, `401` not logged in, `403` logged in but not allowed, `404` not found, `409` duplicate (for example the email is already registered).

## Environment variables

**server/.env** (copy from `server/.env.example`)

| Name | Default | Meaning |
| --- | --- | --- |
| `PORT` | `5001` | Port of the API |
| `JWT_SECRET` | dev value | Secret used to sign login tokens. Required in production |
| `MONGODB_URI` | empty | MongoDB address (for example MongoDB Atlas). Empty means "start the built-in local MongoDB" |
| `CLIENT_URL` | empty | Address of the frontend. When set, only that site may call the API |
| `MONGO_DATA_DIR` | `server/data` | Optional folder for the local MongoDB files |
| `ANTHROPIC_API_KEY` | empty | Optional. Lets an AI model answer free-form questions. The assistant works without it |
| `LOGIN_ATTEMPT_LIMIT` | `20` | Failed login attempts allowed per address in 15 minutes |

**client/.env** (copy from `client/.env.example`)

| Name | Default | Meaning |
| --- | --- | --- |
| `VITE_API_URL` | empty | Address of the API when it is hosted separately. Empty in development because the Vite proxy is used |

## How it works (interview notes)

### 1. The status flow

The rules live in one small file, `server/src/statusFlow.js`:

```
Placed -> Packed -> Dispatched -> Out for Delivery -> Delivered
   \________/
   can be Cancelled by an admin (only before Dispatched)
```

- The steps are stored in an array. `nextStatus(current)` returns the item after the current one. That is the only status a shipment may move to, so skipping and going backwards are impossible.
- The client sends the status it wants. The server compares it with `nextStatus`. If they differ it answers `400`.
- Extra rules in `routes/shipments.js`: a driver may act only when the status is Dispatched or Out for Delivery (otherwise `403`), and a shipment needs a driver before it can be Dispatched.
- Every change pushes `{ status, note, location, by, at }` into the `history` array of the shipment. The timeline on screen is just this array.
- The update uses `findOneAndUpdate` with the old status in the filter. If two people click at the same moment, only the first update matches. The second gets `409` instead of creating a double entry.
- The rules are checked on the server, not only in the React code, because anyone can call an API directly with a tool like Postman.

### 2. Login and roles

- On login the server checks the password with `bcrypt.compare` and returns a JWT that contains the user id, name and role.
- The browser stores the token in `localStorage` and sends it with every request in the `Authorization` header (`client/src/api.js`).
- `requireAuth` verifies the token and puts the user on `req.user`. `requireRole('admin')` then allows or blocks the route.
- Drivers get a database filter `{ driver: their id }` on every shipment query. A driver asking for another driver's shipment gets `404`, so they cannot even tell that it exists.

### 3. Live updates with Socket.IO

A normal HTTP request is "browser asks, server answers". For live updates the server must be able to speak first. Socket.IO keeps one connection open between browser and server so either side can send a message at any time.

1. `index.js` creates one HTTP server and gives it to both Express and Socket.IO, so they share port 5001.
2. Socket.IO has **rooms**: named groups of connections. This app uses `track:<trackingId>` for visitors watching one shipment, `admins` for all admins and `driver:<id>` for one driver.
3. The tracking page connects and emits `track:join` with its tracking ID. The server adds that connection to the room. Logged-in users send their token while connecting, and the server puts them in the admin or driver room.
4. After every change, the route calls `emitShipmentChange(shipment)` in `socket.js`. It sends `tracking:update` with the public data (no phone number) to the tracking room, and a small `shipments:changed` message to the admins and the assigned driver.
5. In React, the tracking page replaces its state with the new data, and the admin and driver pages simply load their list again. React re-renders and the screen changes.
6. The "Live" dot is green while the socket is connected (`connect` and `disconnect` events in `useSocket.js`).

### 4. Other points worth knowing

- **Central error handler** (`app.js`): routes just `throw httpError(400, 'message')`. Express 5 passes errors from async routes to the handler automatically, which turns them into `{ error: "..." }`.
- **Public data**: `toPublic()` in `models/Shipment.js` builds the public object field by field, so a private field can never leak by accident.
- **Pagination**: `skip((page - 1) * limit).limit(limit)` plus `countDocuments` for the total number of pages.
- **Search**: a case-insensitive regular expression on tracking ID or customer name. The user's text is escaped first so special characters are treated as plain text.
- **Database choice**: `db.js` connects to `MONGODB_URI` when it is set. Otherwise it starts a local MongoDB with the `mongodb-memory-server` package. Tests use a temporary in-memory database, so they never touch real data.

### 5. The assistant (works without any key)

The browser sends the question to our backend, which reads a snapshot of the data from the database. Then one of two things happens:

- **No API key (the default):** the built-in assistant in `server/src/assistant/builtin.js` answers. It is ordinary code: it looks for keywords in the question and builds the answer from the snapshot. It costs nothing, sends nothing outside the server and needs no key. It only understands the kinds of question it was written for, and says so when it does not understand.
- **`ANTHROPIC_API_KEY` set on the server:** the snapshot and the question go to the Claude API, which understands free-form questions. If that call fails, the built-in assistant answers instead, so the feature always works.

Users never need a key. A key, if used, is set once by the owner in the server `.env` file and never reaches the browser. In both modes the assistant only reads data, and each answer is labelled "Built-in assistant" or "AI model". A driver's snapshot holds only the shipments assigned to that driver, so no answer can mention another driver's work.

### 6. Login attempt limit

After 20 failed login or register attempts from one address in 15 minutes, further attempts get a `429` response. This slows down password guessing. Successful logins are not counted. The limit can be changed with `LOGIN_ATTEMPT_LIMIT`.

## Deploy with one click (Render Blueprint)

`render.yaml` in this repository describes the whole deployment: the API (with the live Socket.IO updates) and the website. First create a free MongoDB Atlas database, allow access from anywhere (`0.0.0.0/0`) under Network Access and copy its connection string. Then on [render.com](https://render.com) choose **New, Blueprint**, pick this repository and click **Apply**. Render asks for `MONGODB_URI`: paste the connection string. It generates `JWT_SECRET` itself. The website will be at `https://kunalsoni-shiptrack.onrender.com`. The service names in `render.yaml` must be free on Render; if one is taken, change the name and the two addresses that use it.

## Deployment notes (manual steps)

The app is three parts: database, API, website.

1. **Database: MongoDB Atlas (free tier)**. Create a cluster, create a database user, allow network access from anywhere (`0.0.0.0/0`) and copy the connection string.
2. **API: Render (Web Service)**. Root directory `server`, build command `npm install`, start command `npm start`. Set the environment variables `MONGODB_URI` (from Atlas), `JWT_SECRET` (a long random string), `NODE_ENV=production` and `CLIENT_URL` (the website address from step 3). Render supports WebSockets, which Socket.IO needs. The demo data is seeded on the first start.
3. **Website: Vercel or Netlify**. Root directory `client`, build command `npm run build`, output folder `dist`. Set `VITE_API_URL` to the Render address (for example `https://your-api.onrender.com`, no slash at the end). `vercel.json` and `public/_redirects` are included so that refreshing a page like `/track/SHP-...` works.

Note: on the free Render plan the API sleeps when idle, so the first request can take up to a minute.

## Screenshots

_Add screenshots here before sharing the project._

| Page | Screenshot |
| --- | --- |
| Public tracking page | `docs/track.png` (to be added) |
| Admin dashboard | `docs/dashboard.png` (to be added) |
| Shipment detail (admin) | `docs/shipment-detail.png` (to be added) |
| Driver page | `docs/driver.png` (to be added) |
| Mobile view | `docs/mobile.png` (to be added) |

## Possible improvements

- Email or SMS alerts to the customer on each status change
- Map view with the driver's live location
- Proof of delivery (photo or signature upload)
- Admin screen to manage users
