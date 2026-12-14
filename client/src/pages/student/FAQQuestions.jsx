import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, CircleHelp, Layers3, LoaderCircle, Plus, Send, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import { useAuth } from "@/context/StudentContext.jsx";
import { normalizeApiError } from "@/api/axios.js";
import {
  bulkPasteFAQQuestions,
  bulkUploadFAQQuestions,
  createFAQQuestionCard,
  createFAQQuestionLevel,
  deleteFAQQuestion,
  deleteFAQQuestionCard,
  deleteFAQQuestionLevel,
  getFAQBulkQuestionJob,
  listAdminFAQQuestions,
  listFAQQuestionCards,
  listMyFAQQuestionSubmissions,
  reviewFAQQuestion,
  submitFAQQuestion,
  updateFAQQuestionCard,
  updateFAQQuestionLevel,
} from "@/api/faqQuestions.js";

const panelClass = "rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-[#111827]";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-900 bg-blue-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-100";
const quietButtonClass = "inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-bold text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800";

function isAdminUser(user, profile) {
  const role = (user?.role || profile?.role || "").toLowerCase().trim();
  return Boolean(
    role === "admin" ||
    role === "superadmin" ||
    role === "super_admin" ||
    user?.isAdmin === true ||
    profile?.is_admin === true
  );
}

function statusClass(status) {
  if (status === "published") return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300";
  if (status === "rejected") return "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300";
  return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";
}

