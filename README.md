# Edvinci AI

**Can you use what you learn when the situation changes?**

Edvinci AI is an AI-powered learning and assessment platform designed to help college students move beyond memorisation and develop the ability to apply concepts in unfamiliar situations.

Instead of testing students only with conventional questions, Edvinci AI uses paired scenario-based assessments to evaluate whether students can transfer their understanding from a familiar problem to a new context.

## Key Features

### 1. AI Learning Tutor
- Ask academic questions and receive AI-generated explanations.
- Continue conversations with contextual follow-up questions.
- Supports English and Hindi.
- Upload PDF study materials and ask questions based on their content.

### 2. PDF-Based Learning
- Upload PDF study materials.
- Extract text from uploaded documents.
- Use the uploaded material as context for AI Tutor responses.
- Generate assessments based on uploaded study material.

### 3. Paired Concept Transfer Assessment
The central feature of Edvinci AI.

Each assessment contains two scenarios:

- **Case A – Familiar Context:** Tests understanding of a concept in a familiar situation.
- **Case B – Unfamiliar Context:** Tests whether the student can apply the same concept in a different situation.

The AI evaluator analyses both answers and evaluates:
- Concept understanding
- Reasoning
- Application
- Accuracy

Each dimension is scored out of 25, giving a total score out of 100 for each case.

The platform also calculates the **Transfer Gap**, which represents the difference between the Case A and Case B scores.

### 4. AI-Powered Feedback
Students receive:
- Evaluation of their answers.
- Explanations of their scores.
- Identification of misconceptions.
- Suggestions for improvement.

### 5. Assessment History
- View previously completed assessments.
- Review previous answers and feedback.
- Access saved assessment results.

### 6. Progress Tracking
- View completed and in-progress assessments.
- Track average Case A and Case B scores.
- Monitor the average transfer gap.
- View overall assessment performance.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Backend | Python, FastAPI |
| Database | MySQL |
| AI Integration | LLM API integration |
| PDF Processing | PyPDF |
| Authentication | Token-based authentication |

## Project Structure

```text
EdvinciAI/
│
├── ai/
│   ├── llm_client.py
│   ├── question_generator.py
│   └── __init__.py
│
├── backend/
│   ├── main.py
│   └── routes/
│       ├── assessment.py
│       ├── auth.py
│       └── learn.py
│
├── database/
│   └── db.py
│
├── frontend/
│   ├── app/
│   │   ├── assessments/
│   │   ├── assessment-history/
│   │   ├── learn/
│   │   └── page.tsx
│   ├── package.json
│   └── ...
│
├── utils/
│   ├── auth.py
│   └── scoring.py
│
├── test_question_generator.py
├── .env.example
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

Install the following:

- Python
- Node.js and npm
- MySQL Server
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/aparnabitla2011-rgb/EdvinciAI.git
```

Navigate into the project:

```bash
cd EdvinciAI
```

### 2. Backend Setup

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```cmd
.venv\Scripts\activate.bat
```

Install Python dependencies:

```bash
python -m pip install -r requirements.txt
```

### 3. Database Setup

Make sure your MySQL server is running.

Create the database configured for your project:

```sql
CREATE DATABASE your_database_name;
```

Configure the MySQL connection settings in your local `.env` file.

The application uses these database configuration fields:

```env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=your_mysql_username
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=your_database_name
```

Use the actual database name and credentials configured on your machine.

### 4. Environment Configuration

Create your local `.env` file using `.env.example` as a reference.

Configure the authentication secret and the AI provider credentials required by `ai/llm_client.py`.

**Important:** Never commit `.env` files, passwords, authentication secrets, or API keys to GitHub.

### 5. Start the Backend

From the project root:

```bash
python -m uvicorn backend.main:app --reload
```

Backend API:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 6. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Frontend:

```text
http://localhost:3000
```

## How Edvinci AI Works

1. **Learn:** Students enter a topic or upload study material.
2. **Understand:** The AI Tutor explains concepts and answers questions.
3. **Apply:** Students attempt a familiar scenario.
4. **Transfer:** Students solve a new scenario based on the same underlying concept.
5. **Evaluate:** AI evaluates both answers using a structured rubric.
6. **Improve:** Students receive feedback and can track their progress.

## Core Innovation

Traditional assessments often measure whether students can recall information or solve familiar textbook problems.

Edvinci AI focuses on a different question:

**Can a student apply the same concept when the situation changes?**

By comparing performance across familiar and unfamiliar scenarios, Edvinci AI aims to make conceptual understanding and knowledge transfer more visible.

## Target Users

College students who want to:
- Strengthen conceptual understanding.
- Practise real-world problem-solving.
- Identify gaps in their reasoning.
- Improve their ability to apply academic knowledge.

## Current Scope

Edvinci AI is a hackathon prototype focused on AI-assisted learning, paired concept-transfer assessments, automated feedback, assessment history, and progress tracking.

## Repository

GitHub: https://github.com/aparnabitla2011-rgb/EdvinciAI
