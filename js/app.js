/* ==========================================================================
   Iqra Academy — client-side app logic
   Accounts and bookings are stored in localStorage (demo only — do not use
   this pattern for real authentication).
   ========================================================================== */

"use strict";

/* ---------- Data layer ---------- */
const Store = {
  read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  },
  write(key, value) { localStorage.setItem(key, JSON.stringify(value)); },

  getUsers() { return this.read("iqra_users", []); },
  saveUsers(users) { this.write("iqra_users", users); },

  getBookings() { return this.read("iqra_bookings", []); },
  saveBookings(bookings) { this.write("iqra_bookings", bookings); },

  getSession() { return this.read("iqra_session", null); },
  setSession(email) { this.write("iqra_session", email); },
  clearSession() { localStorage.removeItem("iqra_session"); },
};

const Auth = {
  // Demo-grade obfuscation only; a real site must hash server-side.
  scramble(pw) { return btoa(unescape(encodeURIComponent("iqra:" + pw))); },

  currentUser() {
    const email = Store.getSession();
    if (!email) return null;
    return Store.getUsers().find((u) => u.email === email) || null;
  },

  signup({ name, email, password }) {
    const users = Store.getUsers();
    if (users.some((u) => u.email === email)) {
      return { ok: false, error: "An account with this email already exists. Try signing in instead." };
    }
    users.push({ name, email, password: this.scramble(password), joined: new Date().toISOString() });
    Store.saveUsers(users);
    Store.setSession(email);
    return { ok: true };
  },

  login({ email, password }) {
    const user = Store.getUsers().find((u) => u.email === email);
    if (!user || user.password !== this.scramble(password)) {
      return { ok: false, error: "Incorrect email or password." };
    }
    Store.setSession(email);
    return { ok: true };
  },

  logout() { Store.clearSession(); },
};

/* ---------- Catalog ---------- */
const COURSES = [
  { id: "tajweed", glyph: "نور", name: "Qur'an Recitation & Tajweed", short: "Tajweed" },
  { id: "hifz", glyph: "حفظ", name: "Hifz — Qur'an Memorization", short: "Hifz" },
  { id: "arabic", glyph: "عربي", name: "Arabic Language", short: "Arabic" },
  { id: "islamic-studies", glyph: "علم", name: "Islamic Studies", short: "Islamic Studies" },
  { id: "kids", glyph: "أطفال", name: "Kids Program (Ages 5–12)", short: "Kids" },
  { id: "foundations", glyph: "بداية", name: "New Muslim Foundations", short: "Foundations" },
];

const TEACHERS = [
  { id: "suaib", name: "Sheikh Suaib ibno Ibrahim", courses: ["tajweed", "hifz"] },
  { id: "maryam", name: "Ustadha Maryam Siddiqui", courses: ["hifz", "tajweed", "kids"] },
  { id: "yusuf", name: "Dr. Yusuf Rahman", courses: ["arabic", "islamic-studies"] },
  { id: "amina", name: "Ustadha Amina Bello", courses: ["kids", "foundations", "tajweed"] },
  { id: "omar", name: "Shaykh Omar Farouk", courses: ["islamic-studies", "foundations"] },
  { id: "layla", name: "Ustadha Layla Haddad", courses: ["arabic", "kids"] },
];

const TIME_SLOTS = [
  "09:00", "10:00", "11:00", "12:00", "14:00", "15:00",
  "16:00", "17:00", "18:00", "19:00", "20:00", "21:00",
];

/* ---------- Helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function initialsOf(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function formatTime(t) {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = ((h + 11) % 12) + 1;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function formatDate(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString(undefined, {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
}

function toast(message, isError = false) {
  let wrap = $(".toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "toast-wrap";
    document.body.appendChild(wrap);
  }
  const el = document.createElement("div");
  el.className = "toast" + (isError ? " error" : "");
  el.textContent = message;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.transition = "opacity 0.4s ease";
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 400);
  }, 3400);
}

function setFieldError(input, message) {
  const field = input.closest(".field");
  if (!field) return;
  const err = field.querySelector(".field-error");
  if (message) {
    field.classList.add("invalid");
    if (err) err.textContent = message;
  } else {
    field.classList.remove("invalid");
  }
}

/* ---------- Shared chrome: header state, nav, reveal ---------- */
function renderAuthArea() {
  const area = $("#authArea");
  if (!area) return;
  const user = Auth.currentUser();
  if (user) {
    area.innerHTML = `
      <a href="dashboard.html" class="user-chip" title="Go to your dashboard">
        <span class="avatar">${escapeHtml(initialsOf(user.name))}</span>
        <span>${escapeHtml(user.name.split(" ")[0])}</span>
      </a>`;
  } else {
    area.innerHTML = `<a href="account.html" class="nav-signin">Sign in</a>`;
  }
}

