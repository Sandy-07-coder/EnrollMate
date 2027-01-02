import React, { useState, useRef, useEffect } from "react";
import logo from "../../public/logo-transparent.png";
import { useCourseStore } from "../store/courseStore";
import { showConflictToast } from "../utils/toasts/conflict.toast";
import { showDuplicateToast } from "../utils/toasts/duplicate.toast";
import { showSameSubjectToast } from "../utils/toasts/sameSubject.toast";
import { showSuccessToast } from "../utils/toasts/success.toast";
import hasConflict from "../utils/hasConflict";
import { Search, X, SlidersHorizontal, Check, AlertCircle, Sun, Moon, RefreshCw, ArrowLeft, Bookmark, LogIn, LogOut, Shield, GraduationCap, PieChart } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useThemeStore } from "../store/themeStore";
import { useListStore } from "../store/listStore";
import { useAuthStore } from "../store/authStore";
import { useCreditsStore } from "../store/creditsStore";

const Header = ({
  openConflictModal,
  isFilterModalOpen,
  setIsFilterModalOpen,
  onOpenLists,
  onOpenPasteData,
  onOpenOnboarding,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const menuRef = useRef(null);
  
  const { isDarkMode, toggleTheme } = useThemeStore();
  const savedListsCount = useListStore((state) => state.savedLists.length);
  const { user, logout } = useAuthStore();
  const resetCredits = useCreditsStore((state) => state.resetCredits);
  const location = useLocation();
  const navigate = useNavigate();

  const isOnHome = location.pathname === "/home";
  const isOnCredits = location.pathname === "/credits";

  const {
    searchedCourses,
    searchCourses,
    addSelectedCourses,
    removeSearchedCourses,
    selectedCourses,
    mode,
    setMode,
  } = useCourseStore();

  const handleSearch = (query) => {
    setSearchQuery(query);
    if (query.trim() === "") return;
    searchCourses(query);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsSearchOpen(false);
      }
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const clearSearch = () => {
    setSearchQuery("");
    setIsSearchOpen(false);
    removeSearchedCourses();
    inputRef.current?.blur();
  };

  const handleResultSelect = (selectedCourse) => {
    const result = addSelectedCourses(selectedCourse.uniqueId);

    if (result.isDuplicate) {
      showDuplicateToast();
    } else if (result.isSameSubjects) {
      showSameSubjectToast();
    } else if (result.isConflict) {
      showConflictToast(() => openConflictModal(result));
    } else if (!result.isError) {
      showSuccessToast();
    }

    setSearchQuery("");
    setIsSearchOpen(false);
    setIsMobileSearchOpen(false);
    removeSearchedCourses();
  };

  const SearchResultItem = ({ result }) => {
    const conflict = hasConflict(result, selectedCourses);
    return (
      <div
        onClick={() => handleResultSelect(result)}
        className="px-4 py-3 hover:bg-[var(--bg-off)] cursor-pointer border-b border-[rgba(34,42,53,0.06)] dark:border-white/10 last:border-b-0 transition-colors duration-100 active:bg-[var(--bg-subtle)] group"
      >
        <div className="flex justify-between items-start gap-3">
          <div className="flex-1 min-w-0">
            <h4 className="text-[13px] font-semibold text-[var(--text-charcoal)] truncate group-hover:text-[var(--text-midnight)] transition-colors">
              {result.courseName}
            </h4>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs text-[var(--text-mid)]">{result.staff}</span>
              <span className="text-[var(--text-subtle)] opacity-50">·</span>
              <span className="text-[11px] text-[var(--text-subtle)] font-mono">{result.uniqueId}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 mt-0.5">
            <span className="badge-clean">
              {result.credits} cr
            </span>
            {conflict ? (
              <AlertCircle size={13} className="text-[var(--color-danger)]" />
            ) : (
              <Check size={13} strokeWidth={3} className="text-[var(--color-success)]" />
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <header className="sticky top-0 w-full bg-[var(--bg-white)]/95 backdrop-blur-sm z-50 transition-colors duration-200"
      style={{ boxShadow: "var(--shadow-ring)" }}
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        {/* Logo + Enroll/Credits Switcher */}
        <div className="flex items-center gap-3 shrink-0">
          <Link to="/" className="flex items-center gap-2 shrink-0 hover:opacity-80 transition-opacity">
            <img src={logo} alt="EnrollMate" className="h-12 w-12 object-contain bg-transparent" />
            <span className="font-display text-[15px] font-bold text-[var(--text-charcoal)] tracking-tight hidden sm:block">
              EnrollMate
            </span>
          </Link>

          <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
            <Link
              to="/home"
              className={`h-7 px-2.5 rounded-md text-[12px] font-semibold inline-flex items-center transition-all ${
                isOnHome
                  ? "bg-[var(--bg-white)] text-[var(--text-midnight)] shadow-sm"
                  : "text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
              }`}
            >
              Enroll
            </Link>
            <Link
              to="/credits"
              className={`h-7 px-2.5 rounded-md text-[12px] font-semibold inline-flex items-center transition-all ${
                isOnCredits
                  ? "bg-[var(--bg-white)] text-[var(--text-midnight)] shadow-sm"
                  : "text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
              }`}
            >
              Credits
            </Link>
          </div>
        </div>

        {/* Desktop Search (Manual mode on /home only) */}
        {isOnHome && mode === "manual" && (
          <div className="hidden md:flex flex-1 max-w-lg" ref={searchRef}>
            <div className="relative w-full">
              <div className="relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => { handleSearch(e.target.value); setIsSearchOpen(true); }}
                  onFocus={() => { setIsSearchOpen(true); if (searchQuery.trim()) handleSearch(searchQuery); }}
                  placeholder="Search courses..."
                  className="w-full h-9 px-3 pl-9 pr-8 bg-[var(--bg-subtle)] border-none rounded-lg text-[13px] text-[var(--text-charcoal)] placeholder-[var(--text-subtle)] transition-all duration-150 focus:outline-none focus:bg-[var(--bg-white)] focus:shadow-[0_0_0_1px_var(--border-subtle),0_0_0_3px_rgba(36,36,36,0.06)] hover:bg-[var(--bg-off)]"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] w-3.5 h-3.5" />
                {searchQuery && (
                  <button onClick={clearSearch} className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--text-mid)] p-0.5 transition-colors">
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Results Dropdown */}
              {isSearchOpen && searchedCourses.length > 0 && (
                <div
                  className="absolute top-full left-0 right-0 mt-1.5 bg-[var(--bg-white)] rounded-xl max-h-[360px] overflow-y-auto animate-fade-in-down"
                  style={{ boxShadow: "var(--shadow-modal)" }}
                >
                  <div className="py-1">
                    {searchedCourses.map((result) => (
                      <SearchResultItem key={result._id || result.uniqueId} result={result} />
                    ))}
                  </div>
                </div>
              )}

              {isSearchOpen && searchQuery?.trim() !== "" && searchedCourses.length === 0 && (
                <div
                  className="absolute top-full left-0 right-0 mt-1.5 bg-[var(--bg-white)] rounded-xl animate-fade-in-down"
                  style={{ boxShadow: "var(--shadow-modal)" }}
                >
                  <div className="px-4 py-8 text-center">
                    <Search className="mx-auto text-[var(--text-subtle)] mb-2" size={28} />
                    <p className="text-[14px] text-[var(--text-mid)] font-medium">No results for "{searchQuery}"</p>
                    <p className="text-[12px] text-[var(--text-subtle)] mt-0.5">Try course name, code, or instructor</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          {isOnHome && mode === "manual" && (
            <button
              type="button"
              onClick={() => setMode("wizard")}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-off)] transition-all"
              title="Back to generator"
            >
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Generator</span>
            </button>
          )}

          {isOnHome && mode === "manual" && (
            <button
              type="button"
              onClick={() => setIsFilterModalOpen(!isFilterModalOpen)}
              className="inline-flex items-center gap-1.5 h-9 px-3 bg-[var(--bg-white)] rounded-lg text-[13px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)] transition-all duration-150"
              style={{ boxShadow: "var(--shadow-ring), var(--shadow-contact)" }}
            >
              <SlidersHorizontal size={14} />
              <span className="hidden sm:inline">Filters</span>
            </button>
          )}

          {/* Saved Lists (on /home) */}
          {isOnHome && onOpenLists && (
            <button
              type="button"
              onClick={onOpenLists}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-off)] transition-all"
              title="Saved lists"
            >
              <Bookmark size={14} />
              <span className="hidden sm:inline">Lists</span>
              {savedListsCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--color-brand)] text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                  {savedListsCount}
                </span>
              )}
            </button>
          )}

          {/* Change Data (on /home) */}
          {isOnHome && onOpenPasteData && (
            <button
              type="button"
              onClick={onOpenPasteData}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-off)] transition-all"
              title="Change course data"
            >
              <RefreshCw size={14} />
              <span className="hidden md:inline">Change Data</span>
            </button>
          )}

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="h-9 w-9 flex items-center justify-center rounded-lg hover:bg-[var(--bg-off)] transition-colors text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
            aria-label="Toggle dark mode"
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* Auth / Avatar */}
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setIsMenuOpen((v) => !v)}
                className="h-8 w-8 rounded-full bg-[var(--color-brand)] text-white text-[12px] font-bold flex items-center justify-center uppercase hover:opacity-90 transition-opacity"
                aria-label="Account menu"
              >
                {user.email?.[0] || "U"}
              </button>
              {isMenuOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-52 bg-[var(--bg-white)] rounded-xl py-1.5 z-50 border border-[var(--border-subtle)]"
                  style={{ boxShadow: "var(--shadow-modal)" }}
                >
                  <div className="px-3.5 py-2 border-b border-[var(--border-hairline)]">
                    <p className="text-[12px] font-semibold text-[var(--text-midnight)] truncate">
                      {user.email}
                    </p>
                    <p className="text-[10px] text-[var(--text-mid)] capitalize">
                      {user.register_number || user.verification_status}
                    </p>
                  </div>
                  <Link
                    to="/credits"
                    onClick={() => setIsMenuOpen(false)}
                    className="w-full px-3.5 py-2 text-[12px] font-medium text-[var(--text-charcoal)] hover:bg-[var(--bg-off)] flex items-center gap-2"
                  >
                    <PieChart size={13} />
                    Credits
                  </Link>
                  {user.verification_status === "unmapped" && onOpenOnboarding && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onOpenOnboarding();
                      }}
                      className="w-full px-3.5 py-2 text-[12px] font-medium text-[var(--color-brand)] hover:bg-[var(--bg-off)] flex items-center gap-2 text-left"
                    >
                      <GraduationCap size={13} />
                      Link Student ID
                    </button>
                  )}
                  {user.role === "admin" && (
                    <Link
                      to="/admin"
                      onClick={() => setIsMenuOpen(false)}
                      className="w-full px-3.5 py-2 text-[12px] font-medium text-[var(--text-charcoal)] hover:bg-[var(--bg-off)] flex items-center gap-2"
                    >
                      <Shield size={13} />
                      Admin Queue
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      setIsMenuOpen(false);
                      await logout();
                      resetCredits();
                      const comingSoon =
                        String(import.meta.env.VITE_COMING_SOON || "")
                          .trim()
                          .toLowerCase() === "true";
                      navigate(comingSoon ? "/" : "/auth", { replace: true });
                    }}
                    className="w-full px-3.5 py-2 text-[12px] font-medium text-[var(--color-danger)] hover:bg-[var(--bg-off)] flex items-center gap-2 text-left border-t border-[var(--border-hairline)] mt-1"
                  >
                    <LogOut size={13} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-semibold bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-off)] transition-colors"
            >
              <LogIn size={13} />
              <span className="hidden sm:inline">Sign In</span>
            </Link>
          )}

          {/* Mobile Search Toggle (Manual mode on /home only) */}
          {isOnHome && mode === "manual" && (
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
              className="md:hidden h-9 w-9 flex items-center justify-center rounded-lg hover:bg-[var(--bg-off)] transition-colors"
              aria-label="Toggle search"
            >
              {isMobileSearchOpen ? <X size={18} className="text-[var(--text-mid)]" /> : <Search size={18} className="text-[var(--text-mid)]" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Search (Manual mode only) */}
      {mode === "manual" && isMobileSearchOpen && (
        <div className="md:hidden px-4 pb-3 pt-2 animate-fade-in-down border-t border-[var(--border-hairline)]" ref={searchRef}>
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { handleSearch(e.target.value); setIsSearchOpen(true); }}
              onFocus={() => { setIsSearchOpen(true); if (searchQuery?.trim()) handleSearch(searchQuery); }}
              placeholder="Search courses..."
              className="w-full h-9 px-3 pl-9 pr-8 bg-[var(--bg-subtle)] border-none rounded-lg text-[13px] text-[var(--text-charcoal)] placeholder-[var(--text-subtle)] focus:outline-none focus:bg-[var(--bg-white)] focus:shadow-[0_0_0_1px_var(--border-subtle)]"
              autoFocus
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] w-3.5 h-3.5" />
            {searchQuery && (
              <button onClick={clearSearch} className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--text-mid)] p-0.5">
                <X size={14} />
              </button>
            )}
          </div>

          {isSearchOpen && searchedCourses.length > 0 && (
            <div className="mt-1.5 bg-[var(--bg-white)] rounded-xl max-h-72 overflow-y-auto" style={{ boxShadow: "var(--shadow-card)" }}>
              <div className="py-1">
                {searchedCourses.map((result) => (
                  <SearchResultItem key={result._id || result.uniqueId} result={result} />
                ))}
              </div>
            </div>
          )}

          {isSearchOpen && searchQuery?.trim() !== "" && searchedCourses.length === 0 && (
            <div className="mt-1.5 bg-[var(--bg-white)] rounded-xl" style={{ boxShadow: "var(--shadow-card)" }}>
              <div className="p-4 text-center text-[14px] text-[var(--text-mid)]">No results for "{searchQuery}"</div>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;
