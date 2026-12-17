
"use client";

import { useEffect, useState } from "react";

const API =
  process.env.NEXT_PUBLIC_API_URL || "https://edvinciai.onrender.com/";

type Assessment = {
  assessment_id: number;
  concept_name: string;
  assessment_date: string;
  case_a_question: string | null;
  case_b_question: string | null;
  case_a_answer: string | null;
  case_b_answer: string | null;
  case_a_score: number | string | null;
  case_b_score: number | string | null;
  transfer_gap: number | string | null;
  case_a_feedback: string | null;
  case_b_feedback: string | null;
  status: string;
};

type HistoryResponse = {
  total_assessments: number;
  assessments: Assessment[];
};

type Evaluation = {
  concept_understanding?: number;
  reasoning?: number;
  application?: number;
  accuracy?: number;
  total_score?: number;
  feedback?: string;
  misconception?: string;
  suggestion?: string;
  score_explanations?: {
    concept_understanding?: string;
    reasoning?: string;
    application?: string;
    accuracy?: string;
  };
};

function formatScore(score: number | string | null) {
  if (score === null || score === undefined) return "N/A";

  const value = Number(score);

  return Number.isFinite(value) ? value.toFixed(1) : "N/A";
}

function formatDate(date: string) {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleString();
}

function parseFeedback(value: string | null): Evaluation | null {
  if (!value) return null;

  try {
    let parsed: unknown = value;

    // Handle JSON strings, including double-encoded JSON.
    for (let i = 0; i < 3 && typeof parsed === "string"; i++) {
      parsed = JSON.parse(parsed);
    }

    if (
      parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
    ) {
      return parsed as Evaluation;
    }

    return null;
  } catch {
    return null;
  }
}