function initChrome() {
  renderAuthArea();

  const header = $("#siteHeader");
  if (header) {
    const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const toggle = $("#navToggle");
    if (toggle) toggle.addEventListener("click", () => header.classList.toggle("nav-open"));
  }

  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }),
    { threshold: 0.12 }
  );
  $$(".reveal").forEach((el) => io.observe(el));

  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
}

/* ==========================================================================
   Page: account (login / signup)
   ========================================================================== */
function initAccountPage() {
  const params = new URLSearchParams(location.search);
  const next = params.get("next") || "dashboard.html";

  // Already signed in? Go straight through.
  if (Auth.currentUser()) { location.replace(next); return; }

  const tabs = $$(".auth-tab");
  const panes = { signin: $("#paneSignin"), signup: $("#paneSignup") };

  function showTab(name) {
    tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
    panes.signin.hidden = name !== "signin";
    panes.signup.hidden = name !== "signup";
    $("#authTitle").textContent = name === "signup" ? "Create your account" : "Welcome back";
  }
  tabs.forEach((t) => t.addEventListener("click", () => showTab(t.dataset.tab)));
  $$("[data-switch-tab]").forEach((b) =>
    b.addEventListener("click", () => showTab(b.dataset.switchTab))
  );
  showTab(params.get("mode") === "signup" ? "signup" : "signin");

  $("#formSignup").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#suName"), email = $("#suEmail"), pw = $("#suPassword"), pw2 = $("#suConfirm");
    let ok = true;

    setFieldError(name, name.value.trim().length >= 2 ? "" : (ok = false, "Please enter your full name."));
    setFieldError(email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? "" : (ok = false, "Please enter a valid email address."));
    setFieldError(pw, pw.value.length >= 6 ? "" : (ok = false, "Password must be at least 6 characters."));
    setFieldError(pw2, pw2.value === pw.value ? "" : (ok = false, "Passwords do not match."));
    if (!ok) return;

    const res = Auth.signup({ name: name.value.trim(), email: email.value.trim().toLowerCase(), password: pw.value });
    if (!res.ok) { setFieldError(email, res.error); return; }
    toast(`Welcome to Iqra Academy, ${name.value.trim().split(" ")[0]}!`);
    setTimeout(() => location.assign(next), 650);
  });

  $("#formSignin").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = $("#siEmail"), pw = $("#siPassword");
    const res = Auth.login({ email: email.value.trim().toLowerCase(), password: pw.value });
    if (!res.ok) { setFieldError(pw, res.error); return; }
    setFieldError(pw, "");
    toast("Signed in — welcome back!");
    setTimeout(() => location.assign(next), 650);
  });
}

/* ==========================================================================
   Page: booking
   ========================================================================== */
