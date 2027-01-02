import React, { useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import Header from "../components/Header";
import TimeTable from "../components/TimeTable";
import SelectedCoursesBox from "../components/SelectedCoursesBox";
import StepperBar from "../components/StepperBar";
import StepSelectCourses from "../components/generator/StepSelectCourses";
import StepPreferences from "../components/generator/StepPreferences";
import StepResults from "../components/generator/StepResults";
import ShowConflictsModal from "../Modals/ShowConflicts.Modal";
import FilterModal from "../Modals/Filter.Modal";
import DownloadPDFModal from "../Modals/DownloadPDF.Modal";
import SavedListsModal from "../Modals/SavedLists.Modal";
import SaveListModal from "../Modals/SaveList.Modal";
import ApplyListReviewModal from "../Modals/ApplyListReview.Modal";
import PasteDataModal from "../Modals/PasteDataModal";
import OnboardingModal from "../Modals/Onboarding.Modal";
import { useCourseStore } from "../store/courseStore";
import { useListStore, buildSnapshotFromCourseStore } from "../store/listStore";
import { useCreditsStore } from "../store/creditsStore";
import { matchListToCourses } from "../utils/matchListToCourses";
import Footer from "../components/Footer";

const HomePage = () => {
  const {
    courses,
    mode,
    step,
    lockedSubjects,
    preferences,
    generatedOptions,
    setStep,
    setMode,
    hydrateFromList,
  } = useCourseStore();

  const {
    draftList,
    createList,
    setEditingListId,
    startNewDraft,
    startEditDraft,
    closeDraft,
  } = useListStore();

  const [isConflictModalOpen, setIsConflictModalOpen] = useState(false);
  const [conflictData, setConflictData] = useState(null);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [downloadCoursesOverride, setDownloadCoursesOverride] = useState(null);
  const [isSavedListsOpen, setIsSavedListsOpen] = useState(false);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [saveModalMode, setSaveModalMode] = useState(null); // null | 'live' | 'newDraft'
  const [pendingApply, setPendingApply] = useState(null); // { list, matchResult }
  const fetchSummary = useCreditsStore((s) => s.fetchSummary);

  const openConflictModal = (conflicts) => {
    setConflictData(conflicts);
    setIsConflictModalOpen(true);
  };

  const closeConflictModal = () => {
    setIsConflictModalOpen(false);
    setConflictData(null);
  };

  const openDownloadModal = (coursesOverride = null) => {
    setDownloadCoursesOverride(coursesOverride);
    setIsDownloadModalOpen(true);
  };

  const closeDownloadModal = () => {
    setIsDownloadModalOpen(false);
    setDownloadCoursesOverride(null);
  };

  const commitAppliedList = (list, courseNames, resolvedPrefs) => {
    closeDraft();
    const result = hydrateFromList(courseNames, resolvedPrefs, true);
    if (result?.feasibility?.possible && result?.feasibility?.exactPossible) {
      setEditingListId(null);
      toast.success(`Applied "${list.name}"!`);
    } else {
      setEditingListId(list.id);
      toast.success(`Loaded "${list.name}" — resolve conflicts`);
    }
  };

  const handleApplyList = (list) => {
    if (courses.length === 0) {
      startEditDraft(list);
      setMode("wizard");
      setStep(1);
      return;
    }

    const matchResult = matchListToCourses(list, courses);
    if (matchResult.hasIssues) {
      setPendingApply({ list, matchResult });
      return;
    }

    const courseNames = matchResult.matched.map((m) => m.matchedCourseName);
    const facultyBySubject = {};
    for (const m of matchResult.matched) {
      const resolved = m.facultyMatches.map((fm) => fm.resolved).filter(Boolean);
      if (resolved.length > 0) {
        facultyBySubject[m.matchedCourseName] = [...new Set(resolved)];
      }
    }

    commitAppliedList(list, courseNames, {
      freeDays: [...(list.preferences?.freeDays || [])],
      freeTimes: [...(list.preferences?.freeTimes || [])],
      facultyBySubject,
      strictMode: Boolean(list.preferences?.strictMode),
    });
  };

  const handleNewList = () => {
    startNewDraft();
    setMode("wizard");
    setStep(1);
  };

  const handleEditList = (list) => {
    startEditDraft(list);
    setMode("wizard");
    setStep(1);
  };

  const handleSaveListConfirm = (name) => {
    if (saveModalMode === "newDraft" && draftList) {
      const created = createList({
        name,
        courses: draftList.courses,
        preferences: draftList.preferences,
      });
      toast.success(`Saved "${created.name}"!`);
      closeDraft();
      setStep(1);
    } else {
      const snap = buildSnapshotFromCourseStore(courses, lockedSubjects, preferences);
      const created = createList({
        name,
        courses: snap.courses,
        preferences: snap.preferences,
      });
      setEditingListId(created.id);
      toast.success(`Saved "${created.name}"!`);
    }
    setSaveModalMode(null);
  };

  const canGoToStep2 = draftList
    ? Boolean(draftList.courses?.length)
    : lockedSubjects.length > 0;
  const canGoToStep3 = !draftList && courses.length > 0 && generatedOptions.length > 0;

  return (
    <main className="min-h-screen flex flex-col bg-[var(--bg-off)] transition-colors duration-200">
      <Header
        openConflictModal={openConflictModal}
        isFilterModalOpen={isFilterModalOpen}
        setIsFilterModalOpen={setIsFilterModalOpen}
        onOpenLists={() => setIsSavedListsOpen(true)}
        onOpenPasteData={() => setIsPasteModalOpen(true)}
        onOpenOnboarding={() => setIsOnboardingOpen(true)}
      />

      <Toaster
        toastOptions={{
          duration: 3000,
          style: {
            marginTop: "56px",
            background: "var(--bg-white)",
            color: "var(--text-charcoal)",
            borderRadius: "10px",
            boxShadow: "var(--shadow-card)",
            fontSize: "13px",
            fontWeight: "500",
            padding: "10px 14px",
            border: "none",
          },
          success: {
            iconTheme: { primary: "var(--color-success)", secondary: "#fff" },
          },
          error: {
            iconTheme: { primary: "var(--color-danger)", secondary: "#fff" },
          },
        }}
        position="top-center"
      />

      {/* Main Content */}
      <div className="w-full flex-1 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-6">
        {mode === "wizard" ? (
          <>
            {(courses.length > 0 || draftList) && (
              <StepperBar
                currentStep={step}
                onStepClick={setStep}
                canGoToStep2={canGoToStep2}
                canGoToStep3={canGoToStep3}
              />
            )}
            {step === 1 && (
              <StepSelectCourses
                onApplyList={handleApplyList}
                onOpenLists={() => setIsSavedListsOpen(true)}
                onOpenPasteData={() => setIsPasteModalOpen(true)}
              />
            )}
            {step === 2 && (
              <StepPreferences onOpenSaveList={(m) => setSaveModalMode(m)} />
            )}
            {step === 3 && (
              <StepResults
                onDownloadOption={(list) => openDownloadModal(list)}
                onOpenSaveList={(m) => setSaveModalMode(m)}
              />
            )}
          </>
        ) : (
          <section className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5 min-h-[calc(100vh-130px)]">
            <div
              className="bg-[var(--bg-white)] rounded-xl overflow-hidden animate-fade-in transition-colors duration-200"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <TimeTable />
            </div>

            <div className="h-fit sticky top-20 animate-fade-in" style={{ animationDelay: "0.08s" }}>
              <SelectedCoursesBox onDownloadClick={() => openDownloadModal(null)} />
            </div>
          </section>
        )}
      </div>

      {isConflictModalOpen && (
        <ShowConflictsModal
          closeConflictModal={closeConflictModal}
          conflictData={conflictData}
        />
      )}

      {isFilterModalOpen && (
        <FilterModal
          isFilterModalOpen={isFilterModalOpen}
          setIsFilterModalOpen={setIsFilterModalOpen}
          openConflictModal={openConflictModal}
        />
      )}

      {isDownloadModalOpen && (
        <DownloadPDFModal
          closeModal={closeDownloadModal}
          coursesOverride={downloadCoursesOverride}
        />
      )}

      {isSavedListsOpen && (
        <SavedListsModal
          hasLoadedCourses={courses.length > 0}
          onClose={() => setIsSavedListsOpen(false)}
          onApplyList={handleApplyList}
          onNewList={handleNewList}
          onEditList={handleEditList}
        />
      )}

      {saveModalMode && (
        <SaveListModal
          title={saveModalMode === "newDraft" ? "Save List" : "Save List"}
          onSave={handleSaveListConfirm}
          onClose={() => setSaveModalMode(null)}
        />
      )}

      {pendingApply && (
        <ApplyListReviewModal
          list={pendingApply.list}
          matchResult={pendingApply.matchResult}
          onClose={() => setPendingApply(null)}
          onConfirm={({ courseNames, preferences: resolvedPrefs }) => {
            const targetList = pendingApply.list;
            setPendingApply(null);
            commitAppliedList(targetList, courseNames, resolvedPrefs);
          }}
        />
      )}

      <PasteDataModal
        isOpen={isPasteModalOpen}
        onClose={() => setIsPasteModalOpen(false)}
        redirectOnSuccess={false}
      />

      {isOnboardingOpen && (
        <OnboardingModal
          onClose={() => setIsOnboardingOpen(false)}
          onCompleted={() => fetchSummary()}
        />
      )}

      <Footer />
    </main>
  );
};

export default HomePage;
