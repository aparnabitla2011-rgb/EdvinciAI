
"use client";

import { useEffect, useState, FormEvent } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "https://edvinciai.onrender.com/";

type Student = {
  student_id: number;
  student_name: string;
  email: string;
  preferred_language: string;
};

type Progress = {
  total_assessments: number;
  completed_assessments: number;
  in_progress_assessments: number;
  average_case_a_score: number;
  average_case_b_score: number;
  average_transfer_gap: number;
  average_overall_score: number;
};

const dashboardCards = [
  ["Learn", "Explore topics and study materials"],
  ["Assessments", "Test your concept understanding"],
  ["Assessment History", "Review your completed assessments"],
  ["My Progress", "Review your learning journey"],
];

export default function Home() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [student, setStudent] = useState<Student | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [active, setActive] = useState("Dashboard");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [language, setLanguage] = useState("English");

  const [progress, setProgress] = useState<Progress | null>(null);
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressError, setProgressError] = useState("");

  async function fetchProgress() {
  const token = sessionStorage.getItem("edvinci_token");

  if (!token) {
    setProgressError("Your session has expired. Please log in again.");
    return;
  }

  setProgressLoading(true);
  setProgressError("");

  try {
    const response = await fetch(`${API}/assessment/progress`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Failed to load progress.");
    }

    setProgress(data);
  } catch (err) {
    setProgressError(
      err instanceof Error
        ? err.message
        : "Unable to load your progress."
    );
  } finally {
    setProgressLoading(false);
  }
}

  useEffect(() => {
  let cancelled = false;

  async function checkAuth() {
    const token = sessionStorage.getItem("edvinci_token");

    if (!token) {
      if (!cancelled) {
        setStudent(null);
        setAuthChecking(false);
      }
      return;
    }

    try {
      const response = await fetch(`${API}/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Session expired");
      }

      const data: Student = await response.json();

      if (!cancelled) {
        setStudent(data);
      }
    } catch {
      sessionStorage.removeItem("edvinci_token");

      if (!cancelled) {
        setStudent(null);
      }
    } finally {
      if (!cancelled) {
        setAuthChecking(false);
      }
    }
  }

  checkAuth();

  return () => {
    cancelled = true;
  };
}, []);

  useEffect(() => {
    if (active === "My Progress" && student) {
      fetchProgress();
    }
  }, [active, student]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const endpoint =
        mode === "register" ? "/auth/register" : "/auth/login";

      const body =
        mode === "register"
          ? {
              student_name: name,
              email,
              password,
              preferred_language: language,
            }
          : {
              email,
              password,
            };

      const response = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Request failed");
      }

      if (mode === "register") {
        setMessage("Registration successful! Please log in.");
        setMode("login");
        setPassword("");
      } else {
        sessionStorage.setItem("edvinci_token", data.access_token);
        setStudent(data.student);
        setActive("Dashboard");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    sessionStorage.removeItem("edvinci_token");
    setStudent(null);
    setProgress(null);
    setActive("Dashboard");
    setPassword("");
  }

  function navigateTo(title: string) {
    if (title === "Learn") {
      window.location.href = "/learn";
    } else if (title === "Assessments") {
      window.location.href = "/assessments";
    } else if (title === "Assessment History") {
      window.location.href = "/assessment-history";
    } else {
      setActive(title);
    }
  }

  if (authChecking) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f7fb]">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-[#142544]">
          Edvinci <span className="text-cyan-600">AI</span>
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          Checking your session...
        </p>
      </div>
    </main>
  );
}

  if (!student) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f7fb] p-5">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl md:grid-cols-2">

          {/* Login branding panel */}
          <div className="hidden flex-col justify-between bg-[#142544] p-12 text-white md:flex">
            <div>
              <h1 className="text-3xl font-bold text-white">
                Edvinci <span className="text-cyan-400">AI</span>
              </h1>

              <p className="mt-3 text-sm text-slate-200">
                Learn it. Understand it. Apply it.
              </p>
            </div>

            <div>
              <h2 className="text-4xl font-bold leading-tight text-white">
                Go beyond memorizing.
                <span className="text-cyan-400">
                  {" "}Start understanding.
                </span>
              </h2>

              <p className="mt-5 leading-7 text-slate-200">
                Learn concepts, test your understanding and discover
                how well you apply knowledge in unfamiliar situations.
              </p>
            </div>

            <p className="text-xs text-slate-300">
              Your AI-powered learning companion.
            </p>
          </div>

          {/* Login form */}
          <div className="bg-white p-7 md:p-12">
            <h2 className="text-2xl font-bold text-[#111827]">
              {mode === "login" ? "Welcome back!" : "Create your account"}
            </h2>

            <p className="mt-2 text-sm text-[#374151]">
              {mode === "login"
                ? "Log in to continue learning."
                : "Join Edvinci AI and start learning."}
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              {mode === "register" && (
                <>
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#1f2937]">
                      Full name
                    </label>

                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white p-3 text-[#111827] placeholder:text-slate-500 outline-none focus:border-cyan-600"
                      placeholder="Enter your name"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#1f2937]">
                      Preferred language
                    </label>

                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white p-3 text-[#111827]"
                    >
                      <option>English</option>
                      <option>Hindi</option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#1f2937]">
                  Email address
                </label>

                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-[#111827] placeholder:text-slate-500 outline-none focus:border-cyan-600"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#1f2937]">
                  Password
                </label>

                <input
                  required
                  type="password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-[#111827] placeholder:text-slate-500 outline-none focus:border-cyan-600"
                  placeholder="Minimum 8 characters"
                />
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-800">
                  {error}
                </p>
              )}

              {message && (
                <p className="rounded-lg bg-green-50 p-3 text-sm font-medium text-green-800">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-cyan-700 p-3 font-semibold text-white hover:bg-cyan-800 disabled:opacity-50"
              >
                {loading
                  ? "Please wait..."
                  : mode === "login"
                    ? "Log In"
                    : "Create Account"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#374151]">
              {mode === "login"
                ? "Don't have an account?"
                : "Already have an account?"}

              <button
                type="button"
                onClick={() => {
                  setMode(mode === "login" ? "register" : "login");
                  setError("");
                  setMessage("");
                }}
                className="ml-2 font-bold text-cyan-800 hover:text-cyan-950"
              >
                {mode === "login" ? "Register" : "Log In"}
              </button>
            </p>
          </div>
        </div>
      </main>
    );
  }

  const menu = [
    "Dashboard",
    "Learn",
    "Assessments",
    "Assessment History",
    "My Progress",
  ];

  return (
    <main className="min-h-screen bg-[#f4f7fb] md:flex">

      {/* Sidebar */}
      <aside className="bg-[#142544] p-6 text-white md:min-h-screen md:w-64">
        <h1 className="text-2xl font-bold text-white">
          Edvinci <span className="text-cyan-400">AI</span>
        </h1>

        <nav className="mt-10 space-y-2">
          {menu.map((item) => (
            <button
              key={item}
              onClick={() => navigateTo(item)}
              className={`w-full rounded-xl p-3 text-left font-medium ${
                active === item
                  ? "bg-cyan-700 text-white"
                  : "text-slate-200 hover:bg-slate-800 hover:text-white"
              }`}
            >
              {item}
            </button>
          ))}
        </nav>

        <button
          onClick={logout}
          className="mt-12 w-full rounded-xl border border-slate-500 p-3 text-left text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-white"
        >
          Log out
        </button>
      </aside>

      {/* Main content */}
      <section className="flex-1 p-6 text-[#172033] md:p-10">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#475569]">
              Student workspace
            </p>

            <h2 className="mt-1 text-3xl font-bold text-[#111827]">
              {active === "Dashboard"
                ? `Welcome, ${student.student_name}!`
                : active}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3 text-sm font-medium text-[#1f2937] shadow-sm">
            {student.email}
          </div>
        </header>

        {active === "Dashboard" && (
          <>
            <div className="rounded-3xl bg-gradient-to-r from-[#172b50] to-[#176b83] p-8 text-white md:p-10">
              <p className="text-sm font-semibold text-cyan-200">
                YOUR AI LEARNING COMPANION
              </p>

              <h3 className="mt-4 max-w-xl text-3xl font-bold text-white">
                Don't just memorize concepts. Learn to apply them.
              </h3>

              <p className="mt-4 max-w-xl text-sm leading-6 text-slate-100">
                Learn from study materials, ask questions, test your
                understanding and improve your reasoning.
              </p>

              <button
                onClick={() => navigateTo("Learn")}
                className="mt-6 rounded-xl bg-white px-6 py-3 font-semibold text-[#173354] hover:bg-slate-100"
              >
                Start Learning →
              </button>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {dashboardCards.map(([title, description]) => (
                <button
                  key={title}
                  onClick={() => navigateTo(title)}
                  className="rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm hover:border-cyan-300 hover:shadow-md"
                >
                  <h3 className="font-bold text-[#111827]">
                    {title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#374151]">
                    {description}
                  </p>

                  <p className="mt-5 text-sm font-bold text-cyan-800">
                    Explore →
                  </p>
                </button>
              ))}
            </div>
          </>
        )}

        {active === "My Progress" && (
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-[#111827]">
                  Learning Overview
                </h3>

                <p className="mt-1 text-sm text-[#374151]">
                  Your assessment performance, based on saved results.
                </p>
              </div>

              <button
                onClick={fetchProgress}
                disabled={progressLoading}
                className="rounded-xl bg-cyan-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-cyan-800 disabled:opacity-50"
              >
                {progressLoading ? "Refreshing..." : "Refresh Progress"}
              </button>
            </div>

            {progressLoading && !progress && (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 font-medium text-[#374151]">
                Loading your progress...
              </div>
            )}

            {progressError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
                {progressError}
              </div>
            )}

            {progress && (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      label: "Total Assessments",
                      value: progress.total_assessments,
                      description: "All attempts",
                    },
                    {
                      label: "Completed",
                      value: progress.completed_assessments,
                      description: "Finished assessments",
                    },
                    {
                      label: "In Progress",
                      value: progress.in_progress_assessments,
                      description: "Unfinished assessments",
                    },
                    {
                      label: "Overall Average",
                      value: `${progress.average_overall_score}%`,
                      description: "Average of both cases",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                      <p className="text-sm font-semibold text-[#374151]">
                        {item.label}
                      </p>

                      <p className="mt-3 text-3xl font-bold text-[#111827]">
                        {item.value}
                      </p>

                      <p className="mt-2 text-xs font-medium text-[#475569]">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-[#111827]">
                    Concept Transfer Performance
                  </h3>

                  <p className="mt-1 text-sm text-[#374151]">
                    Comparison between familiar and unfamiliar scenarios.
                  </p>

                  <div className="mt-6 space-y-6">
                    {[
                      {
                        label: "Case A — Familiar Scenario",
                        value: progress.average_case_a_score,
                      },
                      {
                        label: "Case B — Unfamiliar Scenario",
                        value: progress.average_case_b_score,
                      },
                      {
                        label: "Overall Average",
                        value: progress.average_overall_score,
                      },
                    ].map((item) => (
                      <div key={item.label}>
                        <div className="mb-2 flex justify-between gap-3 text-sm">
                          <span className="font-semibold text-[#1f2937]">
                            {item.label}
                          </span>

                          <span className="font-bold text-[#111827]">
                            {item.value}%
                          </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-cyan-700 transition-all"
                            style={{
                              width: `${Math.min(100, Math.max(0, item.value))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-sm font-semibold text-[#374151]">
                      Average Transfer Gap
                    </p>

                    <p className="mt-3 text-3xl font-bold text-[#111827]">
                      {progress.average_transfer_gap > 0 ? "+" : ""}
                      {progress.average_transfer_gap}
                    </p>

                    <p className="mt-2 text-sm text-[#374151]">
                      Case A average minus Case B average.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-sm font-semibold text-[#374151]">
                      Performance Interpretation
                    </p>

                    <p className="mt-3 font-semibold leading-6 text-[#111827]">
                      {progress.completed_assessments === 0
                        ? "No completed assessments yet"
                        : progress.average_transfer_gap > 0
                          ? "Your unfamiliar-scenario average is lower than your familiar-scenario average."
                          : progress.average_transfer_gap < 0
                            ? "Your unfamiliar-scenario average is higher than your familiar-scenario average."
                            : "Your average scores are equal across both scenarios."}
                    </p>

                    <p className="mt-2 text-sm leading-6 text-[#374151]">
                      This comparison helps identify differences in applying
                      concepts to changed situations. It is not a measure of
                      improvement over time.
                    </p>
                  </div>
                </div>

                {progress.completed_assessments === 0 && (
                  <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
                    Complete an assessment to start building your performance
                    summary.
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