export default function FAQQuestions() {
  const { user, profile } = useAuth();
  const isAdmin = isAdminUser(user, profile);
  const [cards, setCards] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [moderationQuestions, setModerationQuestions] = useState([]);
  const [reviewDrafts, setReviewDrafts] = useState({});
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [selectedLevelId, setSelectedLevelId] = useState(null);
  const [questionDraft, setQuestionDraft] = useState("");
  const [newCardTitle, setNewCardTitle] = useState("");
  const [newLevelTitle, setNewLevelTitle] = useState("");
  const [bulkUploadMode, setBulkUploadMode] = useState("paste");
  const [bulkPasteText, setBulkPasteText] = useState("");
  const [bulkUploadFile, setBulkUploadFile] = useState(null);
  const [bulkJob, setBulkJob] = useState(null);
  const [moderationFilter, setModerationFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const bulkUploadInputRef = useRef(null);
  const questionFormRef = useRef(null);

  const loadPage = useCallback(async () => {
    setError("");
    try {
      const [nextCards, nextSubmissions, nextModeration] = await Promise.all([
        listFAQQuestionCards(),
        listMyFAQQuestionSubmissions(),
        isAdmin ? listAdminFAQQuestions(moderationFilter) : Promise.resolve([]),
      ]);
      setCards(nextCards);
      setSubmissions(nextSubmissions);
      setModerationQuestions(nextModeration);
      setReviewDrafts(Object.fromEntries(nextModeration.map((question) => [question.id, question.question_text])));
    } catch (requestError) {
      setError(normalizeApiError(requestError, "Unable to load FAQ questions."));
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, [isAdmin, moderationFilter]);

  useEffect(() => {
    loadPage().catch(() => {});
  }, [loadPage]);

  const bulkJobId = bulkJob?.job_id;
  const bulkJobStatus = bulkJob?.status;
  useEffect(() => {
    if (!isAdmin || !bulkJobId || !["queued", "processing"].includes(bulkJobStatus)) return undefined;

    let active = true;
    let timeoutId;
    const pollJob = async () => {
      try {
        const nextJob = await getFAQBulkQuestionJob(bulkJobId);
        if (!active) return;
        setBulkJob(nextJob);
        if (nextJob.status === "completed") {
          setBulkPasteText("");
          setBulkUploadFile(null);
          if (bulkUploadInputRef.current) bulkUploadInputRef.current.value = "";
          await loadPage().catch(() => {});
          setNotice(`Published ${nextJob.inserted_count} questions.`);
          return;
        }
        if (nextJob.status === "failed") {
          setError(nextJob.error_message || "The question upload failed.");
          return;
        }
      } catch (requestError) {
        if (active) setError(normalizeApiError(requestError, "Unable to check upload status."));
      }

      if (active) timeoutId = window.setTimeout(pollJob, 1500);
    };

    timeoutId = window.setTimeout(pollJob, 1000);
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [isAdmin, bulkJobId, bulkJobStatus, loadPage]);

  const selectedCard = useMemo(
    () => cards.find((card) => card.id === selectedCardId) || null,
    [cards, selectedCardId]
  );
  const selectedLevel = useMemo(
    () => selectedCard?.levels.find((level) => level.id === selectedLevelId) || null,
    [selectedCard, selectedLevelId]
  );

  const mutate = async (action, successMessage, afterSuccess) => {
    setWorking(true);
    setError("");
    setNotice("");
    try {
      const result = await action();
      await loadPage();
      if (afterSuccess) afterSuccess(result);
      setNotice(typeof successMessage === "function" ? successMessage(result) : successMessage);
    } catch (requestError) {
      setError(normalizeApiError(requestError, "The change could not be completed."));
    } finally {
      setWorking(false);
    }
  };

  const handleCreateCard = async (event) => {
    event.preventDefault();
    const title = newCardTitle.trim();
    if (!title) {
      setError("Enter a title for the card.");
      return;
    }
    await mutate(
      () => createFAQQuestionCard(title),
      "Card created.",
      (card) => {
        setNewCardTitle("");
        setSelectedCardId(card.id);
        setSelectedLevelId(null);
      }
    );
  };

  const handleCreateLevel = async (event) => {
    event.preventDefault();
    const title = newLevelTitle.trim();
    if (!title || !selectedCard) return;
    await mutate(
      () => createFAQQuestionLevel(selectedCard.id, title),
      "Level created.",
      (level) => {
        setNewLevelTitle("");
        setSelectedLevelId(level.id);
      }
    );
  };

  const handleRenameCard = async (card) => {
    const title = window.prompt("New card title", card.title);
    if (title === null || !title.trim()) return;
    await mutate(() => updateFAQQuestionCard(card.id, title.trim()), "Card updated.");
  };

  const handleDeleteCard = async (card) => {
    if (!window.confirm(`Delete "${card.title}" and all its levels and questions?`)) return;
    await mutate(
      () => deleteFAQQuestionCard(card.id),
      "Card deleted.",
      () => {
        setSelectedCardId(null);
        setSelectedLevelId(null);
      }
    );
  };

  const handleRenameLevel = async (level) => {
    const title = window.prompt("New level title", level.title);
    if (title === null || !title.trim()) return;
    await mutate(() => updateFAQQuestionLevel(level.id, title.trim()), "Level updated.");
  };

  const handleDeleteLevel = async (level) => {
    if (!window.confirm(`Delete "${level.title}" and all its questions?`)) return;
    await mutate(
      () => deleteFAQQuestionLevel(level.id),
      "Level deleted.",
      () => setSelectedLevelId(null)
    );
  };

  const handleSubmitQuestion = async (event) => {
    event.preventDefault();
    if (!selectedLevel || !questionDraft.trim()) return;
    await mutate(
      () => submitFAQQuestion(selectedLevel.id, questionDraft),
      "Your question was submitted for admin approval.",
      () => setQuestionDraft("")
    );
  };

  const handleScrollToQuestionForm = () => {
    questionFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleBulkUpload = async (event) => {
    event.preventDefault();
    if (!selectedLevel) return;
    const queueUpload = async (action) => {
      setWorking(true);
      setError("");
      setNotice("");
      try {
        const job = await action();
        setBulkJob(job);
        setNotice(`Upload queued for ${job.question_count} questions.`);
      } catch (requestError) {
        setError(normalizeApiError(requestError, "Unable to queue the question upload."));
      } finally {
        setWorking(false);
      }
    };

    if (bulkUploadMode === "paste") {
      const text = bulkPasteText;
      if (!text.trim()) {
        setError("Paste at least one question.");
        return;
      }
      if (new Blob([text]).size > 5 * 1024 * 1024) {
        setError("The pasted content must be 5 MB or smaller.");
        return;
      }
      await queueUpload(() => bulkPasteFAQQuestions(selectedLevel.id, text));
      return;
    }
    if (!bulkUploadFile) {
      setError("Choose a CSV or JSON file to upload.");
      return;
    }
    if (bulkUploadFile.size > 5 * 1024 * 1024) {
      setError("The upload must be 5 MB or smaller.");
      return;
    }
    if (!/\.(csv|json)$/i.test(bulkUploadFile.name)) {
      setError("Choose a .csv or .json file.");
      return;
    }

    await queueUpload(() => bulkUploadFAQQuestions(selectedLevel.id, bulkUploadFile));
  };

  const handleReview = async (question, action) => {
    const questionText = reviewDrafts[question.id] ?? question.question_text;
    await mutate(
      () => reviewFAQQuestion(question.id, { action, questionText }),
      action === "approve" ? "Question approved and published." : "Question rejected."
    );
  };

  const handleDeleteQuestion = async (question) => {
    if (!window.confirm("Delete this question? This action cannot be undone.")) return;
    await mutate(() => deleteFAQQuestion(question.id), "Question deleted.");
  };

  const updateReviewDraft = (questionId, value) => {
    setReviewDrafts((previous) => ({ ...previous, [questionId]: value }));
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#f8fafc] py-6 text-zinc-900 transition-colors dark:bg-[#090d16] dark:text-zinc-50">
      <div className="mx-auto max-w-6xl px-3 sm:px-6">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="mb-1 inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-blue-700 dark:text-blue-300">
              <CircleHelp className="h-4 w-4" /> Community FAQ
            </p>
            <h1 className="text-2xl font-black sm:text-3xl">FAQ Questions</h1>
            <p className="mt-1 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
              Browse approved questions or submit one for an administrator to review.
            </p>
          </div>
          {isAdmin && (
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
              <ShieldCheck className="h-4 w-4" /> Admin tools enabled
            </span>
          )}
        </header>

        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="mb-4 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            {notice}
          </div>
        )}

        {loading ? (
          <div className={`${panelClass} flex min-h-40 items-center justify-center gap-3 text-sm font-semibold text-zinc-500`}>
            <LoaderCircle className="h-5 w-5 animate-spin" /> Loading FAQ questions…
          </div>
        ) : (
          <>
            {isAdmin && (
              <form onSubmit={handleCreateCard} className={`${panelClass} mb-5 flex flex-wrap items-end gap-3`}>
                <label className="min-w-[220px] flex-1 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Create topic card
                  <input
                    value={newCardTitle}
                    onChange={(event) => setNewCardTitle(event.target.value)}
                    required
                    maxLength={120}
                    placeholder="e.g. Academic Resources"
                    className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <button className={buttonClass} type="submit" disabled={working}>
                  <Plus className="h-4 w-4" /> Create card
                </button>
              </form>
            )}

            {selectedLevel ? (
              <section className={`${panelClass} mb-6`}>
                <button
                  type="button"
                  onClick={() => setSelectedLevelId(null)}
                  className={`${quietButtonClass} mb-4`}
                >
                  <ChevronLeft className="h-4 w-4" /> {selectedCard?.title}
                </button>
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">{selectedCard?.title}</p>
                    <h2 className="mt-1 text-xl font-black">{selectedLevel.title}</h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={buttonClass} onClick={handleScrollToQuestionForm}>
                      <Send className="h-4 w-4" /> Add your question
                    </button>
                    {isAdmin && (
                      <button type="button" className={quietButtonClass} onClick={() => handleRenameLevel(selectedLevel)} disabled={working}>Rename</button>
                    )}
                    {isAdmin && (
                      <button type="button" className={`${quietButtonClass} text-rose-700 dark:text-rose-300`} onClick={() => handleDeleteLevel(selectedLevel)} disabled={working}>
                        <Trash2 className="h-4 w-4" /> Delete level
                      </button>
                    )}
                  </div>
                </div>

                {isAdmin && (
                  <form onSubmit={handleBulkUpload} className={`${panelClass} mb-5`}>
                    {bulkJob && (
                      <div role="status" aria-live="polite" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100">
                        <div className="flex items-center gap-2">
                          {["queued", "processing"].includes(bulkJob.status) && <LoaderCircle className="h-4 w-4 animate-spin" />}
                          <span>
                            Upload {bulkJob.status}: {bulkJob.question_count} questions
                            {bulkJob.status === "completed" && ` (${bulkJob.inserted_count} published)`}
                            {bulkJob.status === "failed" && ` — ${bulkJob.error_message || "No questions were published."}`}
                          </span>
                        </div>
                        {["completed", "failed"].includes(bulkJob.status) && (
                          <button type="button" className={quietButtonClass} onClick={() => setBulkJob(null)}>
                            Dismiss
                          </button>
                        )}
                      </div>
                    )}
                    <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Bulk upload method">
                      <button
                        type="button"
                        aria-pressed={bulkUploadMode === "paste"}
                        className={bulkUploadMode === "paste" ? buttonClass : quietButtonClass}
                        onClick={() => setBulkUploadMode("paste")}
                        disabled={working || ["queued", "processing"].includes(bulkJob?.status)}
                      >
                        Paste questions
                      </button>
                      <button
                        type="button"
                        aria-pressed={bulkUploadMode === "file"}
                        className={bulkUploadMode === "file" ? buttonClass : quietButtonClass}
                        onClick={() => setBulkUploadMode("file")}
                        disabled={working || ["queued", "processing"].includes(bulkJob?.status)}
                      >
                        Upload CSV/JSON
                      </button>
                    </div>
                    <div className="flex flex-wrap items-end gap-3">
                      {bulkUploadMode === "paste" ? (
                        <label htmlFor="faq-bulk-paste" className="min-w-[220px] flex-1 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                          Paste questions
                          <textarea
                            id="faq-bulk-paste"
                            value={bulkPasteText}
                            onChange={(event) => setBulkPasteText(event.target.value)}
                            rows={7}
                            placeholder={"Paste one question per line, or paste a JSON array."}
                            className="mt-1.5 block w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-900"
                          />
                        </label>
                      ) : (
                        <label htmlFor="faq-bulk-upload" className="min-w-[220px] flex-1 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                          Choose CSV or JSON file
                          <input
                            ref={bulkUploadInputRef}
                            id="faq-bulk-upload"
                            type="file"
                            accept=".csv,.json"
                            onChange={(event) => setBulkUploadFile(event.target.files?.[0] || null)}
                            className="mt-1.5 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium dark:border-zinc-700 dark:bg-zinc-900"
                          />
                        </label>
                      )}
                      <button
                        className={buttonClass}
                        type="submit"
                        disabled={working || ["queued", "processing"].includes(bulkJob?.status) || (bulkUploadMode === "paste" ? !bulkPasteText.trim() : !bulkUploadFile)}
                      >
                        <Upload className="h-4 w-4" />
                        {bulkUploadMode === "paste" ? "Queue pasted questions" : "Queue file upload"}
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-zinc-500">
                      {bulkUploadMode === "paste"
                        ? "Paste one question per line or a JSON array; blank lines are ignored. Uploads run in the background, with a maximum of 500 questions and 5 MB."
                        : "CSV needs a question_text header. JSON may be an array of strings or objects with question_text. Uploads run in the background, with a maximum of 500 questions and 5 MB."}
                    </p>
                  </form>
                )}

                <div className="space-y-3">
                  {selectedLevel.questions.length ? selectedLevel.questions.map((question, index) => (
                    <article key={question.id} className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="shrink-0 text-sm font-bold text-zinc-500">{index + 1}.</span>
                          <p className="whitespace-pre-wrap text-sm leading-6">{question.question_text}</p>
                        </div>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(question)}
                            disabled={working}
                            aria-label="Delete question"
                            className="shrink-0 rounded-md p-1.5 text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:text-rose-300 dark:hover:bg-rose-950"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </article>
                  )) : (
                    <p className="rounded-xl border border-dashed border-zinc-300 p-5 text-center text-sm text-zinc-500 dark:border-zinc-700">
                      No approved questions here yet.
                    </p>
                  )}
                </div>

                <form ref={questionFormRef} onSubmit={handleSubmitQuestion} className="mt-5 scroll-mt-24 border-t border-zinc-200 pt-5 dark:border-zinc-800">
                  <label htmlFor="faq-question" className="text-sm font-bold">Submit a question for review</label>
                  <textarea
                    id="faq-question"
                    value={questionDraft}
                    onChange={(event) => setQuestionDraft(event.target.value)}
                    maxLength={5000}
                    rows={3}
                    placeholder="Write your question…"
                    className="mt-2 w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-900"
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-zinc-500">Questions are visible to everyone after admin approval.</p>
                    <button className={buttonClass} type="submit" disabled={working || !questionDraft.trim()}>
                      <Send className="h-4 w-4" /> Submit question
                    </button>
                  </div>
                </form>
              </section>
            ) : selectedCard ? (
              <section className="mb-6">
                <div className={`${panelClass} mb-4 flex flex-wrap items-center justify-between gap-3`}>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => setSelectedCardId(null)} className={quietButtonClass}>
                      <ChevronLeft className="h-4 w-4" /> All cards
                    </button>
                    <h2 className="text-lg font-black">{selectedCard.title}</h2>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-2">
                      <button type="button" className={quietButtonClass} onClick={() => handleRenameCard(selectedCard)} disabled={working}>Rename</button>
                      <button type="button" className={`${quietButtonClass} text-rose-700 dark:text-rose-300`} onClick={() => handleDeleteCard(selectedCard)} disabled={working}>
                        <Trash2 className="h-4 w-4" /> Delete card
                      </button>
                    </div>
                  )}
                </div>
                {isAdmin && (
                  <form onSubmit={handleCreateLevel} className={`${panelClass} mb-4 flex flex-wrap items-end gap-3`}>
                    <label className="min-w-[220px] flex-1 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      Add a level to {selectedCard.title}
                      <input
                        value={newLevelTitle}
                        onChange={(event) => setNewLevelTitle(event.target.value)}
                        maxLength={120}
                        placeholder="e.g. C Programming"
                        className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-900"
                      />
                    </label>
                    <button className={buttonClass} type="submit" disabled={working || !newLevelTitle.trim()}>
                      <Plus className="h-4 w-4" /> Create level
                    </button>
                  </form>
                )}
                {selectedCard.levels.length ? (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {selectedCard.levels.map((level) => (
                      <button
                        type="button"
                        key={level.id}
                        onClick={() => setSelectedLevelId(level.id)}
                        className={`${panelClass} flex min-h-28 items-center justify-between text-left transition hover:-translate-y-0.5 hover:border-blue-400`}
                      >
                        <span>
                          <span className="flex items-center gap-2 text-base font-black"><Layers3 className="h-4 w-4 text-blue-600" />{level.title}</span>
                          <span className="mt-2 block text-xs text-zinc-500">{level.questions.length} approved questions</span>
                        </span>
                        <ChevronRight className="h-4 w-4 text-zinc-400" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className={`${panelClass} py-10 text-center text-sm text-zinc-500`}>No levels created yet.</div>
                )}
              </section>
            ) : cards.length ? (
              <section className="mb-6">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-lg font-black">Browse topics</h2>
                  <span className="text-xs font-semibold text-zinc-500">{cards.length} cards</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {cards.map((card) => (
                    <button
                      type="button"
                      key={card.id}
                      onClick={() => setSelectedCardId(card.id)}
                      className={`${panelClass} flex min-h-32 items-center justify-between text-left transition hover:-translate-y-0.5 hover:border-blue-400`}
                    >
                      <span>
                        <span className="block text-lg font-black">{card.title}</span>
                        <span className="mt-2 block text-xs text-zinc-500">{card.levels.length} levels</span>
                      </span>
                      <ChevronRight className="h-5 w-5 text-blue-600" />
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              <div className={`${panelClass} mb-6 py-12 text-center text-sm text-zinc-500`}>
                No FAQ topic cards have been created yet.
              </div>
            )}

            {submissions.length > 0 && (
              <section className="mb-6">
                <h2 className="mb-3 text-lg font-black">Your submissions</h2>
                <div className="space-y-2">
                  {submissions.map((submission) => (
                    <article key={submission.id} className={`${panelClass} flex flex-wrap items-start justify-between gap-3`}>
                      <p className="min-w-0 flex-1 whitespace-pre-wrap text-sm">{submission.question_text}</p>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-black uppercase ${statusClass(submission.status)}`}>
                        {submission.status}
                      </span>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {isAdmin && (
              <section className="mt-8 border-t border-zinc-200 pt-6 dark:border-zinc-800">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-black">Question moderation</h2>
                    <p className="mt-1 text-xs text-zinc-500">Edit a submission and approve it to publish the final version.</p>
                  </div>
                  <select
                    value={moderationFilter}
                    onChange={(event) => setModerationFilter(event.target.value)}
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold dark:border-zinc-700 dark:bg-zinc-900"
                    aria-label="Filter moderation questions"
                  >
                    <option value="pending">Pending</option>
                    <option value="published">Published</option>
                    <option value="rejected">Rejected</option>
                    <option value="">All statuses</option>
                  </select>
                </div>
                {moderationQuestions.length ? (
                  <div className="space-y-3">
                    {moderationQuestions.map((question) => (
                      <article key={question.id} className={panelClass}>
                        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-black">{question.card_title} / {question.level_title}</p>
                            <p className="mt-1 text-xs text-zinc-500">
                              Submitted by {question.author_email || question.author_uid}
                            </p>
                          </div>
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-black uppercase ${statusClass(question.status)}`}>
                            {question.status}
                          </span>
                        </div>
                        <textarea
                          value={reviewDrafts[question.id] ?? question.question_text}
                          onChange={(event) => updateReviewDraft(question.id, event.target.value)}
                          maxLength={5000}
                          rows={3}
                          aria-label={`Edit question ${question.id}`}
                          className="w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-900"
                        />
                        <div className="mt-3 flex flex-wrap justify-end gap-2">
                          {question.status !== "rejected" && (
                            <button type="button" className={quietButtonClass} onClick={() => handleReview(question, "reject")} disabled={working}>
                              <X className="h-4 w-4" /> Reject
                            </button>
                          )}
                          <button type="button" className={buttonClass} onClick={() => handleReview(question, "approve")} disabled={working || !(reviewDrafts[question.id] ?? question.question_text).trim()}>
                            <Check className="h-4 w-4" /> Approve &amp; publish
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(question)}
                            disabled={working}
                            aria-label="Delete question"
                            className="rounded-lg border border-rose-300 px-3 py-2 text-rose-700 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className={`${panelClass} py-10 text-center text-sm text-zinc-500`}>
                    No {moderationFilter || ""} submissions to review.
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
