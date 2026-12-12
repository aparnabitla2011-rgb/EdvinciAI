
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";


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

function EvaluationCard({
  title,
  evaluation,
}: {
  title: string;
  evaluation: Evaluation;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 text-[#172033] shadow-sm">
      <h3 className="text-xl font-bold text-[#142544]">
        {title}
      </h3>

      {/* Total Score */}
      <div className="my-5">
        <p className="text-sm font-medium text-[#475569]">
          Total score
        </p>

        <p className="text-4xl font-bold text-cyan-800">
          {evaluation.total_score}
          <span className="text-lg text-[#334155]">/100</span>
        </p>
      </div>

      {/* Score Breakdown */}
      <div className="grid grid-cols-2 gap-4">
        {[
          ["Concept understanding", evaluation.concept_understanding],
          ["Reasoning", evaluation.reasoning],
          ["Application", evaluation.application],
          ["Accuracy", evaluation.accuracy],
        ].map(([label, score]) => (
          <div key={label}>
            <p className="text-xs font-medium text-[#475569]">
              {label}
            </p>

            <p className="mt-1 font-bold text-[#111827]">
              {score}/25
            </p>
          </div>
        ))}
      </div>

      {/* Score Explanations */}
      <div className="mt-6 space-y-4 border-t border-slate-200 pt-5">
        <h4 className="font-bold text-[#142544]">
          Why you received these scores
        </h4>

        {[
          [
            "Concept understanding",
            evaluation.score_explanations.concept_understanding,
          ],
          ["Reasoning", evaluation.score_explanations.reasoning],
          ["Application", evaluation.score_explanations.application],
          ["Accuracy", evaluation.score_explanations.accuracy],
        ].map(([label, explanation]) => (
          <div key={label}>
            <p className="text-sm font-bold text-cyan-800">
              {label}
            </p>

            <p className="mt-1 text-sm leading-6 text-[#374151]">
              {explanation}
            </p>
          </div>
        ))}
      </div>

      {/* AI Feedback */}
      <div className="mt-6 border-t border-slate-200 pt-5">
        <h4 className="font-bold text-[#142544]">
          AI Feedback
        </h4>

        <p className="mt-2 text-sm leading-6 text-[#374151]">
          {evaluation.feedback}
        </p>

        <h4 className="mt-5 font-bold text-red-800">
          Identified misconception
        </h4>

        <p className="mt-2 text-sm leading-6 text-[#374151]">
          {evaluation.misconception}
        </p>

        <h4 className="mt-5 font-bold text-cyan-800">
          How to improve
        </h4>

        <p className="mt-2 text-sm leading-6 text-[#374151]">
          {evaluation.suggestion}
        </p>
      </div>
    </div>
  );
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

  useEffect(() => {
    const material = sessionStorage.getItem(
      "edvinci_study_material"
    );

    const filename = sessionStorage.getItem(
      "edvinci_study_filename"
    );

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
      setError(
        err instanceof Error
          ? err.message
          : "Could not generate assessment."
      );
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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not submit assessment."
      );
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
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] p-5 text-[#172033] md:p-10">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="text-sm font-bold text-cyan-800 hover:text-cyan-950"
            >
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

        {/* Start Assessment */}
        {!assessmentId && !result && (
          <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h2 className="text-xl font-bold text-[#142544]">
              Start a new assessment
            </h2>

            {studyMaterial && (
              <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
                <p className="font-bold text-green-900">
                  ✓ Study material connected
                </p>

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

        {/* Questions */}
        {assessmentId !== null && !result && (
          <section className="space-y-6">
            <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-4 text-sm font-semibold text-cyan-950">
              Assessment #{assessmentId} · Answer both questions thoughtfully.
            </div>

            {/* Case A */}
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-800">
                Case A · Familiar situation
              </span>

              <h2 className="mt-3 text-lg font-bold text-[#142544]">
                Question 1
              </h2>

              <p className="mt-4 whitespace-pre-wrap leading-7 text-[#374151]">
                {caseA}
              </p>

              <textarea
                value={answerA}
                onChange={(e) => setAnswerA(e.target.value)}
                rows={6}
                placeholder="Explain your reasoning and answer..."
                className="mt-6 w-full rounded-xl border border-slate-300 bg-white p-4 text-[#172033] placeholder:text-slate-500 outline-none focus:border-cyan-600"
              />
            </div>

            {/* Case B */}
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-800">
                Case B · Unfamiliar situation
              </span>

              <h2 className="mt-3 text-lg font-bold text-[#142544]">
                Question 2
              </h2>

              <p className="mt-4 whitespace-pre-wrap leading-7 text-[#374151]">
                {caseB}
              </p>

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

        {/* Results */}
        {result && (
          <section className="space-y-7">
            <div className="rounded-2xl bg-[#172b50] p-8 text-white">
              <p className="text-sm font-bold text-cyan-200">
                ASSESSMENT COMPLETED
              </p>

              <h2 className="mt-3 text-3xl font-bold text-white">
                Your results are ready.
              </h2>

              <p className="mt-3 text-slate-200">
                Assessment #{result.assessment_id}
              </p>

              <div className="mt-7 grid gap-5 sm:grid-cols-3">
                <div>
                  <p className="text-sm font-medium text-slate-200">
                    Case A
                  </p>

                  <p className="text-3xl font-bold text-white">
                    {result.case_a_evaluation.total_score}/100
                  </p>
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-200">
                    Case B
                  </p>

                  <p className="text-3xl font-bold text-white">
                    {result.case_b_evaluation.total_score}/100
                  </p>
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-200">
                    Transfer gap
                  </p>

                  <p className="text-3xl font-bold text-white">
                    {result.transfer_gap}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <EvaluationCard
                title="Case A Evaluation"
                evaluation={result.case_a_evaluation}
              />

              <EvaluationCard
                title="Case B Evaluation"
                evaluation={result.case_b_evaluation}
              />
            </div>

            <button
              onClick={resetAssessment}
              className="w-full rounded-xl bg-cyan-700 p-4 font-bold text-white hover:bg-cyan-800"
            >
              Start Another Assessment
            </button>
          </section>
        )}

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
            {error}
          </div>
        )}
      </div>
    </main>
  );
}
