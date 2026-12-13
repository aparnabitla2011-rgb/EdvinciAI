# Edvinci AI

**Learn it. Understand it. Apply it.**

Edvinci AI is an AI-powered learning platform designed to help college
students move beyond memorizing textbook answers and build the ability
to apply concepts in unfamiliar situations.

Instead of acting only as a chatbot, Edvinci AI combines an academic
tutor with scenario-based assessments that examine whether a student can
transfer what they have learned to a new context.

## Problem

Students may be able to answer familiar textbook questions but struggle
when the same concept appears in a real-world or unfamiliar situation.
Traditional practice often focuses on recalling information rather than
checking whether students can apply their understanding.

## Solution

Edvinci AI supports students through two connected learning experiences:

1.  **AI Tutor:** Students can ask academic questions, receive
    explanations and examples, and use their study material as context.
2.  **Concept-transfer assessment:** Students answer a familiar academic
    case and an unfamiliar scenario based on the same underlying
    concept. Their responses are evaluated to help identify gaps between
    knowing a concept and applying it.

## Key Features

-   **AI academic tutor:** Ask questions about academic concepts and
    receive explanations with practical examples.
-   **Study-material support:** Upload a PDF and ask questions using its
    content as reference.
-   **General knowledge support:** Ask questions even when no study
    material has been uploaded.
-   **Scenario-based assessment:** Practice with familiar and unfamiliar
    cases designed around the same concept.
-   **Structured evaluation:** Responses are assessed across four
    dimensions:
    -   Concept understanding
    -   Reasoning
    -   Application
    -   Accuracy
-   **Feedback and improvement:** Receive scores, explanations,
    misconception feedback, and suggestions for improvement.
-   **Assessment history:** Review previously completed assessments.
-   **Progress tracking:** View assessment performance and
    concept-transfer progress.
-   **Student accounts:** Register and log in to access the learning
    experience.

> Language selection for English and Hindi is available in the
> interface. End-to-end Hindi response quality should be tested before
> describing it as fully validated bilingual support.

## How It Works

1.  Register or log in to Edvinci AI.
2.  Open the Learn section.
3.  Ask a question directly, or upload a PDF and ask questions about its
    content.
4.  Review the tutor's explanation and ask follow-up questions.
5.  Move to the assessment experience.
6.  Answer the familiar and unfamiliar scenario questions.
7.  Review the evaluation, feedback, assessment history, and progress.

## Assessment Approach

The central idea behind Edvinci AI is **concept transfer**.

A student is not evaluated only on whether they can repeat a definition
or solve a familiar question. The assessment compares performance across
two contexts:

-   **Case A --- Familiar context:** An academic or classroom-style
    question.
-   **Case B --- Unfamiliar context:** A realistic scenario that
    requires applying the same underlying concept in a different
    situation.

Each response is evaluated using four dimensions, each contributing up
to 25 points:

  Evaluation dimension      Maximum score
  ----------------------- ---------------
  Concept understanding                25
  Reasoning                            25
  Application                          25
  Accuracy                             25
  **Total**                       **100**

The assessment feedback is intended to help students understand not only
their score, but also where their reasoning or application needs
improvement.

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

## Live Application

-   **Live website:** https://edvinci-ai.vercel.app
-   **GitHub repository:**
    https://github.com/aparnabitla2011-rgb/EdvinciAI

## Local Setup

### Prerequisites

-   Python
-   Node.js and npm
-   A MySQL-compatible database
-   API keys for the AI providers configured by the project

### 1. Clone the repository

``` bash
git clone https://github.com/aparnabitla2011-rgb/EdvinciAI.git
cd EdvinciAI
```

### 2. Configure the backend

Create and activate a Python virtual environment:

``` bash
python -m venv .venv
```

On Windows:

``` bash
.venv\Scripts\activate
```

Install backend dependencies:

``` bash
pip install -r requirements.txt
```

Create a `.env` file using the environment variable names expected by
the backend configuration. Do not commit API keys, database passwords,
or other secrets.

Start the backend from the repository root:

``` bash
uvicorn backend.main:app --reload
```

The API should be available at:

``` text
http://127.0.0.1:8000
```

### 3. Configure the frontend

Open a second terminal:

``` bash
cd frontend
npm install
```

Create the frontend environment configuration and set the backend URL:

``` env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Start the frontend:

``` bash
npm run dev
```

Open the local URL printed by Next.js in the terminal (commonly
`http://localhost:3000`).

## Deployment

The project uses separate deployments:

-   The frontend is deployed on Vercel.
-   The backend is deployed on Render.

The production frontend must be configured with the deployed backend URL
through its environment variables. Automatic deployment is configured
from the GitHub `main` branch.

## Current Scope and Limitations

-   Tutor answers depend on the availability and configuration of the
    connected AI providers.
-   PDF question answering uses the uploaded document as context; this
    README does not claim a full vector-database retrieval-augmented
    generation (RAG) pipeline.
-   English and Hindi are selectable in the interface, but Hindi
    behavior should be validated with real test prompts.
-   AI-generated scores and feedback are intended as learning guidance,
    not as formal academic grading.

## Project Goal

Edvinci AI aims to help students answer a more meaningful question:

**Can you use what you learn when the situation changes?**
