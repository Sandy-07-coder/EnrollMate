import React, { useEffect, useMemo, useState } from "react";
import {
  Share2,
  Sun,
  Moon,
  Star,
  Palette,
  Code2,
  Sparkles,
  Database,
  ArrowUpRight,
} from "lucide-react";
import { FaGithub, FaYoutube } from "react-icons/fa";
import toast, { Toaster } from "react-hot-toast";
import { useThemeStore } from "../store/themeStore";

const GITHUB_USERNAME = "Sandy-07-Coder";
const GITHUB_REPO = "Sandy-07-Coder/EnrollMate";
const LINKEDIN_URL = "https://www.linkedin.com/in/santhosh2673/";
const LAUNCH_DATE = (import.meta.env.VITE_LAUNCH_DATE || "").trim();
const YOUTUBE_URL = (import.meta.env.VITE_YOUTUBE_URL || "").trim();

const PREVIEWS = [
  {
    key: "timetable",
    label: "Timetable",
    src: "/timetable-preview.png",
    alt: "EnrollMate weekly timetable preview showing color-coded conflict-free courses",
    caption: "Conflict-free schedules in seconds.",
  },
  {
    key: "credits",
    label: "Credits",
    src: "/credits-preview.png",
    alt: "EnrollMate credits dashboard showing completed credits, donut chart, and category progress bars",
    caption: "Category-wise credit progress.",
  },
  {
    key: "lists",
    label: "Saved Lists",
    src: "/saved-lists-preview.png",
    alt: "EnrollMate Saved Lists modal with reusable semester plans and Share actions",
    caption: "Save & share course plans.",
  },
];

const CONTRIBUTE_AREAS = [
  { icon: Palette, label: "Design" },
  { icon: Code2, label: "Code" },
  { icon: Sparkles, label: "Features" },
  { icon: Database, label: "Course Data" },
];

