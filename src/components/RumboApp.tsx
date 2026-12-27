"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Compass,
  Download,
  Globe,
  Layers,
  Moon,
  Scale,
  Search,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react";
import {
  CAREER_MAP,
  CAREERS,
  DIMENSION_CODES,
  DIMENSION_MAP,
  QUESTIONS,
} from "@/data/vocational-data";
import { getCopy } from "@/lib/i18n";
import type {
  AssessmentResultPayload,
  EducationLevel,
  Locale,
} from "@/lib/types";
import { RiasecRadarChart } from "@/components/RiasecRadarChart";

type View = "home" | "test" | "results" | "catalog" | "compare";

const STORAGE_ANSWERS = "rumboia_answers_v1";
const STORAGE_RESULT = "rumboia_result_v1";
const STORAGE_FAVS = "rumboia_favorites_v1";
const STORAGE_COMPARE = "rumboia_compare_v1";
const STORAGE_THEME = "rumboia_theme_v1";
const STORAGE_LOCALE = "rumboia_locale_v1";

export function RumboApp() {
  const [view, setView] = useState<View>("home");
  const [locale, setLocale] = useState<Locale>("es");
  const [dark, setDark] = useState(false);

  // Test state
  const [section, setSection] = useState(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [sectionError, setSectionError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Results & user selections
  const [result, setResult] = useState<AssessmentResultPayload | null>(null);
  const [overlaySlug, setOverlaySlug] = useState<string>("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Catalog filters
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<"all" | EducationLevel>("all");

  const t = getCopy(locale);

  // Hydrate persisted state
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(STORAGE_THEME);
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const isDark = savedTheme ? savedTheme === "dark" : prefersDark;
      setDark(isDark);
      document.documentElement.classList.toggle("dark", isDark);

      const savedLocale = localStorage.getItem(STORAGE_LOCALE);
      if (savedLocale === "es" || savedLocale === "en") setLocale(savedLocale);

      const a = localStorage.getItem(STORAGE_ANSWERS);
      if (a) setAnswers(JSON.parse(a));

      const r = localStorage.getItem(STORAGE_RESULT);
      if (r) {
        const parsed = JSON.parse(r) as AssessmentResultPayload;
        setResult(parsed);
        setOverlaySlug(parsed.topCareers[0]?.slug || "");
      }

      const f = localStorage.getItem(STORAGE_FAVS);
      if (f) setFavorites(JSON.parse(f));

      const c = localStorage.getItem(STORAGE_COMPARE);
      if (c) setCompareSlugs(JSON.parse(c));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem(STORAGE_THEME, next ? "dark" : "light");
  };

  const toggleLocale = () => {
    const next: Locale = locale === "es" ? "en" : "es";
    setLocale(next);
    localStorage.setItem(STORAGE_LOCALE, next);
  };

  const sectionQuestions = useMemo(
    () => QUESTIONS.filter((q) => q.sectionNumber === section),
    [section]
  );

  const answeredCount = Object.keys(answers).length;
  const progressPct = Math.round((answeredCount / QUESTIONS.length) * 100);

  const setAnswer = (questionId: string, value: number) => {
    const updated = { ...answers, [questionId]: value };
    setAnswers(updated);
    setSectionError(false);
    localStorage.setItem(STORAGE_ANSWERS, JSON.stringify(updated));
  };

  const handleNextSection = async () => {
    const allAnswered = sectionQuestions.every((q) => typeof answers[q.id] === "number");
    if (!allAnswered) {
      setSectionError(true);
      return;
    }

    if (section < 6) {
      setSection(section + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        answers: QUESTIONS.map((q) => ({
          questionId: q.id,
          value: answers[q.id] ?? 3,
        })),
      };
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Evaluation failed");
      const data = (await res.json()) as AssessmentResultPayload;
      setResult(data);
      setOverlaySlug(data.topCareers[0]?.slug || "");
      localStorage.setItem(STORAGE_RESULT, JSON.stringify(data));
      setView("results");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleFavorite = (slug: string) => {
    const updated = favorites.includes(slug)
      ? favorites.filter((s) => s !== slug)
      : [...favorites, slug];
    setFavorites(updated);
    localStorage.setItem(STORAGE_FAVS, JSON.stringify(updated));
  };

  const toggleCompare = (slug: string) => {
    let updated: string[];
    if (compareSlugs.includes(slug)) {
      updated = compareSlugs.filter((s) => s !== slug);
    } else if (compareSlugs.length >= 3) {
      updated = [...compareSlugs.slice(1), slug];
    } else {
      updated = [...compareSlugs, slug];
    }
    setCompareSlugs(updated);
    localStorage.setItem(STORAGE_COMPARE, JSON.stringify(updated));
  };

  const handleDownloadPdf = async () => {
    if (!result) return;
    setDownloadingPdf(true);
    try {
      const res = await fetch("/api/report/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          result: {
            hollandCode: result.hollandCode,
            dimensionScores: result.dimensionScores,
          },
        }),
      });
      if (!res.ok) throw new Error("PDF generation failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rumboia-report-${result.hollandCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const filteredCareers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CAREERS.filter((c) => {
      const okLevel = levelFilter === "all" || c.level === levelFilter;
      const okQ =
        !q ||
        c.nameEs.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.areaEs.toLowerCase().includes(q) ||
        c.areaEn.toLowerCase().includes(q);
      return okLevel && okQ;
    });
  }, [search, levelFilter]);

  const levelLabel = (lvl: EducationLevel) =>
    lvl === "university"
      ? t.catalog.university
      : lvl === "technological"
        ? t.catalog.technological
        : t.catalog.technical;

  const demandLabel = (d: "high" | "medium" | "growing") =>
    d === "high"
      ? t.catalog.demandHigh
      : d === "growing"
        ? t.catalog.demandGrowing
        : t.catalog.demandMedium;

  return (
    <div className="vocational-bg flex min-h-screen flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            onClick={() => setView("home")}
            className="flex items-center gap-2 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold leading-tight text-slate-900 dark:text-white">
                {t.brand}
              </div>
              <div className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">
                {t.tagline}
              </div>
            </div>
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            {(
              [
                ["home", t.nav.home],
                ["test", t.nav.test],
                ["catalog", t.nav.catalog],
                ["compare", `${t.nav.compare}${compareSlugs.length ? ` (${compareSlugs.length})` : ""}`],
                ["results", t.nav.results],
              ] as Array<[View, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setView(key)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  view === key
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleLocale}
              aria-label="Toggle language"
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Globe className="h-3.5 w-3.5" />
              {locale.toUpperCase()}
            </button>
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="flex gap-1 overflow-x-auto border-t border-slate-200/70 px-3 py-2 md:hidden dark:border-slate-800">
          {(
            [
              ["home", t.nav.home],
              ["test", t.nav.test],
              ["catalog", t.nav.catalog],
              ["compare", t.nav.compare],
              ["results", t.nav.results],
            ] as Array<[View, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setView(key)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                view === key
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {view === "home" && (
          <section className="space-y-12 py-6">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                {t.hero.badge}
              </span>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
                {t.hero.title}
              </h1>
              <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
                {t.hero.subtitle}
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <button
                  onClick={() => setView("test")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-indigo-700"
                >
                  {t.hero.ctaStart}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setView("catalog")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Layers className="h-4 w-4" />
                  {t.hero.ctaExplore}
                </button>
              </div>
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                {t.hero.disclaimer}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {[
                { icon: Compass, title: t.features.f1Title, desc: t.features.f1Desc },
                { icon: Sparkles, title: t.features.f2Title, desc: t.features.f2Desc },
                { icon: Download, title: t.features.f3Title, desc: t.features.f3Desc },
              ].map((f, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-slate-200 bg-white/90 p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/80"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{f.desc}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {view === "test" && (
          <section className="mx-auto max-w-3xl space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    {t.test.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.test.savedHint}
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  {t.test.sectionLabel} {section} {t.test.of} 6
                </span>
              </div>

              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                  <span>{t.test.progress}</span>
                  <span>
                    {answeredCount}/{QUESTIONS.length} ({progressPct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {sectionQuestions.map((q) => {
                const selected = answers[q.id];
                const dim = DIMENSION_MAP[q.dimensionCode];
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: dim.colorHex }}
                      />
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {q.dimensionCode} · {locale === "es" ? dim.nameEs : dim.nameEn}
                      </span>
                    </div>
                    <p className="text-base font-medium text-slate-900 dark:text-slate-100">
                      {locale === "es" ? q.textEs : q.textEn}
                    </p>
                    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-5">
                      {[1, 2, 3, 4, 5].map((val) => (
                        <button
                          key={val}
                          onClick={() => setAnswer(q.id, val)}
                          className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                            selected === val
                              ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          }`}
                        >
                          {t.test.likert[val - 1]}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {sectionError && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
                {t.test.incompleteMsg}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setSection(Math.max(1, section - 1))}
                disabled={section === 1}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ArrowLeft className="h-4 w-4" />
                {t.test.prev}
              </button>
              <button
                onClick={handleNextSection}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting
                  ? t.test.calculating
                  : section < 6
                    ? t.test.next
                    : t.test.finish}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}

        {view === "results" && (
          <section className="space-y-8">
            {!result ? (
              <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <Compass className="mx-auto h-10 w-10 text-indigo-500" />
                <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
                  {t.results.noResultsTitle}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  {t.results.noResultsDesc}
                </p>
                <button
                  onClick={() => setView("test")}
                  className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  {t.results.goTest}
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {t.results.codeLabel}: {result.hollandCode}
                    </div>
                    <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                      {t.results.title}
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                      {locale === "es" ? result.aiNarrativeEs : result.aiNarrativeEn}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={handleDownloadPdf}
                      disabled={downloadingPdf}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                    >
                      <Download className="h-4 w-4" />
                      {downloadingPdf ? t.results.downloading : t.results.downloadPdf}
                    </button>
                    <button
                      onClick={() => {
                        setSection(1);
                        setView("test");
                      }}
                      className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {t.results.retake}
                    </button>
                  </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  {/* Radar Chart */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {t.results.radarTitle}
                      </h3>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                          {t.results.compareOverlay}
                        </span>
                        <select
                          value={overlaySlug}
                          onChange={(e) => setOverlaySlug(e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <option value="">—</option>
                          {result.topCareers.map((rec) => {
                            const c = CAREER_MAP[rec.slug];
                            if (!c) return null;
                            return (
                              <option key={c.slug} value={c.slug}>
                                {locale === "es" ? c.nameEs : c.nameEn}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </div>
                    <RiasecRadarChart
                      scores={result.dimensionScores}
                      overlayCareer={overlaySlug ? CAREER_MAP[overlaySlug] : null}
                      locale={locale}
                      dark={dark}
                      userLabel={t.results.you}
                    />
                  </div>

                  {/* Dimension Breakdown */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
                      RIASEC
                    </h3>
                    <div className="space-y-4">
                      {DIMENSION_CODES.map((code) => {
                        const dim = DIMENSION_MAP[code];
                        const val = result.dimensionScores[code] ?? 0;
                        return (
                          <div key={code}>
                            <div className="mb-1 flex justify-between text-sm">
                              <span className="font-semibold text-slate-800 dark:text-slate-200">
                                {code} · {locale === "es" ? dim.nameEs : dim.nameEn}
                              </span>
                              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                                {val.toFixed(1)}%
                              </span>
                            </div>
                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${val}%`,
                                  backgroundColor: dim.colorHex,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Top 5 Careers */}
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                    {t.results.topCareers}
                  </h3>
                  <div className="grid gap-4">
                    {result.topCareers.map((rec, idx) => {
                      const career = CAREER_MAP[rec.slug];
                      if (!career) return null;
                      const isFav = favorites.includes(career.slug);
                      const inCmp = compareSlugs.includes(career.slug);
                      return (
                        <div
                          key={career.slug}
                          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                                  {idx + 1}
                                </span>
                                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                                  {locale === "es" ? career.nameEs : career.nameEn}
                                </h4>
                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                  {rec.affinity.toFixed(1)}% {t.results.affinity}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {levelLabel(career.level)} ·{" "}
                                {locale === "es" ? career.areaEs : career.areaEn} ·{" "}
                                {career.durationSemesters} {t.catalog.semesters}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => toggleFavorite(career.slug)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                              >
                                {isFav ? (
                                  <BookmarkCheck className="h-3.5 w-3.5 text-indigo-600" />
                                ) : (
                                  <Bookmark className="h-3.5 w-3.5" />
                                )}
                                {isFav ? t.results.savedFav : t.results.saveFav}
                              </button>
                              <button
                                onClick={() => toggleCompare(career.slug)}
                                className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                                  inCmp
                                    ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                    : "border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                }`}
                              >
                                <Scale className="h-3.5 w-3.5" />
                                {inCmp ? t.results.inCompare : t.results.addCompare}
                              </button>
                            </div>
                          </div>
                          <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                            <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                              {t.results.whyFits}:{" "}
                            </span>
                            {locale === "es" ? rec.explanationEs : rec.explanationEn}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {view === "catalog" && (
          <section className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                {t.catalog.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {t.catalog.subtitle}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.catalog.searchPlaceholder}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-4 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as "all" | EducationLevel)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="all">{t.catalog.allLevels}</option>
                <option value="university">{t.catalog.university}</option>
                <option value="technological">{t.catalog.technological}</option>
                <option value="technical">{t.catalog.technical}</option>
              </select>
            </div>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredCareers.map((c) => {
                const inCmp = compareSlugs.includes(c.slug);
                return (
                  <div
                    key={c.slug}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          {levelLabel(c.level)}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {c.durationSemesters} {t.catalog.semesters}
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                        {locale === "es" ? c.nameEs : c.nameEn}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {locale === "es" ? c.areaEs : c.areaEn} · {t.catalog.demand}:{" "}
                        {demandLabel(c.demandLevel)}
                      </p>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                        {locale === "es" ? c.descriptionEs : c.descriptionEn}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1">
                        {(locale === "es" ? c.subjectsEs : c.subjectsEn)
                          .slice(0, 3)
                          .map((subj) => (
                            <span
                              key={subj}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                            >
                              {subj}
                            </span>
                          ))}
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                      <button
                        onClick={() => toggleCompare(c.slug)}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          inCmp
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                        }`}
                      >
                        {inCmp ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Scale className="h-3.5 w-3.5" />
                        )}
                        {inCmp ? t.catalog.comparing : t.catalog.compare}
                      </button>
                      <button
                        onClick={() => toggleFavorite(c.slug)}
                        className="text-slate-500 hover:text-indigo-600 dark:text-slate-400"
                        aria-label="Favorite"
                      >
                        {favorites.includes(c.slug) ? (
                          <BookmarkCheck className="h-4 w-4 text-indigo-600" />
                        ) : (
                          <Bookmark className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {filteredCareers.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-500">{t.catalog.empty}</p>
            )}
          </section>
        )}

        {view === "compare" && (
          <section className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                {t.compare.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {t.compare.subtitle}
              </p>
            </div>

            {compareSlugs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
                <Scale className="mx-auto h-10 w-10 text-indigo-500" />
                <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                  {t.compare.emptyTitle}
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {t.compare.emptyDesc}
                </p>
                <button
                  onClick={() => setView("catalog")}
                  className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
                >
                  {t.nav.catalog}
                </button>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {compareSlugs.map((slug) => {
                  const c = CAREER_MAP[slug];
                  if (!c) return null;
                  const topDims = [...DIMENSION_CODES]
                    .sort((a, b) => c.weights[b] - c.weights[a])
                    .slice(0, 3);
                  return (
                    <div
                      key={c.slug}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                          {locale === "es" ? c.nameEs : c.nameEn}
                        </h3>
                        <button
                          onClick={() => toggleCompare(c.slug)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950"
                          title={t.compare.remove}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <dl className="mt-4 space-y-3 text-sm">
                        <div>
                          <dt className="text-xs font-semibold uppercase text-slate-500">
                            {t.compare.level}
                          </dt>
                          <dd className="text-slate-800 dark:text-slate-200">
                            {levelLabel(c.level)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold uppercase text-slate-500">
                            {t.compare.duration}
                          </dt>
                          <dd className="text-slate-800 dark:text-slate-200">
                            {c.durationSemesters} {t.catalog.semesters}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold uppercase text-slate-500">
                            {t.compare.demand}
                          </dt>
                          <dd className="text-slate-800 dark:text-slate-200">
                            {demandLabel(c.demandLevel)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold uppercase text-slate-500">
                            {t.compare.topDims}
                          </dt>
                          <dd className="mt-1 flex flex-wrap gap-1.5">
                            {topDims.map((d) => (
                              <span
                                key={d}
                                className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                                style={{ backgroundColor: DIMENSION_MAP[d].colorHex }}
                              >
                                {d} · {Math.round(c.weights[d] * 100)}%
                              </span>
                            ))}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold uppercase text-slate-500">
                            {t.compare.subjects}
                          </dt>
                          <dd className="text-slate-700 dark:text-slate-300">
                            {(locale === "es" ? c.subjectsEs : c.subjectsEn).join(", ")}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-semibold uppercase text-slate-500">
                            {t.compare.skills}
                          </dt>
                          <dd className="text-slate-700 dark:text-slate-300">
                            {(locale === "es" ? c.skillsEs : c.skillsEn).join(", ")}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white/80 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-400">
        <div className="mx-auto max-w-6xl px-4">
          <p className="font-medium">{t.footer.rights}</p>
          <p className="mt-1">{t.footer.note}</p>
        </div>
      </footer>
    </div>
  );
}
