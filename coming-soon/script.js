// ─── Easy Launch Configuration ─────────────────────────────────────────
const CONFIG = {
  // Set an ISO date/time to enable the live countdown (e.g. "2027-01-10T09:00:00+05:30").
  // Leave as null to hide the timer and show only "Launching Soon".
  LAUNCH_DATE: null,

  GITHUB_USERNAME: "Sandy-07-Coder",
  GITHUB_REPO: "Sandy-07-Coder/EnrollMate",
  LINKEDIN_URL: "https://www.linkedin.com/in/santhosh2673/",

  // Paste your YouTube tutorial URL to automatically show the "Watch Demo" button.
  YOUTUBE_URL: "",
};

const PREVIEWS = {
  timetable: {
    src: "assets/timetable-preview.png",
    alt: "EnrollMate weekly timetable preview showing color-coded conflict-free courses",
    caption:
      "Auto-generate conflict-free schedules with free-day and faculty preferences.",
  },
  credits: {
    src: "assets/credits-preview.png",
    alt: "EnrollMate credits dashboard showing completed credits, donut chart, and category progress bars",
    caption:
      "Track completed and remaining degree credits across every category.",
  },
  lists: {
    src: "assets/saved-lists-preview.png",
    alt: "EnrollMate Saved Lists modal with reusable semester plans and Share actions",
    caption:
      "Save course lists ahead of enrollment and share plans with friends in one click.",
  },
};

// ─── Wire Configured Links ─────────────────────────────────────────────
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

const followLink = document.getElementById("githubFollowLink");
const starLink = document.getElementById("githubStarLink");
const linkedinLink = document.getElementById("linkedinLink");
const youtubeLink = document.getElementById("youtubeLink");

if (followLink) followLink.href = `https://github.com/${CONFIG.GITHUB_USERNAME}`;
if (starLink) starLink.href = `https://github.com/${CONFIG.GITHUB_REPO}`;
if (linkedinLink) linkedinLink.href = CONFIG.LINKEDIN_URL;
if (youtubeLink && CONFIG.YOUTUBE_URL) {
  youtubeLink.href = CONFIG.YOUTUBE_URL;
  youtubeLink.hidden = false;
}

// ─── Toast Helper ──────────────────────────────────────────────────────
const toastEl = document.getElementById("toast");
let toastTimer = null;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
}

// ─── Theme Toggle ──────────────────────────────────────────────────────
const themeBtn = document.getElementById("themeToggle");
if (themeBtn) {
  themeBtn.addEventListener("click", () => {
    const isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("enrollmate-theme", isDark ? "dark" : "light");
    } catch (e) {}
  });
}

// ─── Share Button ──────────────────────────────────────────────────────
const shareBtn = document.getElementById("shareBtn");
if (shareBtn) {
  shareBtn.addEventListener("click", async () => {
    const shareData = {
      title: "EnrollMate — Coming Soon",
      text: "Check out EnrollMate — launching soon for SEC students!",
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Link copied to clipboard!");
    } catch (e) {
      showToast("Copy the URL from your browser bar.");
    }
  });
}

// ─── Preview Tabs ──────────────────────────────────────────────────────
const tabButtons = document.querySelectorAll(".tab-btn");
const previewImg = document.getElementById("previewImage");
const previewCaption = document.getElementById("previewCaption");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.preview;
    const item = PREVIEWS[key];
    if (!item || btn.classList.contains("active")) return;

    tabButtons.forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-selected", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");

    if (previewImg) {
      previewImg.classList.add("fading");
      const swap = () => {
        previewImg.src = item.src;
        previewImg.alt = item.alt;
        previewImg.classList.remove("fading");
      };
      setTimeout(swap, 120);
    }
    if (previewCaption) previewCaption.textContent = item.caption;
  });
});

// Preload secondary preview images for snappy tab switching
Object.values(PREVIEWS).forEach((item) => {
  const img = new Image();
  img.src = item.src;
});

// ─── Optional Countdown ────────────────────────────────────────────────
const countdownWrap = document.getElementById("countdownWrap");
const statusText = document.getElementById("statusText");
const cdDays = document.getElementById("cdDays");
const cdHours = document.getElementById("cdHours");
const cdMins = document.getElementById("cdMins");
const cdSecs = document.getElementById("cdSecs");

function pad(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

if (CONFIG.LAUNCH_DATE && countdownWrap) {
  const targetMs = new Date(CONFIG.LAUNCH_DATE).getTime();

  if (!Number.isNaN(targetMs)) {
    const tick = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        countdownWrap.hidden = true;
        if (statusText) statusText.textContent = "We're Live · Built for SEC Students";
        return false;
      }
      const days = diff / 86400000;
      const hours = (diff % 86400000) / 3600000;
      const mins = (diff % 3600000) / 60000;
      const secs = (diff % 60000) / 1000;

      if (cdDays) cdDays.textContent = pad(days);
      if (cdHours) cdHours.textContent = pad(hours);
      if (cdMins) cdMins.textContent = pad(mins);
      if (cdSecs) cdSecs.textContent = pad(secs);
      countdownWrap.hidden = false;
      return true;
    };

    if (tick()) {
      const interval = setInterval(() => {
        if (!tick()) clearInterval(interval);
      }, 1000);
    }
  }
}

// ─── Live GitHub Counts (graceful fallback if offline / rate-limited) ──
function formatCount(n) {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

async function loadGitHubStats() {
  const followerEl = document.getElementById("followerCount");
  const starEl = document.getElementById("starCount");

  try {
    const [userRes, repoRes] = await Promise.all([
      fetch(`https://api.github.com/users/${CONFIG.GITHUB_USERNAME}`),
      fetch(`https://api.github.com/repos/${CONFIG.GITHUB_REPO}`),
    ]);

    if (userRes.ok && followerEl) {
      const userData = await userRes.json();
      if (typeof userData.followers === "number") {
        followerEl.textContent = formatCount(userData.followers);
        followerEl.hidden = false;
      }
    }

    if (repoRes.ok && starEl) {
      const repoData = await repoRes.json();
      if (typeof repoData.stargazers_count === "number") {
        starEl.textContent = formatCount(repoData.stargazers_count);
        starEl.hidden = false;
      }
    }
  } catch (e) {
    // Keep buttons clean without counts when offline or rate-limited
  }
}

loadGitHubStats();
