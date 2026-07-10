# Iqra Academy

A website for learning Qur'an, Arabic, and Islamic studies online — with account creation, appointment booking, and a personal dashboard.

## Run it

No build step or server needed — just open `index.html` in a browser.

For nicer local serving (optional):

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Pages

| Page | Purpose |
|---|---|
| `index.html` | Landing page: courses, teachers, pricing, testimonials, FAQ |
| `booking.html` | Book a lesson: course → teacher → date → time slot, with live summary |
| `account.html` | Sign in / create account |
| `dashboard.html` | Upcoming & past lessons, cancel bookings, sign out |

## How it works

- Pure HTML/CSS/vanilla JS — no frameworks, no dependencies (fonts load from Google Fonts).
- Accounts and bookings persist in the browser's `localStorage`.
- Booking flow: pick a course (or arrive preselected via `booking.html?course=hifz`), choose a teacher (filtered by course), pick a date and an open time slot. Slots already booked for that teacher/date, and past times today, are disabled.
- If you book while signed out, your choices are saved and restored after you sign in or create an account.

## Note

Authentication here is a **client-side demo** — passwords are only lightly obfuscated and everything lives in the visitor's own browser. To take this to production, replace `js/app.js`'s `Store`/`Auth` with a real backend (server-side password hashing, sessions, and a database).