function formatCount(n) {
  if (typeof n !== "number") return null;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

function pad(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

const ComingSoonPage = () => {
  const { isDarkMode, toggleTheme } = useThemeStore();
  const [activeKey, setActiveKey] = useState("timetable");
  const [followers, setFollowers] = useState(null);
  const [stars, setStars] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  const activePreview = useMemo(
    () => PREVIEWS.find((p) => p.key === activeKey) || PREVIEWS[0],
    [activeKey]
  );

  const targetMs = useMemo(() => {
    if (!LAUNCH_DATE) return null;
    const ms = new Date(LAUNCH_DATE).getTime();
    return Number.isNaN(ms) ? null : ms;
  }, []);

  const remaining = targetMs ? Math.max(0, targetMs - now) : null;
  const isCountdownLive = Boolean(targetMs && remaining > 0);

  useEffect(() => {
    if (!isCountdownLive) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isCountdownLive]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [uRes, rRes] = await Promise.all([
          fetch(`https://api.github.com/users/${GITHUB_USERNAME}`),
          fetch(`https://api.github.com/repos/${GITHUB_REPO}`),
        ]);
        if (!cancelled && uRes.ok) {
          const u = await uRes.json();
          setFollowers(formatCount(u.followers));
        }
        if (!cancelled && rRes.ok) {
          const r = await rRes.json();
          setStars(formatCount(r.stargazers_count));
        }
      } catch {
        // Silently omit counts if offline or rate-limited
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleShare = async () => {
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
        if (err?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard!");
    } catch {
      toast.error("Copy the URL from your browser bar.");
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col bg-[var(--bg-off)] text-[var(--text-charcoal)] transition-colors duration-200"
      style={{
        backgroundImage:
          "radial-gradient(var(--border-subtle) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      <Toaster
        position="bottom-center"
        toastOptions={{
          duration: 2400,
          style: {
            background: "var(--text-midnight)",
            color: "var(--bg-white)",
            borderRadius: "10px",
            fontSize: "13px",
            fontWeight: "500",
          },
        }}
      />

      {/* Topbar */}
      <header className="sticky top-0 z-40 bg-[var(--bg-white)]/90 backdrop-blur-md border-b border-[var(--border-hairline)]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5">
            <img
              src="/logo-transparent.png"
              alt="EnrollMate"
              className="h-10 w-10 object-contain"
            />
            <span className="font-display text-[17px] font-bold text-[var(--text-midnight)] tracking-tight">
              EnrollMate
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="h-9 px-3 rounded-lg bg-[var(--bg-white)] text-[var(--text-mid)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
              style={{ boxShadow: "var(--shadow-ring)" }}
            >
              <Share2 size={14} />
              <span className="hidden sm:inline">Share</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="h-9 w-9 rounded-lg bg-[var(--bg-white)] text-[var(--text-mid)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center transition-colors"
              style={{ boxShadow: "var(--shadow-ring)" }}
            >
              {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-5 sm:px-6 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] gap-10 lg:gap-12 items-center">
        {/* Left — Copy & CTAs */}
        <section>
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--bg-white)] text-[12px] font-semibold text-[var(--text-charcoal)] mb-5"
            style={{ boxShadow: "var(--shadow-ring)" }}
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-brand)] opacity-60" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-brand)]" />
            </span>
            <span>
              {targetMs && remaining === 0
                ? "We're Live · Open Source"
                : "Open Source · Built for SEC"}
            </span>
          </div>

          <h1 className="font-display text-[clamp(44px,5.8vw,66px)] font-bold text-[var(--text-midnight)] leading-[1.02] tracking-[-0.035em] mb-3">
            {targetMs && remaining === 0 ? "We're Live" : "Coming Soon"}
          </h1>

          <p className="font-display text-[20px] sm:text-[22px] font-semibold text-[var(--color-brand)] leading-snug tracking-[-0.015em] mb-3">
            Enrollment day, finally stress-free.
          </p>

          <p className="text-[16px] text-[var(--text-mid)] leading-relaxed max-w-[440px] mb-6">
            Track credits, save course lists, and build conflict-free timetables.
          </p>

          {isCountdownLive && (
            <div
              className="inline-flex items-center gap-2 mb-6 px-3.5 py-2.5 rounded-xl bg-[var(--bg-white)]"
              style={{ boxShadow: "var(--shadow-card)" }}
              aria-live="polite"
            >
              <TimeUnit value={pad(remaining / 86400000)} label="Days" />
              <span className="text-[18px] font-bold text-[var(--text-subtle)] pb-3">:</span>
              <TimeUnit value={pad((remaining % 86400000) / 3600000)} label="Hours" />
              <span className="text-[18px] font-bold text-[var(--text-subtle)] pb-3">:</span>
              <TimeUnit value={pad((remaining % 3600000) / 60000)} label="Mins" />
              <span className="text-[18px] font-bold text-[var(--text-subtle)] pb-3">:</span>
              <TimeUnit value={pad((remaining % 60000) / 1000)} label="Secs" />
            </div>
          )}

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 mb-7">
            <a
              href={`https://github.com/${GITHUB_USERNAME}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-brand h-11 px-4 rounded-lg text-[14px] font-semibold inline-flex items-center justify-center gap-2"
            >
              <FaGithub className="w-4 h-4" />
              <span>Follow on GitHub</span>
              {followers && (
                <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-white/20 text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
                  {followers}
                </span>
              )}
            </a>

            <a
              href={`https://github.com/${GITHUB_REPO}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-4 rounded-lg bg-[var(--color-success)] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-all hover:brightness-95"
              style={{
                boxShadow:
                  "rgba(255, 255, 255, 0.15) 0px 2px 0px inset, 0 6px 16px rgba(22, 163, 74, 0.25)",
              }}
            >
              <Star size={15} className="fill-white/20" />
              <span>Star Repo</span>
              {stars && (
                <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-white/20 text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
                  {stars}
                </span>
              )}
            </a>

            {YOUTUBE_URL && (
              <a
                href={YOUTUBE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 px-4 rounded-lg bg-[var(--bg-white)] text-[var(--text-charcoal)] text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-shadow hover:shadow-[var(--shadow-elevated)]"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <FaYoutube className="w-[18px] h-[18px] text-[#FF0000]" />
                <span>Watch Demo</span>
              </a>
            )}
          </div>

          <a
            href={`https://github.com/${GITHUB_REPO}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl bg-[var(--bg-white)] p-4 max-w-[460px] transition-shadow hover:shadow-[var(--shadow-elevated)] group"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[12px] font-semibold text-[var(--text-midnight)]">
                Open Source · Contribute
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-brand)]">
                Join on GitHub
                <ArrowUpRight
                  size={13}
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {CONTRIBUTE_AREAS.map(({ icon, label }) => (
                <FeatureChip
                  key={label}
                  icon={React.createElement(icon, { size: 13 })}
                  label={label}
                />
              ))}
            </div>
          </a>
        </section>

        {/* Right — Interactive Preview */}
        <section className="flex flex-col gap-3.5">
          <div
            className="inline-flex self-stretch sm:self-start p-1 gap-1 rounded-[10px] bg-[var(--bg-subtle)]"
            style={{ boxShadow: "var(--shadow-ring)" }}
            role="tablist"
            aria-label="Preview screens"
          >
            {PREVIEWS.map((item) => {
              const active = item.key === activeKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveKey(item.key)}
                  className={`flex-1 sm:flex-initial h-[30px] px-3 rounded-[7px] text-[12px] font-semibold transition-all ${
                    active
                      ? "bg-[var(--bg-white)] text-[var(--text-midnight)]"
                      : "text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
                  }`}
                  style={
                    active
                      ? { boxShadow: "var(--shadow-contact), var(--shadow-ring)" }
                      : undefined
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div
            className="rounded-2xl bg-[var(--bg-white)] p-2.5 transition-transform duration-200 hover:-translate-y-0.5"
            style={{ boxShadow: "var(--shadow-modal)" }}
          >
            <div className="rounded-xl overflow-hidden bg-[#fafafa] aspect-[16/10] flex items-center justify-center">
              <img
                src={activePreview.src}
                alt={activePreview.alt}
                className="w-full h-full object-contain block"
              />
            </div>
            <p className="text-[12px] text-[var(--text-mid)] text-center mt-2.5 mb-0.5 px-2">
              {activePreview.caption}
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-white)]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-6 min-h-[58px] py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[var(--text-mid)]">
          <p className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
            <span>
              Built by{" "}
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--text-midnight)] hover:text-[var(--color-brand)] hover:underline"
              >
                Santhosh Sandy
              </a>
            </span>
            <span className="opacity-40">·</span>
            <span>
              <a
                href="https://www.linkedin.com/in/bala-saravanan-k/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--text-midnight)] hover:text-[var(--color-brand)] hover:underline"
              >
                Bala Saravanan K
              </a>
            </span>
            <span className="opacity-40">·</span>
            <span>
              Concept{" "}
              <a
                href="http://www.linkedin.com/in/prakathis-wararn-5672b9372"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--text-midnight)] hover:text-[var(--color-brand)] hover:underline"
              >
                Prahathieswaran
              </a>
            </span>
            <span className="opacity-40">·</span>
            <a
              href={`https://github.com/${GITHUB_REPO}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--text-midnight)] hover:text-[var(--color-brand)] hover:underline"
            >
              Open Source
            </a>
          </p>
          <p>© {new Date().getFullYear()} EnrollMate</p>
        </div>
      </footer>
    </div>
  );
};

const TimeUnit = ({ value, label }) => (
  <div className="min-w-[48px] text-center">
    <span className="block text-[20px] font-bold leading-[1.1] text-[var(--text-midnight)] tabular-nums">
      {value}
    </span>
    <span className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-subtle)] mt-0.5">
      {label}
    </span>
  </div>
);

const FeatureChip = ({ icon, label }) => (
  <span className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[var(--bg-subtle)] text-[11px] font-semibold text-[var(--text-charcoal)] whitespace-nowrap">
    <span className="text-[var(--color-brand)]">{icon}</span>
    {label}
  </span>
);

export default ComingSoonPage;
