import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { GraduationCap, MapPin, User, Loader2, X, ChevronRight, ChevronLeft, Calculator, Sparkles, Trophy } from "lucide-react";
import api from "@/api/axios.js";
import { fetchInternalMarkConversion } from "@/api/gradioRewardPoints.js";
import InternalMarksConversionModal from "@/components/modals/InternalMarksConversionModal.jsx";
import RankModal from "@/components/modals/RankModal.jsx";

const Meta = (props) => {
  const Icon = props.icon;
  return (
    <div className="flex items-start gap-2">
      <Icon
        className="mt-px h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-500"
        strokeWidth={1.6}
      />
      <span className="text-[12px] leading-snug text-slate-600 dark:text-slate-400">
        {props.children}
      </span>
    </div>
  );
};

const extractErrorMessage = (err, fallback = "An error occurred.") => {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  const dataErr = err?.response?.data?.error;
  if (typeof dataErr === "string") return dataErr;
  if (dataErr && typeof dataErr === "object") {
    if (typeof dataErr.message === "string") return dataErr.message;
    if (typeof dataErr.details === "string") return dataErr.details;
    try {
      return JSON.stringify(dataErr);
    } catch {}
  }
  const dataMsg = err?.response?.data?.message;
  if (typeof dataMsg === "string") return dataMsg;
  if (typeof err.message === "string") return err.message;
  return fallback;
};

