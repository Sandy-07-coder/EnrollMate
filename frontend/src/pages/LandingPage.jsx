import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import PasteDataModal from "../Modals/PasteDataModal";
import { useAuthStore } from "../store/authStore";
import { motion } from "framer-motion";
import { FaGithub } from "react-icons/fa";
import {
  ArrowRight,
  ClipboardPaste,
  CalendarDays,
  PieChart,
  Bookmark,
  CheckCircle2,
  BookOpen,
  Download,
  Play,
  SlidersHorizontal,
  Share2,
} from "lucide-react";

const LandingPage = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);

  const goToHomePage = () => navigate("/home");

  const handlePasteClick = () => {
    if (!user) {
      navigate("/auth", { state: { from: "/home" } });
      return;
    }
    setIsPasteModalOpen(true);
  };

  const features = [
    {
      icon: PieChart,
      title: "Credit Tracking",
      desc: "Track completed and remaining credits by category with donut and progress charts.",
    },
    {
      icon: Bookmark,
      title: "Saved Course Lists",
      desc: "Bundle courses, free days, and time rules ahead of enrollment. Apply or share in one click.",
    },
    {
      icon: CalendarDays,
      title: "Conflict-Free Generator",
      desc: "Lock subjects, set preferred slots or faculty, and switch between valid timetables.",
    },
    {
      icon: CheckCircle2,
      title: "Semester Verification",
      desc: "Sign in with Google, link your register number, and confirm past semesters in minutes.",
    },
    {
      icon: BookOpen,
      title: "Course Browser",
      desc: "Search and filter offered courses by name, code, instructor, or time slot.",
    },
    {
      icon: Download,
      title: "PDF Export",
      desc: "Export your finalized timetable as a clean PDF. Save it, share it.",
    },
  ];

  const listHighlights = [
    {
      icon: Play,
      title: "One-click Apply",
      desc: "Load any saved list straight into the timetable generator once courses go live.",
    },
    {
      icon: SlidersHorizontal,
      title: "Edit anytime",
      desc: "Plan free-day and time rules early, then tweak conflicts after pasting CAMU data.",
    },
    {
      icon: Share2,
      title: "Copy & Share",
      desc: "Share your plan as JSON so friends can import the same setup in seconds.",
    },
  ];

  const sectionAnim = {
    hidden: { opacity: 0, y: 24 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
    },
  };

  const stagger = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.08 } },
  };

  const cardAnim = {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
    },
  };

  return (
    <div className="min-h-screen bg-[var(--bg-white)] transition-colors duration-200">
      {/* ─── NAV ─── */}
      <nav className="sticky top-0 z-50 bg-[var(--bg-white)]/95 backdrop-blur-sm transition-colors duration-200">
        <div className="max-w-[1200px] mx-auto px-6 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/logo-transparent.png"
              alt="EnrollMate"
              className="h-12 w-12 object-contain bg-transparent"
            />
            <span className="font-display text-[17px] font-bold text-[var(--text-midnight)] tracking-tight">
              EnrollMate
            </span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://github.com/Sandy-07-Coder/EnrollMate"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)] transition-colors px-3 py-2"
            >
              <FaGithub className="w-4 h-4" />
              GitHub
            </a>
            <button
              onClick={goToHomePage}
              className="btn-brand h-9 px-5 text-[13px] font-semibold rounded-lg"
            >
              Open App
            </button>
          </div>
        </div>
      </nav>

      {/* ─── HERO (Timetable Preview) ─── */}
      <section className="pt-14 sm:pt-20 pb-20 sm:pb-24">
        <div className="max-w-[1200px] mx-auto px-6 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-10 lg:gap-10 items-center">
            {/* Left — Copy & CTAs */}
            <motion.div initial="hidden" animate="visible" variants={sectionAnim}>
              <p className="text-[13px] font-medium text-[var(--text-mid)] tracking-wide mb-5">
                Open source · Built for students
              </p>

              <h1 className="font-display text-[clamp(38px,4.5vw,58px)] font-bold text-[var(--text-charcoal)] leading-[1.06] tracking-[-0.03em] mb-6">
                Plan your
                <br />
                perfect semester.
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-mid)] leading-relaxed max-w-md mb-9">
                Build conflict-free timetables, save reusable course lists, and
                track every degree credit — all in one clean interface.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={goToHomePage}
                  className="btn-brand group inline-flex items-center gap-2.5 h-12 px-7 text-[15px] font-semibold rounded-lg"
                >
                  Get Started
                  <ArrowRight
                    size={15}
                    className="group-hover:translate-x-0.5 transition-transform"
                  />
                </button>

                <button
                  onClick={handlePasteClick}
                  className="inline-flex items-center gap-2 h-12 px-6 bg-[var(--bg-white)] text-[var(--text-charcoal)] text-[15px] font-medium rounded-lg transition-shadow hover:shadow-[var(--shadow-elevated)]"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <ClipboardPaste size={15} className="text-[var(--text-mid)]" />
                  Paste Course Data
                </button>
              </div>
            </motion.div>

            {/* Right — Timetable Preview */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="w-full"
            >
              <div
                className="rounded-2xl bg-[var(--bg-white)] p-2 sm:p-2.5 transition-transform duration-300 hover:-translate-y-0.5"
                style={{ boxShadow: "var(--shadow-modal)" }}
              >
                <div className="rounded-xl overflow-hidden bg-white">
                  <img
                    src="/timetable-preview.png"
                    alt="EnrollMate weekly timetable preview showing four color-coded courses without conflicts"
                    width={898}
                    height={505}
                    loading="eager"
                    className="w-full h-auto block"
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── SAVED LISTS SPOTLIGHT ─── */}
      <section className="py-20 sm:py-24 bg-[var(--bg-off)] border-t border-b border-[var(--border-hairline)] transition-colors duration-200">
        <div className="max-w-[1200px] mx-auto px-6 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] gap-10 lg:gap-14 items-center">
            {/* Left — Saved Lists Modal Screenshot */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-[540px] mx-auto lg:mx-0 order-2 lg:order-1"
            >
              <div
                className="rounded-2xl bg-[var(--bg-white)] p-2 sm:p-2.5 transition-transform duration-300 hover:-translate-y-0.5"
                style={{ boxShadow: "var(--shadow-modal)" }}
              >
                <div className="rounded-xl overflow-hidden bg-[var(--bg-white)]">
                  <img
                    src="/saved-lists-preview.png"
                    alt="EnrollMate Saved Lists modal with reusable semester plans, free-day tags, Apply, Edit, Copy, and Share actions"
                    width={674}
                    height={600}
                    loading="lazy"
                    className="w-full h-auto block"
                  />
                </div>
              </div>
            </motion.div>

            {/* Right — Copy & Highlights */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              variants={sectionAnim}
              className="order-1 lg:order-2"
            >
              <p className="text-[13px] font-medium text-[var(--text-mid)] tracking-wide mb-3">
                Saved Lists
              </p>
              <h2 className="font-display text-[clamp(28px,3.8vw,44px)] font-bold text-[var(--text-charcoal)] leading-[1.10] tracking-[-0.02em] mb-4">
                Ready before
                <br />
                enrollment opens.
              </h2>
              <p className="text-[15px] text-[var(--text-mid)] leading-relaxed max-w-md mb-8">
                Keep multiple backup plans with your courses, free days, and
                slot preferences so enrollment day takes seconds instead of
                scrambling.
              </p>

              <div className="space-y-4 mb-8">
                {listHighlights.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex items-start gap-3.5">
                      <div className="w-8 h-8 rounded-lg bg-[var(--color-brand-subtle)] dark:bg-[#2563eb]/15 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon size={15} className="text-[var(--color-brand)]" />
                      </div>
                      <div>
                        <h3 className="font-display text-[14px] font-bold text-[var(--text-charcoal)]">
                          {item.title}
                        </h3>
                        <p className="text-[13px] text-[var(--text-mid)] leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={goToHomePage}
                className="btn-brand group inline-flex items-center gap-2 h-10 px-5 text-[14px] font-semibold rounded-lg"
              >
                Create a List
                <ArrowRight
                  size={14}
                  className="group-hover:translate-x-0.5 transition-transform"
                />
              </button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── FEATURES ─── */}
      <section className="py-24 sm:py-28">
        <div className="max-w-[1200px] mx-auto px-6 sm:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={sectionAnim}
            className="mb-16"
          >
            <p className="text-[13px] font-medium text-[var(--text-mid)] tracking-wide mb-3">
              Features
            </p>
            <h2 className="font-display text-[clamp(28px,4vw,48px)] font-bold text-[var(--text-charcoal)] leading-[1.10] tracking-[-0.02em]">
              Everything you need,
              <br className="hidden sm:block" />
              nothing you don't.
            </h2>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={i}
                  variants={cardAnim}
                  className="group bg-[var(--bg-white)] rounded-xl p-6 cursor-default transition-shadow duration-200 hover:shadow-[var(--shadow-elevated)]"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center mb-4"
                    style={{ backgroundColor: "var(--color-brand)" }}
                  >
                    <Icon size={16} className="text-white" strokeWidth={2} />
                  </div>
                  <h3 className="font-display text-[15px] font-bold text-[var(--text-charcoal)] mb-1.5">
                    {f.title}
                  </h3>
                  <p className="text-[14px] text-[var(--text-mid)] leading-relaxed">
                    {f.desc}
                  </p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section className="py-24 sm:py-28 bg-[var(--bg-off)] border-t border-b border-[var(--border-hairline)] transition-colors duration-200">
        <div className="max-w-[1200px] mx-auto px-6 sm:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={sectionAnim}
            className="mb-16"
          >
            <p className="text-[13px] font-medium text-[var(--text-mid)] tracking-wide mb-3">
              How it works
            </p>
            <h2 className="font-display text-[clamp(28px,4vw,48px)] font-bold text-[var(--text-charcoal)] leading-[1.10] tracking-[-0.02em]">
              Three steps.
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-10 sm:gap-8">
            {[
              {
                num: "01",
                title: "Sign In & Link ID",
                desc: "Connect with Google and confirm your register number to load your semester credit history.",
              },
              {
                num: "02",
                title: "Track & Save Lists",
                desc: "Check remaining categories and build reusable course lists before enrollment opens.",
              },
              {
                num: "03",
                title: "Generate & Export",
                desc: "Apply a list or paste CAMU data, pick your best timetable, and export as PDF.",
              },
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.45,
                  delay: i * 0.1,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <span className="font-display text-[56px] sm:text-[64px] font-bold leading-none select-none block mb-2 text-[var(--text-subtle)] opacity-40">
                  {step.num}
                </span>
                <h3 className="font-display text-[17px] font-bold text-[var(--text-charcoal)] mb-1.5">
                  {step.title}
                </h3>
                <p className="text-[14px] text-[var(--text-mid)] leading-relaxed">
                  {step.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CREDITS ─── */}
      <section className="py-20 border-t border-[var(--border-hairline)]">
        <div className="max-w-[1200px] mx-auto px-6 sm:px-8 text-center">
          <p className="text-[13px] font-medium text-[var(--text-subtle)] mb-6">
            Built with care
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-5 sm:gap-8 text-[14px]">
            <CreditLink
              label="Concept"
              name="Prakathiswararn"
              href="http://www.linkedin.com/in/prakathis-wararn-5672b9372"
            />
            <Dot />
            <CreditLink
              label="Built by"
              name="Santhosh Sandy"
              href="https://www.linkedin.com/in/santhosh2673/"
            />
            <Dot />
            <CreditLink
              label="Built by"
              name="Bala Saravanan K"
              href="https://www.linkedin.com/in/bala-saravanan-k/"
            />
            <Dot />
            <CreditLink
              label="Via"
              name="Tech Society"
              href="https://techsociety.saveetha.in/"
            />
          </div>
        </div>
      </section>

      {/* ─── FOOTER CTA ─── */}
      <section className="py-24 sm:py-28 bg-[var(--text-charcoal)] text-[var(--bg-white)] transition-colors duration-200">
        <div className="max-w-2xl mx-auto px-6 sm:px-8 text-center">
          <h2 className="font-display text-[clamp(28px,5vw,48px)] font-bold leading-[1.10] tracking-[-0.02em] mb-4">
            Ready to plan
            <br className="sm:hidden" /> your semester?
          </h2>
          <p className="text-[var(--text-mid)] text-base mb-10 max-w-md mx-auto">
            Stop guessing. Track your credits and enroll with confidence.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={goToHomePage}
              className="btn-brand group h-12 px-8 text-[15px] font-semibold rounded-lg inline-flex items-center gap-2"
            >
              Launch App
              <ArrowRight
                size={15}
                className="group-hover:translate-x-0.5 transition-transform"
              />
            </button>
            <a
              href="https://github.com/Sandy-07-Coder/EnrollMate"
              target="_blank"
              rel="noopener noreferrer"
              className="h-12 px-6 text-[15px] font-medium text-[var(--bg-white)]/75 hover:text-[var(--bg-white)] rounded-lg inline-flex items-center gap-2 transition-colors border border-[var(--bg-white)]/20 hover:border-[var(--bg-white)]/40"
            >
              <FaGithub className="w-4 h-4" />
              Star on GitHub
            </a>
          </div>
        </div>
      </section>

      {user && (
        <PasteDataModal
          isOpen={isPasteModalOpen}
          onClose={() => setIsPasteModalOpen(false)}
        />
      )}
    </div>
  );
};

/* ─── Helpers ─── */

const CreditLink = ({ label, name, href }) => (
  <span>
    <span className="text-[var(--text-subtle)]">{label} </span>
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="link-clean text-[var(--text-charcoal)]"
    >
      {name}
    </a>
  </span>
);

const Dot = () => (
  <span className="hidden sm:block text-[var(--text-subtle)]">·</span>
);

export default LandingPage;
