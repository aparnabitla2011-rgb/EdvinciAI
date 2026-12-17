
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "https://edvinciai.onrender.com/";

type Evaluation = {
  concept_understanding: number;
  reasoning: number;
  application: number;
  accuracy: number;
  total_score: number;
  score_explanations: {
    concept_understanding: string;
    reasoning: string;
    application: string;
    accuracy: string;
  };
  feedback: string;
  misconception: string;
  suggestion: string;
};

type AssessmentResult = {
  assessment_id: number;
  case_a_evaluation: Evaluation;
  case_b_evaluation: Evaluation;
  transfer_gap: number;
  status: string;
};

type AdaptiveStage =
  | "idle"
  | "retry"
  | "weakness_question"
  | "weakness_answer"
  | "transfer_question"
  | "transfer_answer"
  | "finished";

type AdaptiveStatus =
  | "active"
  | "independent_understanding"
  | "guided_understanding"
  | "transfer_retest"
  | "transfer_demonstrated"
  | "needs_more_practice"
  | "skipped";

function EvaluationCard({
  title,
  evaluation,
}: {
  title: string;
  evaluation: Evaluation;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-[#172033] shadow-sm">
      <h3 className="text-xl font-bold text-[#142544]">{title}</h3>

      <div className="my-5">
        <p className="text-sm font-medium text-[#475569]">Total score</p>
        <p className="text-4xl font-bold text-cyan-800">
          {evaluation.total_score}
          <span className="text-lg text-[#334155]">/100</span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {[
          ["Concept understanding", evaluation.concept_understanding],
          ["Reasoning", evaluation.reasoning],
          ["Application", evaluation.application],
          ["Accuracy", evaluation.accuracy],
        ].map(([label, score]) => (
          <div key={label}>
            <p className="text-xs font-medium text-[#475569]">{label}</p>
            <p className="mt-1 font-bold text-[#111827]">{score}/25</p>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-4 border-t border-slate-200 pt-5">
        <h4 className="font-bold text-[#142544]">
          Why you received these scores
        </h4>

        {[
          ["Concept understanding", evaluation.score_explanations.concept_understanding],
          ["Reasoning", evaluation.score_explanations.reasoning],
          ["Application", evaluation.score_explanations.application],
          ["Accuracy", evaluation.score_explanations.accuracy],
        ].map(([label, explanation]) => (
          <div key={label}>
            <p className="text-sm font-bold text-cyan-800">{label}</p>
            <p className="mt-1 text-sm leading-6 text-[#374151]">
              {explanation}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 border-t border-slate-200 pt-5">
        <h4 className="font-bold text-[#142544]">AI Feedback</h4>
        <p className="mt-2 text-sm leading-6 text-[#374151]">
          {evaluation.feedback}
        </p>

        <h4 className="mt-5 font-bold text-red-800">
          Identified misconception
        </h4>
        <p className="mt-2 text-sm leading-6 text-[#374151]">
          {evaluation.misconception}
        </p>

        <h4 className="mt-5 font-bold text-cyan-800">How to improve</h4>
        <p className="mt-2 text-sm leading-6 text-[#374151]">
          {evaluation.suggestion}
        </p>
      </div>
    </div>
  );
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    independent_understanding: "Independent understanding",
    guided_understanding: "Guided understanding",
    transfer_retest: "Weakness corrected — transfer test pending",
    transfer_demonstrated: "Transfer demonstrated",
    needs_more_practice: "Needs more practice",
    skipped: "Skipped",
    active: "Correction in progress",
  };

  return labels[status] || status;
}

export default function AssessmentPage() {
  const [topic, setTopic] = useState("");
  const [language, setLanguage] = useState("English");
  const [studyMaterial, setStudyMaterial] = useState("");
  const [studyFilename, setStudyFilename] = useState("");

  const [assessmentId, setAssessmentId] = useState<number | null>(null);
  const [caseA, setCaseA] = useState("");
  const [caseB, setCaseB] = useState("");
  const [answerA, setAnswerA] = useState("");
  const [answerB, setAnswerB] = useState("");

  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Adaptive learning state
  const [adaptiveStage, setAdaptiveStage] = useState<AdaptiveStage>("idle");
  const [adaptiveStatus, setAdaptiveStatus] = useState<AdaptiveStatus | null>(null);
  const [adaptiveSessionId, setAdaptiveSessionId] = useState<number | null>(null);
  const [selectedCase, setSelectedCase] = useState<"A" | "B" | null>(null);

  const [diagnosis, setDiagnosis] = useState<Record<string, unknown> | null>(null);
  const [hint, setHint] = useState("");
  const [retryAnswer, setRetryAnswer] = useState("");
  const [retryNumber, setRetryNumber] = useState(0);
  const [retriesRemaining, setRetriesRemaining] = useState(3);
  const [lastRetryEvaluation, setLastRetryEvaluation] = useState<Evaluation | null>(null);

  // Retest state
  const [retestStage, setRetestStage] = useState<"weakness" | "transfer" | null>(null);
  const [retestQuestion, setRetestQuestion] = useState("");
  const [retestAnswer, setRetestAnswer] = useState("");
  const [retestEvaluation, setRetestEvaluation] = useState<Evaluation | null>(null);
  const [retestPassed, setRetestPassed] = useState<boolean | null>(null);

  useEffect(() => {
    const material = sessionStorage.getItem("edvinci_study_material");
    const filename = sessionStorage.getItem("edvinci_study_filename");

    setStudyMaterial(material || "");
    setStudyFilename(filename || "");
  }, []);

  async function apiRequest(endpoint: string, body: unknown) {
    const token = sessionStorage.getItem("edvinci_token");

    if (!token) {
      throw new Error("Please log in before starting an assessment.");
    }

    const response = await fetch(`${API}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Request failed.");
    }

    return data;
  }

  async function startAssessment() {
    if (topic.trim().length < 2) {
      setError("Please enter a valid topic.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const data = await apiRequest("/assessment/start", {
        topic: topic.trim(),
        language,
        study_material: studyMaterial || null,
      });

      setAssessmentId(data.assessment_id);
      setCaseA(data.case_a_question);
      setCaseB(data.case_b_question);
      setAnswerA("");
      setAnswerB("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate assessment.");
    } finally {
      setLoading(false);
    }
  }

  async function submitAssessment() {
    if (!assessmentId) return;

    if (!answerA.trim() || !answerB.trim()) {
      setError("Please answer both questions before submitting.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/assessment/submit", {
        assessment_id: assessmentId,
        case_a_answer: answerA.trim(),
        case_b_answer: answerB.trim(),
        language,
      });

      setResult(data);
      setAssessmentId(null);
      setAdaptiveStage("idle");
      setAdaptiveStatus(null);
      setAdaptiveSessionId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit assessment.");
    } finally {
      setLoading(false);
    }
  }

  async function startAdaptive(caseType: "A" | "B") {
    if (!result) return;

    setLoading(true);
    setError("");
    setSelectedCase(caseType);
    setHint("");
    setRetryAnswer("");
    setRetryNumber(0);
    setRetriesRemaining(3);
    setLastRetryEvaluation(null);
    setRetestQuestion("");
    setRetestAnswer("");
    setRetestEvaluation(null);
    setRetestPassed(null);
    setRetestStage(null);
    setDiagnosis(null);

    try {
      const data = await apiRequest("/adaptive/start", {
        assessment_id: result.assessment_id,
        case_type: caseType,
        language,
      });

      setAdaptiveSessionId(data.session_id);
      setAdaptiveStatus(data.learning_status);
      setDiagnosis(data.diagnosis || null);

      if (data.learning_status === "independent_understanding") {
        setAdaptiveStage("finished");
      } else if (data.learning_status === "needs_more_practice") {
        setAdaptiveStage("finished");
      } else {
        setAdaptiveStage("retry");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start guided correction.");
      setSelectedCase(null);
    } finally {
      setLoading(false);
    }
  }

  async function requestHint() {
    if (!adaptiveSessionId) return;

    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/adaptive/hint", {
        session_id: adaptiveSessionId,
        language,
      });

      setHint(data.hint);
      setRetryNumber(data.retry_number);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate a hint.");
    } finally {
      setLoading(false);
    }
  }

  async function submitRetry() {
    if (!adaptiveSessionId || !retryAnswer.trim()) {
      setError("Write your answer before submitting.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/adaptive/retry", {
        session_id: adaptiveSessionId,
        answer: retryAnswer.trim(),
        hint_given: hint,
        language,
      });

      setLastRetryEvaluation(data.evaluation);
      setRetryNumber(data.retry_number);
      setRetriesRemaining(data.retries_remaining);
      setAdaptiveStatus(data.learning_status);
      setHint("");
      setRetryAnswer("");

      if (data.is_correct) {
        setAdaptiveStage("weakness_question");
      } else if (data.retries_remaining === 0) {
        setAdaptiveStage("finished");
        setAdaptiveStatus("needs_more_practice");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit correction.");
    } finally {
      setLoading(false);
    }
  }

  async function generateRetest(stage: "weakness" | "transfer") {
    if (!adaptiveSessionId) return;

    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/adaptive/retest/question", {
        session_id: adaptiveSessionId,
        stage,
        language,
      });

      setRetestStage(stage);
      setRetestQuestion(data.question);
      setRetestAnswer("");
      setRetestEvaluation(null);
      setRetestPassed(null);

      setAdaptiveStage(
        stage === "weakness" ? "weakness_answer" : "transfer_answer"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate retest question.");
    } finally {
      setLoading(false);
    }
  }

  async function submitRetest() {
    if (!adaptiveSessionId || !retestStage || !retestAnswer.trim()) {
      setError("Write your answer before submitting.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/adaptive/retest/submit", {
        session_id: adaptiveSessionId,
        stage: retestStage,
        answer: retestAnswer.trim(),
        language,
      });

      setRetestEvaluation(data.evaluation);
      setRetestPassed(
        data.retest?.passed ??
        data.verification?.demonstrates_understanding ??
        false
      );
      setAdaptiveStatus(data.learning_status);

      if (data.learning_status === "transfer_retest") {
        setAdaptiveStage("transfer_question");
      } else {
        setAdaptiveStage("finished");

        if (data.learning_status === "needs_more_practice") {
          setAdaptiveStatus("needs_more_practice");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit retest.");
    } finally {
      setLoading(false);
    }
  }

  async function skipAdaptive() {
    if (!adaptiveSessionId) return;

    setLoading(true);
    setError("");

    try {
      const token = sessionStorage.getItem("edvinci_token");

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(`${API}/adaptive/${adaptiveSessionId}/skip`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not skip correction.");
      }

      setAdaptiveStatus(data.learning_status);
      setAdaptiveStage("finished");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not skip correction.");
    } finally {
      setLoading(false);
    }
  }

  function resetAssessment() {
    setAssessmentId(null);
    setCaseA("");
    setCaseB("");
    setAnswerA("");
    setAnswerB("");
    setResult(null);
    setError("");
    setTopic("");

    setAdaptiveStage("idle");
    setAdaptiveStatus(null);
    setAdaptiveSessionId(null);
    setSelectedCase(null);
    setDiagnosis(null);
    setHint("");
    setRetryAnswer("");
    setRetryNumber(0);
    setRetriesRemaining(3);
    setLastRetryEvaluation(null);

    setRetestStage(null);
    setRetestQuestion("");
    setRetestAnswer("");
    setRetestEvaluation(null);
    setRetestPassed(null);
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] p-5 text-[#172033] md:p-10">
      <div className="mx-auto max-w-5xl">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/" className="text-sm font-bold text-cyan-800 hover:text-cyan-950">
              ← Back to Dashboard
            </Link>

            <h1 className="mt-4 text-3xl font-bold text-[#142544]">
              Concept Transfer Assessment
            </h1>

            <p className="mt-2 text-[#475569]">
              Can you apply what you learn when the situation changes?
            </p>
          </div>

          <span className="rounded-full bg-cyan-100 px-4 py-2 text-sm font-bold text-cyan-900">
            Edvinci AI
          </span>
        </header>

        {!assessmentId && !result && (
          <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h2 className="text-xl font-bold text-[#142544]">
              Start a new assessment
            </h2>

            {studyMaterial && (
              <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
                <p className="font-bold text-green-900">✓ Study material connected</p>
                <p className="mt-1 text-sm text-green-800">
                  Assessment questions will use: {studyFilename}
                </p>
              </div>
            )}

            <p className="mt-2 text-sm leading-6 text-[#374151]">
              Enter a topic. AI will generate two questions testing the same
              underlying concept in different situations.
            </p>

            <label className="mt-7 block text-sm font-bold text-[#1f2937]">
              Subject or topic
            </label>

            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Example: Newton's Laws of Motion"
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-4 text-[#172033] placeholder:text-slate-500 outline-none focus:border-cyan-600"
            />

            <label className="mt-5 block text-sm font-bold text-[#1f2937]">
              Assessment language
            </label>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-4 text-[#172033] outline-none focus:border-cyan-600"
            >
              <option>English</option>
              <option>Hindi</option>
            </select>

            <button
              onClick={startAssessment}
              disabled={loading}
              className="mt-7 rounded-xl bg-cyan-700 px-7 py-3 font-bold text-white hover:bg-cyan-800 disabled:opacity-50"
            >
              {loading ? "Generating questions..." : "Generate Assessment"}
            </button>
          </section>
        )}

        {assessmentId !== null && !result && (
          <section className="space-y-6">
            <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-4 text-sm font-semibold text-cyan-950">
              Assessment #{assessmentId} · Answer both questions thoughtfully.
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-800">
                Case A · Familiar situation
              </span>

              <h2 className="mt-3 text-lg font-bold text-[#142544]">Question 1</h2>
              <p className="mt-4 whitespace-pre-wrap leading-7 text-[#374151]">{caseA}</p>

              <textarea
                value={answerA}
                onChange={(e) => setAnswerA(e.target.value)}
                rows={6}
                placeholder="Explain your reasoning and answer..."
                className="mt-6 w-full rounded-xl border border-slate-300 bg-white p-4 text-[#172033] placeholder:text-slate-500 outline-none focus:border-cyan-600"
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-800">
                Case B · Unfamiliar situation
              </span>

              <h2 className="mt-3 text-lg font-bold text-[#142544]">Question 2</h2>
              <p className="mt-4 whitespace-pre-wrap leading-7 text-[#374151]">{caseB}</p>

              <textarea
                value={answerB}
                onChange={(e) => setAnswerB(e.target.value)}
                rows={6}
                placeholder="Apply the concept to this new situation..."
                className="mt-6 w-full rounded-xl border border-slate-300 bg-white p-4 text-[#172033] placeholder:text-slate-500 outline-none focus:border-cyan-600"
              />
            </div>

            <button
              onClick={submitAssessment}
              disabled={loading}
              className="w-full rounded-xl bg-cyan-700 p-4 font-bold text-white hover:bg-cyan-800 disabled:opacity-50"
            >
              {loading ? "Evaluating your answers..." : "Submit Assessment"}
            </button>
          </section>
        )}

        {result && (
          <section className="space-y-7">
            <div className="rounded-2xl bg-[#172b50] p-8 text-white">
              <p className="text-sm font-bold text-cyan-200">ASSESSMENT COMPLETED</p>
              <h2 className="mt-3 text-3xl font-bold text-white">Your results are ready.</h2>
              <p className="mt-3 text-slate-200">Assessment #{result.assessment_id}</p>

              <div className="mt-7 grid gap-5 sm:grid-cols-3">
                <div>
                  <p className="text-sm font-medium text-slate-200">Case A</p>
                  <p className="text-3xl font-bold text-white">
                    {result.case_a_evaluation.total_score}/100
                  </p>
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-200">Case B</p>
                  <p className="text-3xl font-bold text-white">
                    {result.case_b_evaluation.total_score}/100
                  </p>
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-200">Transfer gap</p>
                  <p className="text-3xl font-bold text-white">{result.transfer_gap}</p>
                </div>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <EvaluationCard title="Case A Evaluation" evaluation={result.case_a_evaluation} />
              <EvaluationCard title="Case B Evaluation" evaluation={result.case_b_evaluation} />
            </div>

            {adaptiveStage === "idle" && (
              <div className="rounded-2xl border border-cyan-200 bg-white p-7 shadow-sm">
                <h2 className="text-xl font-bold text-[#142544]">
                  Continue with guided correction
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#475569]">
                  Choose a case to work on a diagnosed weakness, retry with hints,
                  and test whether you can apply the corrected concept again.
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <button
                    onClick={() => startAdaptive("A")}
                    disabled={loading}
                    className="rounded-xl bg-cyan-700 p-4 font-bold text-white hover:bg-cyan-800 disabled:opacity-50"
                  >
                    {loading ? "Starting..." : "Improve Case A"}
                  </button>

                  <button
                    onClick={() => startAdaptive("B")}
                    disabled={loading}
                    className="rounded-xl bg-purple-700 p-4 font-bold text-white hover:bg-purple-800 disabled:opacity-50"
                  >
                    {loading ? "Starting..." : "Improve Case B"}
                  </button>
                </div>
              </div>
            )}

            {adaptiveStage !== "idle" && (
              <section className="space-y-5 rounded-2xl border border-cyan-200 bg-white p-7 shadow-sm">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-cyan-800">
                    Adaptive learning · Case {selectedCase}
                  </p>
                  <h2 className="mt-2 text-2xl font-bold text-[#142544]">
                    Strengthen your understanding
                  </h2>
                  {adaptiveStatus && (
                    <p className="mt-2 text-sm font-semibold text-cyan-800">
                      Status: {statusLabel(adaptiveStatus)}
                    </p>
                  )}
                </div>

                {diagnosis && (
                  <div className="rounded-xl bg-slate-50 p-4">
                    <h3 className="font-bold text-[#142544]">Identified learning gap</h3>
                    <p className="mt-2 text-sm leading-6 text-[#374151]">
                      {String(diagnosis.weakness || diagnosis.evidence || "A specific weakness was identified.")}
                    </p>
                    {typeof diagnosis.correction_goal === "string" && (
                      <p className="mt-2 text-sm leading-6 text-[#374151]">
                        <strong>Correction goal:</strong> {diagnosis.correction_goal}
                      </p>
                    )}
                  </div>
                )}

                {adaptiveStage === "retry" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-lg font-bold text-[#142544]">Correction retry</h3>
                      <span className="rounded-full bg-cyan-100 px-3 py-1 text-sm font-bold text-cyan-900">
                        {retriesRemaining} retries remaining
                      </span>
                    </div>

                    <p className="text-sm text-[#475569]">
                      Reconsider your original answer. You can request a hint before
                      submitting your next attempt.
                    </p>

                    {hint && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                        <p className="font-bold text-amber-900">Hint</p>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-amber-950">
                          {hint}
                        </p>
                      </div>
                    )}

                    <button
                      onClick={requestHint}
                      disabled={loading || !!hint || retriesRemaining <= 0}
                      className="rounded-xl border border-cyan-700 px-5 py-3 font-bold text-cyan-800 hover:bg-cyan-50 disabled:opacity-50"
                    >
                      {loading ? "Generating hint..." : hint ? "Hint received" : "Get a hint"}
                    </button>

                    <textarea
                      value={retryAnswer}
                      onChange={(e) => setRetryAnswer(e.target.value)}
                      rows={5}
                      placeholder="Try explaining the concept again..."
                      className="w-full rounded-xl border border-slate-300 bg-white p-4 text-[#172033] placeholder:text-slate-500 outline-none focus:border-cyan-600"
                    />

                    <button
                      onClick={submitRetry}
                      disabled={loading || !retryAnswer.trim()}
                      className="w-full rounded-xl bg-cyan-700 p-4 font-bold text-white hover:bg-cyan-800 disabled:opacity-50"
                    >
                      {loading ? "Checking your answer..." : "Submit retry"}
                    </button>
                  </div>
                )}

                {lastRetryEvaluation && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                    <h3 className="font-bold text-[#142544]">Latest correction feedback</h3>
                    <p className="mt-2 text-sm leading-6 text-[#374151]">
                      {lastRetryEvaluation.feedback}
                    </p>
                    <p className="mt-2 text-sm font-semibold text-cyan-800">
                      Score: {lastRetryEvaluation.total_score}/100
                    </p>
                  </div>
                )}

                {adaptiveStage === "weakness_question" && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-[#142544]">
                      Ready for the weakness retest
                    </h3>
                    <p className="text-sm leading-6 text-[#475569]">
                      You have demonstrated the required understanding. Now test
                      the corrected idea with a new question focused on your
                      identified weakness.
                    </p>
                    <button
                      onClick={() => generateRetest("weakness")}
                      disabled={loading}
                      className="w-full rounded-xl bg-cyan-700 p-4 font-bold text-white hover:bg-cyan-800 disabled:opacity-50"
                    >
                      {loading ? "Preparing question..." : "Start weakness retest"}
                    </button>
                  </div>
                )}

                {adaptiveStage === "weakness_answer" && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-[#142544]">
                      Weakness retest
                    </h3>
                    <p className="whitespace-pre-wrap text-sm leading-7 text-[#374151]">
                      {retestQuestion}
                    </p>
                    <textarea
                      value={retestAnswer}
                      onChange={(e) => setRetestAnswer(e.target.value)}
                      rows={5}
                      placeholder="Answer the new question and explain your reasoning..."
                      className="w-full rounded-xl border border-slate-300 bg-white p-4 text-[#172033] placeholder:text-slate-500 outline-none focus:border-cyan-600"
                    />
                    <button
                      onClick={submitRetest}
                      disabled={loading || !retestAnswer.trim()}
                      className="w-full rounded-xl bg-cyan-700 p-4 font-bold text-white hover:bg-cyan-800 disabled:opacity-50"
                    >
                      {loading ? "Evaluating..." : "Submit weakness retest"}
                    </button>
                  </div>
                )}

                {adaptiveStage === "transfer_question" && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-[#142544]">
                      Weakness retest passed
                    </h3>
                    <p className="text-sm leading-6 text-[#475569]">
                      You demonstrated the corrected idea. The final step is to
                      apply it in a different, unfamiliar situation.
                    </p>
                    <button
                      onClick={() => generateRetest("transfer")}
                      disabled={loading}
                      className="w-full rounded-xl bg-purple-700 p-4 font-bold text-white hover:bg-purple-800 disabled:opacity-50"
                    >
                      {loading ? "Preparing scenario..." : "Start transfer retest"}
                    </button>
                  </div>
                )}

                {adaptiveStage === "transfer_answer" && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-[#142544]">
                      Transfer retest · New situation
                    </h3>
                    <p className="whitespace-pre-wrap text-sm leading-7 text-[#374151]">
                      {retestQuestion}
                    </p>
                    <textarea
                      value={retestAnswer}
                      onChange={(e) => setRetestAnswer(e.target.value)}
                      rows={5}
                      placeholder="Apply the concept to this unfamiliar situation..."
                      className="w-full rounded-xl border border-slate-300 bg-white p-4 text-[#172033] placeholder:text-slate-500 outline-none focus:border-cyan-600"
                    />
                    <button
                      onClick={submitRetest}
                      disabled={loading || !retestAnswer.trim()}
                      className="w-full rounded-xl bg-purple-700 p-4 font-bold text-white hover:bg-purple-800 disabled:opacity-50"
                    >
                      {loading ? "Evaluating..." : "Submit transfer retest"}
                    </button>
                  </div>
                )}

                {retestEvaluation && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                    <h3 className="font-bold text-[#142544]">
                      {retestStage === "weakness"
                        ? "Weakness retest feedback"
                        : "Transfer retest feedback"}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-[#374151]">
                      {retestEvaluation.feedback}
                    </p>
                    <p className="mt-2 text-sm font-semibold text-cyan-800">
                      Score: {retestEvaluation.total_score}/100
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#142544]">
                      {retestPassed ? "Retest passed" : "Retest not passed"}
                    </p>
                  </div>
                )}

                {adaptiveStage === "finished" && (
                  <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-5">
                    <h3 className="text-lg font-bold text-[#142544]">
                      Learning session result
                    </h3>
                    <p className="mt-2 text-sm font-semibold text-cyan-900">
                      {adaptiveStatus ? statusLabel(adaptiveStatus) : "Session completed"}
                    </p>

                    <p className="mt-2 text-sm leading-6 text-[#374151]">
                      {adaptiveStatus === "independent_understanding"
                        ? "No significant weakness was identified in this case."
                        : adaptiveStatus === "guided_understanding"
                        ? "You corrected the identified weakness with guidance. The retest has not yet been completed."
                        : adaptiveStatus === "transfer_demonstrated"
                        ? "You demonstrated the corrected concept in a different situation."
                        : adaptiveStatus === "needs_more_practice"
                        ? "The current attempts did not demonstrate the required understanding. More practice is needed."
                        : adaptiveStatus === "skipped"
                        ? "This session was skipped. The concept has not been marked as mastered."
                        : "Your learning session has ended."}
                    </p>
                  </div>
                )}

                {adaptiveStage !== "finished" && (
                  <button
                    onClick={skipAdaptive}
                    disabled={loading}
                    className="text-sm font-semibold text-slate-500 underline hover:text-slate-800 disabled:opacity-50"
                  >
                    Skip this correction session
                  </button>
                )}
              </section>
            )}

            <button
              onClick={resetAssessment}
              className="w-full rounded-xl bg-cyan-700 p-4 font-bold text-white hover:bg-cyan-800"
            >
              Start Another Assessment
            </button>
          </section>
        )}

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
            {error}
          </div>
        )}
      </div>
    </main>
  );
}