export default function RpCard({ student }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [points, setPoints] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pointsCache = React.useRef(new Map());

  // Internal marks conversion state
  const [internalModalOpen, setInternalModalOpen] = useState(false);
  const [internalLoading, setInternalLoading] = useState(false);
  const [internalError, setInternalError] = useState("");
  const [internalData, setInternalData] = useState(null);
  const internalCache = React.useRef(new Map());

  // Rank state
  const [rankModalOpen, setRankModalOpen] = useState(false);
  const [rankLoading, setRankLoading] = useState(false);
  const [rankError, setRankError] = useState("");
  const [rankData, setRankData] = useState(null);
  const rankCache = React.useRef(new Map());

  const { data: averages = {}, isFetching: isAveragesLoading } = useQuery({
    queryKey: ["rp-averages"],
    queryFn: async () => {
      const res = await api.get("/averages");
      return res?.data?.averages || {};
    },
    enabled: open && Boolean(student),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  if (!student) return null;

  const rollNo = String(student.roll_no || "").trim();

  const parseNumeric = (value) => {
    if (typeof value === "number") return value;
    if (value == null) return Number.NaN;
    const normalized = String(value).replace(/,/g, "").trim();
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
  };

  const studentPoints = parseNumeric(student?.balance_points);

  const resolveYearKey = (year) => {
    const value = String(year || "").trim().toLowerCase();
    if (value.startsWith("4") || value.startsWith("iv")) return "year_4";
    if (value.startsWith("3") || value.startsWith("iii")) return "year_3";
    if (value.startsWith("2") || value.startsWith("ii")) return "year_2";
    if (value.startsWith("1") || value.startsWith("i")) return "year_1";
    return "";
  };

  const yearKey = resolveYearKey(student.year);
  const yearAverage = yearKey ? parseNumeric(averages?.[yearKey]) : Number.NaN;
  const averageDelta = Number.isFinite(yearAverage) && Number.isFinite(studentPoints)
    ? Math.round(studentPoints - yearAverage)
    : null;

  let averageMessage = null;
  let averageTone = "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300";
  if (Number.isFinite(yearAverage) && averageDelta !== null) {
    if (averageDelta > 0) {
      averageMessage = `You are ${averageDelta} points higher than average.`;
      averageTone = "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300";
    } else if (averageDelta < 0) {
      averageMessage = `You are ${Math.abs(averageDelta)} points below average.`;
      averageTone = "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300";
    } else {
      averageMessage = "You are exactly at the year average.";
      averageTone = "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300";
    }
  }
  const fetchPoints = async (pageArg = 1) => {
    const pageNumber = typeof pageArg === "number" ? pageArg : 1;
    setOpen(true);
    setLoading(true);
    setError("");
    setPoints([]);
    const cacheKey = `${rollNo}_${pageNumber}`;
    if (pointsCache.current.has(cacheKey)) {
      const cached = pointsCache.current.get(cacheKey);
      setPoints(cached.data);
      setTotalCount(cached.total);
      setCurrentPage(pageNumber);
      setLoading(false);
      return;
    }

    try {
      const res = await api.get("/rewards", {
        params: {
          roll_no: rollNo,
          page: pageNumber,
          limit: 10,
        },
      });
      const d = res?.data;
      let data = [];
      let total = 0;
      if (d && typeof d === "object" && !Array.isArray(d)) {
        data = Array.isArray(d.data) ? d.data : [];
        total = typeof d.total === "number" ? d.total : data.length;
      } else {
        data = Array.isArray(d) ? d : [];
        total = data.length;
      }

      // Store in cache
      pointsCache.current.set(cacheKey, { data, total });
      setPoints(data);
      setTotalCount(total);
      setCurrentPage(pageNumber);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load points."));
    } finally {
      setLoading(false);
    }
  };

  const fetchInternalMarks = async (forceRefresh = false) => {
    setInternalModalOpen(true);
    setInternalError("");

    if (!forceRefresh && internalCache.current.has(rollNo)) {
      const cached = internalCache.current.get(rollNo);
      if (cached && Array.isArray(cached.subjects) && cached.subjects.length > 0) {
        setInternalData(cached);
        setInternalLoading(false);
        return;
      }
    }

    setInternalLoading(true);
    try {
      const parsedData = await fetchInternalMarkConversion(rollNo, forceRefresh);
      if (parsedData && Array.isArray(parsedData.subjects) && parsedData.subjects.length > 0) {
        internalCache.current.set(rollNo, parsedData);
      }
      setInternalData(parsedData);
    } catch (err) {
      setInternalError(
        extractErrorMessage(err, "Failed to fetch internal mark conversion. Please try again.")
      );
    } finally {
      setInternalLoading(false);
    }
  };

  const fetchRank = async (forceRefresh = false) => {
    setRankModalOpen(true);
    setRankError("");

    if (!forceRefresh && rankCache.current.has(rollNo)) {
      setRankData(rankCache.current.get(rollNo));
      setRankLoading(false);
      return;
    }

    setRankLoading(true);
    try {
      const res = await api.get("/rank", {
        params: {
          roll_no: rollNo,
          refresh: forceRefresh ? "true" : undefined,
        },
      });
      const data = res?.data;
      rankCache.current.set(rollNo, data);
      setRankData(data);
    } catch (err) {
      setRankError(
        extractErrorMessage(err, "Failed to calculate student rank. Please try again.")
      );
    } finally {
      setRankLoading(false);
    }
  };

  return (
    <>
      {/* Card */}
      <article className="
        group flex flex-col overflow-hidden rounded-2xl
        bg-white border border-zinc-900 shadow-[3px_3px_0px_#18181b]
        dark:bg-[#111827] dark:border-white dark:shadow-[3px_3px_0px_#ffffff]
        transition-all duration-200
        hover:-translate-x-0.5 hover:-translate-y-0.5
        hover:shadow-[5px_5px_0px_#18181b] dark:hover:shadow-[5px_5px_0px_#ffffff]
      ">
        <div className="flex flex-col gap-4 p-5">

          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-sm sm:text-base font-black text-zinc-900 dark:text-white leading-tight">
                {student.student_name}
              </h3>
              <p className="mt-0.5 font-mono text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                {rollNo}
              </p>
            </div>
            <span className="shrink-0 rounded-md border border-zinc-900 bg-blue-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-blue-900 dark:border-white dark:bg-blue-900/60 dark:text-blue-100 shadow-[1px_1px_0px_#18181b] dark:shadow-[1px_1px_0px_#ffffff]">
              {student.tab}
            </span>
          </div>

          <div className="border-t border-zinc-200 dark:border-zinc-800" />

          {/* Meta */}
          <div className="space-y-2">
            <Meta icon={GraduationCap}>{student.year} Year&nbsp;&bull;&nbsp;{student.course_code}</Meta>
            <Meta icon={MapPin}>{student.department}</Meta>
            <Meta icon={User}>Mentor: {student.mentor_name}</Meta>
          </div>

          {/* Points */}
          <div className="grid grid-cols-3 divide-x divide-zinc-900 rounded-xl bg-blue-50/50 border border-zinc-900 dark:divide-white dark:bg-zinc-800/80 dark:border-white shadow-[2px_2px_0px_#18181b] dark:shadow-[2px_2px_0px_#ffffff]">
            {[
              { label: "Earned", value: student.cumulative_reward_points, color: "text-zinc-900 dark:text-white" },
              { label: "Balance", value: student.balance_points, color: "text-amber-500 dark:text-amber-400" },
              { label: "Redeemed", value: student.redeemed_points, color: "text-emerald-600 dark:text-emerald-400" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex flex-col items-center gap-1 py-3">
                <span className="text-[9px] font-black uppercase tracking-widest text-zinc-600 dark:text-zinc-400">
                  {label}
                </span>
                <span className={`text-sm font-black tabular-nums ${color}`}>{value}</span>
              </div>
            ))}
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={() => fetchRank()}
              className="
                flex w-full items-center justify-between
                rounded-xl border border-zinc-900 bg-amber-500/10 dark:border-white dark:bg-amber-950/40
                px-4 py-2.5 text-[12px] font-black text-amber-900 dark:text-amber-300
                shadow-[2px_2px_0px_#18181b] dark:shadow-[2px_2px_0px_#ffffff]
                hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5
                transition-all cursor-pointer
              "
            >
              <div className="flex items-center gap-2">
                <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>View rank</span>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={() => fetchPoints(1)}
              className="
                flex w-full items-center justify-between
                rounded-xl border border-zinc-900 bg-blue-600 dark:border-white
                px-4 py-2.5 text-[12px] font-black text-white
                shadow-[2px_2px_0px_#18181b] dark:shadow-[2px_2px_0px_#ffffff]
                hover:bg-blue-700 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5
                transition-all cursor-pointer
              "
            >
              <span>View detailed points</span>
              <ChevronRight className="h-3.5 w-3.5 text-white" strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={() => fetchInternalMarks()}
              className="
                flex w-full items-center justify-between
                rounded-xl border border-zinc-900 bg-indigo-50/90 dark:border-white dark:bg-indigo-950/40
                px-4 py-2.5 text-[12px] font-black text-indigo-900 dark:text-indigo-300
                shadow-[2px_2px_0px_#18181b] dark:shadow-[2px_2px_0px_#ffffff]
                hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5
                transition-all cursor-pointer
              "
            >
              <div className="flex items-center gap-2">
                <Calculator className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>View internal mark conversion</span>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={2} />
            </button>
          </div>
        </div>
      </article>

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-900/70 p-0 sm:p-6 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="
              w-full sm:max-w-3xl rounded-t-2xl sm:rounded-2xl
              bg-white border border-zinc-900 dark:bg-[#111827] dark:border-white
              shadow-[5px_5px_0px_#18181b] dark:shadow-[5px_5px_0px_#ffffff]
              max-h-[92dvh] sm:max-h-[80vh] flex flex-col overflow-hidden
            "
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-zinc-900 dark:border-white px-5 py-4 shrink-0 bg-blue-50/50 dark:bg-zinc-800/50">
              <div className="min-w-0">
                <p className="text-sm font-black text-zinc-900 dark:text-white">Reward points breakdown</p>
                <p className="mt-0.5 text-xs font-bold text-zinc-500 dark:text-zinc-400 truncate">
                  {student.student_name}&nbsp;&bull;&nbsp;{rollNo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-zinc-900 dark:border-white p-1.5 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal body */}
            <div className="overflow-auto flex-1 p-5">
              {loading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-xs">Fetching points…</span>
                </div>
              ) : error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
                  {typeof error === "string" ? error : error?.message || error?.details || JSON.stringify(error)}
                </div>
              ) : points.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-20 text-slate-500 dark:text-slate-600">
                  <span className="text-3xl font-light">—</span>
                  <span className="text-xs">No records found for this roll number.</span>
                </div>
              ) : (
                <>
                  {yearKey && (
                    <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${averageTone}`}>
                      {isAveragesLoading ? (
                        <span className="inline-flex items-center gap-2 text-xs font-medium">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Checking year average...
                        </span>
                      ) : averageMessage ? (
                        <>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] opacity-70">
                            Year average
                          </p>
                          <p className="mt-1 font-medium">{averageMessage}</p>
                        </>
                      ) : (
                        <p className="text-xs font-medium">Year average is not available.</p>
                      )}
                    </div>
                  )}

                  {/* Mobile cards */}
                  <div className="space-y-2 sm:hidden">
                    {points.map((e, i) => (
                      <div
                        key={`${e?.date}-${e?.activity_name}-${i}`}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <span className="text-[12px] font-medium text-slate-800 dark:text-slate-200 leading-snug flex-1">
                            {e?.activity_name || "—"}
                          </span>
                          <span
                            className={`shrink-0 text-sm font-semibold tabular-nums ${e?.type === "negative"
                              ? "text-red-400"
                              : "text-emerald-400"
                              }`}
                          >
                            {e?.type === "negative" ? "-" : "+"}
                            {e?.reward_points || "0"}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {e?.activity_type && (
                            <span className="rounded-full bg-slate-100 px-2 py-px text-[10px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                              {e.activity_type}
                            </span>
                          )}
                          {e?.date && (
                            <span className="text-[10px] text-slate-500">{e.date}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden sm:block rounded-xl border border-zinc-900 dark:border-white overflow-hidden shadow-[2px_2px_0px_#18181b] dark:shadow-[2px_2px_0px_#ffffff]">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-blue-50/70 border-b border-zinc-900 dark:bg-zinc-800/80 dark:border-white">
                          {["Date", "Activity type", "Activity name", "Points"].map((h) => (
                            <th key={h} className="px-4 py-3 text-[10px] font-black uppercase tracking-wider text-zinc-900 dark:text-white last:text-right">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                        {points.map((e, i) => (
                          <tr key={`${e?.date}-${e?.activity_name}-${i}`} className="text-zinc-700 dark:text-zinc-300 hover:bg-blue-50/30 dark:hover:bg-zinc-800/40 transition-colors">
                            <td className="px-4 py-3 whitespace-nowrap text-zinc-500 font-semibold">{e?.date || "—"}</td>
                            <td className="px-4 py-3 whitespace-nowrap font-bold text-zinc-800 dark:text-zinc-200">{e?.activity_type || "—"}</td>
                            <td className="px-4 py-3 font-semibold text-zinc-800 dark:text-zinc-200">{e?.activity_name || "—"}</td>
                            <td
                              className={`px-4 py-3 text-right font-black tabular-nums ${e?.type === "negative"
                                ? "text-red-500"
                                : "text-emerald-600 dark:text-emerald-400"
                                }`}
                            >
                              {e?.type === "negative" ? "-" : "+"}
                              {e?.reward_points || "0"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            {/* Pagination Footer */}
            {!loading && !error && points.length > 0 && totalCount > 10 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-zinc-900 dark:border-white px-5 py-4 bg-zinc-50 dark:bg-[#111827] shrink-0">
                <div className="text-[12px] font-bold text-zinc-600 dark:text-zinc-400">
                  Showing <span className="font-black text-zinc-900 dark:text-white">{(currentPage - 1) * 10 + 1}</span> to{" "}
                  <span className="font-black text-zinc-900 dark:text-white">{Math.min(currentPage * 10, totalCount)}</span> of{" "}
                  <span className="font-black text-zinc-900 dark:text-white">{totalCount}</span> entries
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => fetchPoints(currentPage - 1)}
                    className="
                      inline-flex items-center gap-1 px-3 py-1.5 rounded-lg
                      border border-zinc-900 dark:border-white bg-white dark:bg-zinc-800
                      text-[12px] font-black text-zinc-900 dark:text-white shadow-[1px_1px_0px_#18181b] dark:shadow-[1px_1px_0px_#ffffff]
                      transition-all hover:bg-blue-50/50
                      disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none
                     dark:hover:bg-zinc-700"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Prev</span>
                  </button>
                  <div className="px-3 py-1 text-[12px] font-bold text-zinc-600 dark:text-zinc-400">
                    Page <span className="text-zinc-900 dark:text-white font-black">{currentPage}</span> of{" "}
                    <span className="text-zinc-900 dark:text-white font-black">{Math.ceil(totalCount / 10)}</span>
                  </div>
                  <button
                    type="button"
                    disabled={currentPage * 10 >= totalCount}
                    onClick={() => fetchPoints(currentPage + 1)}
                    className="
                      inline-flex items-center gap-1 px-3 py-1.5 rounded-lg
                      border border-zinc-900 dark:border-white bg-white dark:bg-zinc-800
                      text-[12px] font-black text-zinc-900 dark:text-white shadow-[1px_1px_0px_#18181b] dark:shadow-[1px_1px_0px_#ffffff]
                      transition-all hover:bg-blue-50/50
                      disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none
                     dark:hover:bg-zinc-700"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Internal Marks Conversion Modal */}
      <InternalMarksConversionModal
        open={internalModalOpen}
        onClose={() => setInternalModalOpen(false)}
        student={student}
        data={internalData}
        loading={internalLoading}
        error={internalError}
        onRefresh={() => fetchInternalMarks(true)}
      />

      {/* Rank Modal */}
      <RankModal
        open={rankModalOpen}
        onClose={() => setRankModalOpen(false)}
        student={student}
        data={rankData}
        loading={rankLoading}
        error={rankError}
        onRefresh={() => fetchRank(true)}
      />
    </>
  );
}