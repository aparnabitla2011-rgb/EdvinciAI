# Edvinci AI

**Learn it. Understand it. Apply it.**

Edvinci AI is an AI-powered learning platform designed to help college
students move beyond memorizing textbook answers and build the ability
to apply concepts in unfamiliar situations.

Its central idea is **concept transfer**: checking whether a student can
use a learned concept when the context changes.

## The Problem

Students may be able to answer familiar textbook questions but struggle
when the same concept appears in an unfamiliar or realistic situation.
Practice that focuses only on recalling information may not reveal
whether a student can apply what they have learned.

## The Solution

Edvinci AI combines an AI academic tutor with scenario-based
assessments.

-   The tutor helps students understand academic concepts and ask
    follow-up questions.
-   Students can provide study material or ask questions without
    uploading material.
-   The assessment experience is designed to evaluate understanding in
    both familiar and unfamiliar contexts.

## Implemented Features

The following features are part of the current application:

### 1. AI Academic Tutor

-   Students can ask academic questions and receive explanations with
    examples.
-   The tutor can answer general academic questions when no study
    material is uploaded.
-   Students can ask follow-up questions within a conversation.

### 2. PDF Study-Material Support

-   Students can upload PDF study material.
-   They can ask questions using the uploaded document as reference.
-   The tutor is instructed to prioritize the document when relevant and
    to say when requested information is not present.

### 3. Scenario-Based Assessment

-   Assessment generation and evaluation are implemented.
-   The assessment approach uses familiar and unfamiliar contexts to
    examine application of a concept.
-   The goal is to identify whether students can transfer understanding
    beyond a familiar textbook-style question.

### 4. Structured Evaluation and Feedback

Assessment responses are evaluated across four dimensions, each
contributing up to 25 points:

  Evaluation dimension      Maximum score
  ----------------------- ---------------
  Concept understanding                25
  Reasoning                            25
  Application                          25
  Accuracy                             25
  **Total**                       **100**

The assessment experience provides scores and feedback intended to help
students identify areas for improvement.

### 5. Assessment History and Progress

-   Students can view previous assessment records.
-   A progress page summarizes assessment performance.

### 6. Student Accounts

-   Student registration and login are implemented.
-   The application uses authenticated access for student features.

## How It Works

1.  Register or log in.
2.  Open the Learn section.
3.  Ask an academic question directly, or upload a PDF and ask questions
    about its content.
4.  Ask follow-up questions to clarify the explanation.
5.  Open the assessment experience.
6.  Complete the generated assessment.
7.  Review the evaluation, feedback, history, and progress.

## Concept-Transfer Assessment

The central learning approach is **concept transfer**.

The assessment is designed around two contexts involving the same
underlying concept:

-   **Familiar context:** An academic or classroom-style question.
-   **Unfamiliar context:** A realistic or less familiar scenario
    requiring the student to apply the same concept in a different
    situation.

The purpose is to look beyond recall and examine how students reason and
apply what they know.

## Technology Stack

  Layer                 Technology
  --------------------- -----------------------------------
  Frontend              Next.js, React, TypeScript
  Backend               Python, FastAPI
  Database              MySQL-compatible cloud database
  AI integration        Gemini, Groq, and OpenRouter APIs
  PDF processing        pypdf
  Frontend deployment   Vercel
  Backend deployment    Render
  Source control        Git and GitHub

## Features Not Yet Implemented or Not Yet Verified

The following items should not be considered available features in the
current version:

-   **Voice-based answers:** Voice input and voice-based answer
    submission are not implemented.
-   **DOC/DOCX upload:** The current study-material upload supports PDF;
    Word document upload is not implemented.
-   **Full RAG pipeline:** The project does not currently implement a
    complete retrieval-augmented generation pipeline using document
    chunking, embeddings, and vector-database retrieval.
-   **Weekly real-world problem challenges:** A recurring weekly
    challenge system is not implemented.
-   **Weekly leaderboard:** A leaderboard for weekly challenge solutions
    is not implemented.
-   **Verified bilingual tutoring:** English and Hindi can be selected
    in the interface, but end-to-end Hindi response quality has not yet
    been validated. Hindi support should therefore not be treated as
    fully verified.

## Future Scope

Potential improvements include:

-   Voice-based question and answer interaction.
-   Support for additional study-material formats such as DOC and DOCX.
-   A complete RAG pipeline for more targeted retrieval from larger
    study materials.
-   Weekly real-world problem challenges.
-   A leaderboard based on challenge performance.
-   End-to-end testing and improvement of Hindi tutoring.
-   Further improvements to assessment personalization and learning
    analytics.

These are future possibilities, not claims about the current
implementation.

## Live Application and Source Code

-   **Live website:** https://edvinci-ai.vercel.app
-   **GitHub repository:**
    https://github.com/aparnabitla2011-rgb/EdvinciAI

## Local Setup

### Prerequisites

-   Python
-   Node.js and npm
-   A MySQL-compatible database
-   API keys for the AI providers configured by the backend

### 1. Clone the repository

``` bash
git clone https://github.com/aparnabitla2011-rgb/EdvinciAI.git
cd EdvinciAI
```

### 2. Set up the backend

Create and activate a virtual environment:

``` bash
python -m venv .venv
```

On Windows:

``` bash
.venv\Scripts\activate
```

Install the backend dependencies:

``` bash
pip install -r requirements.txt
```

Configure the environment variables expected by the backend in a local
`.env` file. Do not commit API keys, database passwords, or other
secrets.

Start the backend from the repository root:

``` bash
uvicorn backend.main:app --reload
```

The API should be available at:

``` text
http://127.0.0.1:8000
```

### 3. Set up the frontend

Open a second terminal:

``` bash
cd frontend
npm install
```

Configure the frontend environment variable to point to the backend:

``` env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Start the frontend:

``` bash
npm run dev
```

Open the local URL printed by Next.js in the terminal.

## Deployment

The application uses separate deployments:

-   The frontend is deployed on Vercel.
-   The backend is deployed on Render.
-   GitHub is used for source control, with deployment configured from
    the `main` branch.

The deployed frontend must use the deployed backend URL through its
environment configuration.

## Limitations

-   Tutor responses depend on the availability and configuration of the
    connected AI providers.
-   AI-generated scores and feedback are intended as learning guidance,
    not formal academic grading.
-   PDF-based context support should not be described as a complete
    vector-search RAG system.
-   Hindi response quality requires end-to-end validation before it can
    be claimed as fully supported.

## Project Goal

Edvinci AI aims to help students answer a more meaningful question:

**Can you use what you learn when the situation changes?**