function FeedbackDisplay({ value }: { value: string | null }) {
  const feedback = parseFeedback(value);

  if (!value) {
    return (
      <p className="mt-2 text-sm text-slate-500">
        Not available
      </p>
    );
  }

  // Preserve older records that contain plain-text feedback.
  if (!feedback) {
    return (
      <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-[#374151]">
        {value}
      </p>
    );
  }

  const dimensions = [
    {
      label: "Concept Understanding",
      key: "concept_understanding" as const,
    },
    {
      label: "Reasoning",
      key: "reasoning" as const,
    },
    {
      label: "Application",
      key: "application" as const,
    },
    {
      label: "Accuracy",
      key: "accuracy" as const,
    },
  ];

  return (
    <div className="mt-4 space-y-5">
      {/* Score Breakdown */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {dimensions.map(({ label, key }) => (
          <div
            key={key}
            className="rounded-xl border border-slate-200 bg-[#f8fafc] p-3"
          >
            <p className="text-xs font-semibold text-slate-600">
              {label}
            </p>

            <p className="mt-1 text-lg font-bold text-cyan-900">
              {feedback[key] ?? "N/A"}/25
            </p>
          </div>
        ))}
      </div>

      {/* Total Score */}
      {feedback.total_score !== undefined && (
        <div>
          <p className="text-sm font-bold text-[#142544]">
            Total Score
          </p>

          <p className="mt-1 text-2xl font-bold text-cyan-800">
            {feedback.total_score}/100
          </p>
        </div>
      )}

      {/* AI Feedback */}
      {feedback.feedback && (
        <div>
          <h4 className="font-bold text-[#142544]">
            AI Feedback
          </h4>

          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-[#374151]">
            {feedback.feedback}
          </p>
        </div>
      )}

      {/* Misconception */}
      {feedback.misconception && (
        <div>
          <h4 className="font-bold text-red-800">
            Identified Misconception
          </h4>

          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-[#374151]">
            {feedback.misconception}
          </p>
        </div>
      )}

      {/* Suggestions */}
      {feedback.suggestion && (
        <div>
          <h4 className="font-bold text-cyan-800">
            How to Improve
          </h4>

          <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-[#374151]">
            {feedback.suggestion}
          </p>
        </div>
      )}

      {/* Score Explanations */}
      {feedback.score_explanations && (
        <div>
          <h4 className="font-bold text-[#142544]">
            Why You Received These Scores
          </h4>

          <div className="mt-3 space-y-4">
            {dimensions.map(({ label, key }) => (
              <div key={key}>
                <p className="text-sm font-bold text-cyan-800">
                  {label}
                </p>

                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#374151]">
                  {feedback.score_explanations?.[key] ||
                    "Not available"}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AssessmentHistoryPage() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    async function loadHistory() {
      const token = sessionStorage.getItem("edvinci_token");

      if (!token) {
        window.location.href = "/";
        return;
      }

      try {
        const response = await fetch(`${API}/assessment/history`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            sessionStorage.removeItem("edvinci_token");
            window.location.href = "/";
            return;
          }

          throw new Error("Unable to load assessment history.");
        }

        const data: HistoryResponse = await response.json();

        setAssessments(data.assessments || []);
        setTotal(data.total_assessments || 0);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadHistory();
  }, []);

  return (
    <main className="min-h-screen bg-[#f4f7fb] p-6 text-[#172033] md:p-10">
      <div className="mx-auto max-w-5xl">

        {/* Back Button */}
        <button
          onClick={() => {window.location.replace("/?page=dashboard");}}
          className="mb-6 text-sm font-bold text-cyan-800 hover:text-cyan-950 hover:underline"
        >
          ← Back to Dashboard
        </button>

        {/* Header */}
        <header className="mb-8">
          <p className="text-sm font-bold tracking-wide text-cyan-800">
            YOUR LEARNING JOURNEY
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#142544]">
            Assessment History
          </h1>

          <p className="mt-2 leading-6 text-[#475569]">
            Review your previous assessments, answers and AI feedback.
          </p>
        </header>

        {/* Total Assessments */}
        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-[#475569]">
            Total assessments
          </p>

          <p className="mt-2 text-3xl font-bold text-[#142544]">
            {loading ? "..." : total}
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <p className="py-10 text-center font-medium text-[#475569]">
            Loading your assessment history...
          </p>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 font-medium text-red-800">
            {error}
          </div>
        )}

        {/* Empty History */}
        {!loading && !error && assessments.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <h2 className="text-xl font-bold text-[#142544]">
              No assessments yet
            </h2>

            <p className="mt-3 text-[#475569]">
              Complete your first assessment to see your learning
              history here.
            </p>

            <button
              onClick={() => (window.location.href = "/assessments")}
              className="mt-6 rounded-xl bg-cyan-700 px-6 py-3 font-bold text-white hover:bg-cyan-800"
            >
              Start Assessment
            </button>
          </div>
        )}

        {/* Assessment Records */}
        <div className="space-y-5">
          {assessments.map((item) => {
            const expanded = selectedId === item.assessment_id;

            return (
              <article
                key={item.assessment_id}
                className="rounded-2xl border border-slate-200 bg-white p-6 text-[#172033] shadow-sm"
              >
                {/* Assessment Information */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#142544]">
                      {item.concept_name || "Untitled assessment"}
                    </h2>

                    <p className="mt-1 text-sm text-[#475569]">
                      {formatDate(item.assessment_date)}
                    </p>

                    <p className="mt-1 text-xs font-medium text-[#64748b]">
                      Assessment ID: {item.assessment_id}
                    </p>
                  </div>

                  <span className="rounded-full bg-cyan-50 px-3 py-1 text-sm font-bold text-cyan-900">
                    {item.status || "Completed"}
                  </span>
                </div>

                {/* Score Cards */}
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-[#f8fafc] p-4">
                    <p className="text-sm font-semibold text-[#475569]">
                      Case A Score
                    </p>

                    <p className="mt-1 text-2xl font-bold text-[#142544]">
                      {formatScore(item.case_a_score)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-[#f8fafc] p-4">
                    <p className="text-sm font-semibold text-[#475569]">
                      Case B Score
                    </p>

                    <p className="mt-1 text-2xl font-bold text-[#142544]">
                      {formatScore(item.case_b_score)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-[#f8fafc] p-4">
                    <p className="text-sm font-semibold text-[#475569]">
                      Transfer Gap
                    </p>

                    <p className="mt-1 text-2xl font-bold text-[#142544]">
                      {formatScore(item.transfer_gap)}
                    </p>
                  </div>
                </div>

                {/* Expand / Collapse */}
                <button
                  onClick={() =>
                    setSelectedId(
                      expanded ? null : item.assessment_id
                    )
                  }
                  className="mt-5 text-sm font-bold text-cyan-800 hover:text-cyan-950 hover:underline"
                >
                  {expanded ? "Hide Details ↑" : "View Details ↓"}
                </button>

                {/* Expanded Details */}
                {expanded && (
                  <div className="mt-6 space-y-6 border-t border-slate-200 pt-6">

                    {/* Case A */}
                    <section>
                      <h3 className="text-lg font-bold text-[#142544]">
                        Case A — Familiar Situation
                      </h3>

                      <p className="mt-3 text-sm font-bold text-[#1f2937]">
                        Question
                      </p>

                      <p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-[#374151]">
                        {item.case_a_question || "Not available"}
                      </p>

                      <p className="mt-4 text-sm font-bold text-[#1f2937]">
                        Your Answer
                      </p>

                      <p className="mt-1 whitespace-pre-wrap rounded-lg bg-[#f8fafc] p-3 text-sm leading-7 text-[#374151]">
                        {item.case_a_answer || "Not available"}
                      </p>

                      <p className="mt-4 text-sm font-bold text-cyan-900">
                        Evaluation & Feedback
                      </p>

                      <FeedbackDisplay value={item.case_a_feedback} />
                    </section>

                    {/* Case B */}
                    <section className="border-t border-slate-200 pt-6">
                      <h3 className="text-lg font-bold text-[#142544]">
                        Case B — Unfamiliar Situation
                      </h3>

                      <p className="mt-3 text-sm font-bold text-[#1f2937]">
                        Question
                      </p>

                      <p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-[#374151]">
                        {item.case_b_question || "Not available"}
                      </p>

                      <p className="mt-4 text-sm font-bold text-[#1f2937]">
                        Your Answer
                      </p>

                      <p className="mt-1 whitespace-pre-wrap rounded-lg bg-[#f8fafc] p-3 text-sm leading-7 text-[#374151]">
                        {item.case_b_answer || "Not available"}
                      </p>

                      <p className="mt-4 text-sm font-bold text-cyan-900">
                        Evaluation & Feedback
                      </p>

                      <FeedbackDisplay value={item.case_b_feedback} />
                    </section>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
