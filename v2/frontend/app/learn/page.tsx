
"use client";

import { useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://edvinciai.onrender.com/";

export default function LearnPage() {
  const [language, setLanguage] = useState("English");

  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hello! I'm your Edvinci AI Tutor. Ask me about any academic concept, and I'll help you understand it with explanations and practical examples.",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [studyMaterial, setStudyMaterial] = useState("");
  const [uploadedFilename, setUploadedFilename] = useState("");
  const [uploading, setUploading] = useState(false);

  async function handleFileUpload(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    if (!file) return;

    e.target.value = "";

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a PDF file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("PDF size must be under 10 MB.");
      return;
    }

    const token = sessionStorage.getItem("edvinci_token");

    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    setUploading(true);
    setError("");
    setStudyMaterial("");
    setUploadedFilename("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        `${API_BASE_URL}/learn/upload`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to upload PDF.");
      }

      setStudyMaterial(data.text);
      setUploadedFilename(data.filename);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "PDF upload failed. Please try again."
      );
    } finally {
      setUploading(false);
    }
  }

  function removeStudyMaterial() {
    setStudyMaterial("");
    setUploadedFilename("");
    setError("");
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();

    const question = input.trim();

    if (!question || loading || uploading) return;

    const token = sessionStorage.getItem("edvinci_token");

    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    const updatedMessages: Message[] = [
      ...messages,
      { role: "user", content: question },
    ];

    setMessages(updatedMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/learn/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            messages: updatedMessages.filter(
              (message, index) =>
                index !== 0 || message.role === "user"
            ),
            language,
            study_material: studyMaterial || null,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to get AI response.");
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.reply,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function goToAssessments() {
    if (studyMaterial) {
      sessionStorage.setItem(
        "edvinci_study_material",
        studyMaterial
      );

      sessionStorage.setItem(
        "edvinci_study_filename",
        uploadedFilename
      );
    } else {
      sessionStorage.removeItem("edvinci_study_material");
      sessionStorage.removeItem("edvinci_study_filename");
    }

    window.location.href = "/assessments";
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] p-4 text-[#172033] md:p-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#142544]">
              Edvinci <span className="text-cyan-700">AI</span>
            </h1>

            <p className="mt-1 text-sm text-[#475569]">
              Your personal academic learning companion
            </p>
          </div>

          <button
            onClick={goToAssessments}
            className="rounded-xl bg-[#142544] px-5 py-3 font-semibold text-white hover:bg-[#203b65]"
          >
            Practice Scenarios →
          </button>
        </header>

        {/* Introduction Banner */}
        <section className="mb-5 rounded-2xl bg-[#142544] p-6 text-white">
          <h2 className="text-2xl font-bold text-white">
            Learn concepts. Apply knowledge.
          </h2>

          <p className="mt-2 leading-6 text-slate-100">
            Understand difficult topics, ask questions, and
            prepare yourself to solve unfamiliar real-world problems.
          </p>
        </section>

        {/* AI Tutor */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* Tutor Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white p-4">
            <div>
              <h2 className="font-bold text-[#142544]">
                AI Tutor
              </h2>

              <p className="text-sm text-[#475569]">
                Ask questions about any academic subject
              </p>
            </div>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white p-2 text-sm text-[#172033] outline-none focus:border-cyan-600"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
            </select>
          </div>

          {/* PDF Upload Section */}
          <div className="border-b border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="cursor-pointer rounded-xl border border-cyan-700 px-4 py-2 text-sm font-semibold text-cyan-800 hover:bg-cyan-50">
                {uploading ? "Uploading PDF..." : "📄 Upload Study PDF"}

                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileUpload}
                  disabled={uploading || loading}
                  className="hidden"
                />
              </label>

              <span className="text-xs font-medium text-[#475569]">
                PDF only · Maximum 10 MB
              </span>
            </div>

            {uploadedFilename && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-green-200 bg-green-50 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-green-900">
                    ✓ {uploadedFilename}
                  </p>

                  <p className="text-xs text-green-800">
                    Study material is ready. Ask questions about this document.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={removeStudyMaterial}
                  disabled={loading}
                  className="text-sm font-semibold text-red-700 hover:underline"
                >
                  Remove
                </button>
              </div>
            )}

            {uploading && (
              <p className="mt-2 text-sm font-medium text-cyan-800">
                Extracting text from your PDF...
              </p>
            )}
          </div>

          {/* Chat Messages */}
          <div className="flex h-[480px] flex-col gap-4 overflow-y-auto bg-[#f1f5f9] p-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl p-4 text-sm leading-7 ${
                  message.role === "user"
                    ? "ml-auto bg-[#142544] text-white"
                    : "mr-auto border border-slate-200 bg-white text-[#172033]"
                }`}
              >
                <p className="mb-1 text-xs font-bold opacity-80">
                  {message.role === "user"
                    ? "You"
                    : "Edvinci AI Tutor"}
                </p>

                {message.content}
              </div>
            ))}

            {loading && (
              <div className="mr-auto rounded-xl border border-slate-200 bg-white p-4 text-sm font-medium text-[#374151]">
                Edvinci AI is thinking...
              </div>
            )}
          </div>

          {/* Error */}
          {error && (
            <p className="bg-white px-4 pt-3 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}

          {/* Chat Input */}
          <form
            onSubmit={sendMessage}
            className="flex gap-2 border-t border-slate-200 bg-white p-4"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                uploadedFilename
                  ? "Ask something about your PDF..."
                  : "Ask anything about your studies..."
              }
              disabled={loading || uploading}
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-[#172033] placeholder:text-slate-500 outline-none focus:border-cyan-700"
            />

            <button
              type="submit"
              disabled={loading || uploading || !input.trim()}
              className="rounded-xl bg-cyan-700 px-5 py-3 font-semibold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </section>

        {/* Scenario Practice */}
        <div className="mt-5 rounded-xl border border-cyan-200 bg-cyan-50 p-4">
          <h3 className="font-bold text-[#142544]">
            Ready to test your understanding?
          </h3>

          <p className="mt-1 text-sm leading-6 text-[#374151]">
            Understanding a concept is only the first step.
            Can you apply it when the situation changes?
          </p>

          <button
            onClick={goToAssessments}
            className="mt-3 font-bold text-cyan-800 hover:text-cyan-950 hover:underline"
          >
            Start Scenario-Based Practice →
          </button>
        </div>

      </div>
    </main>
  );
}