function initBookingPage() {
  const params = new URLSearchParams(location.search);
  const state = { course: null, teacher: "", date: "", time: "" };

  const courseGrid = $("#courseChoices");
  const teacherSelect = $("#teacherSelect");
  const dateInput = $("#dateInput");
  const slotGrid = $("#slotGrid");
  const notesInput = $("#notesInput");
  const summaryBox = $("#summaryBox");
  const signinNotice = $("#signinNotice");

  const user = Auth.currentUser();
  if (user) signinNotice.hidden = true;

  /* Course choices */
  courseGrid.innerHTML = COURSES.map((c) => `
    <label class="choice">
      <input type="radio" name="course" value="${c.id}">
      <span class="glyph arabic">${c.glyph}</span>
      <b>${c.name}</b>
    </label>`).join("");

  courseGrid.addEventListener("change", (e) => {
    if (e.target.name !== "course") return;
    state.course = e.target.value;
    $$(".choice", courseGrid).forEach((l) =>
      l.classList.toggle("selected", l.querySelector("input").checked)
    );
    fillTeachers();
    renderSlots();
    renderSummary();
  });

  function fillTeachers() {
    const list = TEACHERS.filter((t) => !state.course || t.courses.includes(state.course));
    teacherSelect.innerHTML =
      `<option value="">No preference — match me with a teacher</option>` +
      list.map((t) => `<option value="${t.id}">${t.name}</option>`).join("");
    if (!list.some((t) => t.id === state.teacher)) state.teacher = "";
    teacherSelect.value = state.teacher;
  }

  teacherSelect.addEventListener("change", () => {
    state.teacher = teacherSelect.value;
    renderSlots();
    renderSummary();
  });

  /* Date */
  const today = new Date();
  const iso = (d) => d.toISOString().slice(0, 10);
  dateInput.min = iso(today);
  const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + 60);
  dateInput.max = iso(maxDate);

  dateInput.addEventListener("change", () => {
    state.date = dateInput.value;
    state.time = "";
    renderSlots();
    renderSummary();
  });

  /* Time slots */
  function takenSlots() {
    if (!state.date) return new Set();
    return new Set(
      Store.getBookings()
        .filter((b) => b.status === "confirmed" && b.date === state.date &&
          (state.teacher ? b.teacher === state.teacher : false))
        .map((b) => b.time)
    );
  }

  function renderSlots() {
    if (!state.date) {
      slotGrid.innerHTML = `<p class="slot-empty">Pick a date first to see available times.</p>`;
      return;
    }
    const taken = takenSlots();
    const isToday = state.date === iso(new Date());
    const nowMinutes = today.getHours() * 60 + today.getMinutes();

    slotGrid.innerHTML = TIME_SLOTS.map((t) => {
      const [h, m] = t.split(":").map(Number);
      const past = isToday && h * 60 + m <= nowMinutes;
      const unavailable = taken.has(t) || past;
      const selected = state.time === t ? " selected" : "";
      return `<button type="button" class="slot${selected}" data-time="${t}" ${unavailable ? "disabled" : ""}>${formatTime(t)}</button>`;
    }).join("");
  }

  slotGrid.addEventListener("click", (e) => {
    const btn = e.target.closest(".slot");
    if (!btn || btn.disabled) return;
    state.time = btn.dataset.time;
    $$(".slot", slotGrid).forEach((s) => s.classList.toggle("selected", s === btn));
    renderSummary();
  });

  /* Live summary */
  function renderSummary() {
    const course = COURSES.find((c) => c.id === state.course);
    const teacher = TEACHERS.find((t) => t.id === state.teacher);
    summaryBox.innerHTML = `
      <div class="summary-line"><span>Course</span><b>${course ? escapeHtml(course.name) : "—"}</b></div>
      <div class="summary-line"><span>Teacher</span><b>${teacher ? escapeHtml(teacher.name) : (state.course ? "Matched for you" : "—")}</b></div>
      <div class="summary-line"><span>Date</span><b>${state.date ? formatDate(state.date) : "—"}</b></div>
      <div class="summary-line"><span>Time</span><b>${state.time ? formatTime(state.time) + " (60 min)" : "—"}</b></div>
      <div class="summary-line"><span>Price</span><b>Free trial</b></div>`;
  }

  /* Restore a booking interrupted by sign-in */
  const pendingRaw = sessionStorage.getItem("iqra_pending_booking");
  if (pendingRaw && user) {
    try {
      const p = JSON.parse(pendingRaw);
      state.course = p.course; state.teacher = p.teacher; state.date = p.date; state.time = p.time;
      notesInput.value = p.notes || "";
      const radio = courseGrid.querySelector(`input[value="${p.course}"]`);
      if (radio) { radio.checked = true; radio.closest(".choice").classList.add("selected"); }
      fillTeachers();
      dateInput.value = state.date;
      renderSlots();
      toast("Welcome back — your booking details were saved.");
    } catch { /* ignore corrupt data */ }
    sessionStorage.removeItem("iqra_pending_booking");
  } else {
    /* Preselect course from ?course= query (e.g. from a course card) */
    const pre = params.get("course");
    if (pre && COURSES.some((c) => c.id === pre)) {
      const radio = courseGrid.querySelector(`input[value="${pre}"]`);
      radio.checked = true;
      radio.closest(".choice").classList.add("selected");
      state.course = pre;
    }
    fillTeachers();
    renderSlots();
  }
  renderSummary();

  /* Submit */
  $("#bookingForm").addEventListener("submit", (e) => {
    e.preventDefault();

    if (!state.course) { toast("Please choose a course.", true); return; }
    if (!state.date) { toast("Please pick a date.", true); return; }
    if (!state.time) { toast("Please choose a time slot.", true); return; }

    const currentUser = Auth.currentUser();
    if (!currentUser) {
      sessionStorage.setItem("iqra_pending_booking", JSON.stringify({ ...state, notes: notesInput.value }));
      location.assign("account.html?mode=signup&next=" + encodeURIComponent("booking.html"));
      return;
    }

    const booking = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      ref: "IQRA-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
      userEmail: currentUser.email,
      course: state.course,
      teacher: state.teacher, // "" = matched later
      date: state.date,
      time: state.time,
      notes: notesInput.value.trim(),
      status: "confirmed",
      createdAt: new Date().toISOString(),
    };
    const bookings = Store.getBookings();
    bookings.push(booking);
    Store.saveBookings(bookings);

    /* Show confirmation */
    const course = COURSES.find((c) => c.id === booking.course);
    const teacher = TEACHERS.find((t) => t.id === booking.teacher);
    $("#confirmRef").textContent = "Booking reference: " + booking.ref;
    $("#confirmDetails").innerHTML = `
      <div class="summary-line"><span>Course</span><b>${escapeHtml(course.name)}</b></div>
      <div class="summary-line"><span>Teacher</span><b>${teacher ? escapeHtml(teacher.name) : "We'll match you and email you"}</b></div>
      <div class="summary-line"><span>Date</span><b>${formatDate(booking.date)}</b></div>
      <div class="summary-line"><span>Time</span><b>${formatTime(booking.time)} (60 min)</b></div>`;
    $("#bookingPanel").hidden = true;
    $("#confirmPanel").hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

/* ==========================================================================
   Page: dashboard
   ========================================================================== */
function initDashboardPage() {
  const user = Auth.currentUser();
  if (!user) {
    location.replace("account.html?next=" + encodeURIComponent("dashboard.html"));
    return;
  }

  $("#dashName").textContent = user.name.split(" ")[0];
  $("#logoutBtn").addEventListener("click", () => {
    Auth.logout();
    toast("Signed out. Fi amanillah!");
    setTimeout(() => location.assign("index.html"), 600);
  });

  const monthShort = (iso) =>
    new Date(iso + "T00:00:00").toLocaleDateString(undefined, { month: "short" });
  const dayNum = (iso) => new Date(iso + "T00:00:00").getDate();

  function myBookings() {
    return Store.getBookings()
      .filter((b) => b.userEmail === user.email && b.status === "confirmed")
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }

  function apptCard(b, isPast) {
    const course = COURSES.find((c) => c.id === b.course);
    const teacher = TEACHERS.find((t) => t.id === b.teacher);
    return `
      <div class="appt-card${isPast ? " past" : ""}">
        <div class="appt-date"><b>${dayNum(b.date)}</b><span>${monthShort(b.date)}</span></div>
        <div class="appt-info">
          <h3>${escapeHtml(course ? course.name : "Lesson")}</h3>
          <p>${teacher ? escapeHtml(teacher.name) : "Teacher to be matched"} · ${formatTime(b.time)} · 60 min</p>
          <span class="ref">${escapeHtml(b.ref)}</span>
        </div>
        <div class="appt-actions">
          ${isPast ? "" : `<button class="btn-danger-ghost" data-cancel="${b.id}">Cancel</button>`}
        </div>
      </div>`;
  }

  function render() {
    const all = myBookings();
    const todayIso = new Date().toISOString().slice(0, 10);
    const upcoming = all.filter((b) => b.date >= todayIso);
    const past = all.filter((b) => b.date < todayIso);

    $("#statUpcoming").textContent = upcoming.length;
    $("#statCompleted").textContent = past.length;
    $("#statNext").textContent = upcoming.length
      ? new Date(upcoming[0].date + "T00:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })
      : "—";

    $("#upcomingList").innerHTML = upcoming.length
      ? upcoming.map((b) => apptCard(b, false)).join("")
      : `<div class="empty-state">
           <div class="arabic">اقرأ</div>
           <p>No upcoming lessons yet. Your journey starts with a single step.</p>
           <a class="btn btn-emerald" href="booking.html">Book your first lesson</a>
         </div>`;

    const pastSection = $("#pastSection");
    if (past.length) {
      pastSection.hidden = false;
      $("#pastList").innerHTML = past.map((b) => apptCard(b, true)).join("");
    } else {
      pastSection.hidden = true;
    }
  }

  $("#upcomingList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cancel]");
    if (!btn) return;
    if (!confirm("Cancel this lesson? This cannot be undone.")) return;
    const bookings = Store.getBookings();
    const b = bookings.find((x) => x.id === btn.dataset.cancel);
    if (b) b.status = "cancelled";
    Store.saveBookings(bookings);
    toast("Lesson cancelled.");
    render();
  });

  render();
}

/* ---------- Boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  initChrome();
  const page = document.body.dataset.page;
  if (page === "account") initAccountPage();
  if (page === "booking") initBookingPage();
  if (page === "dashboard") initDashboardPage();
});
