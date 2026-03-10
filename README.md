# LLM Comparison Engine

A full-stack evaluation platform for testing and comparing LLM outputs against expected results. Build test suites, run evaluations against **Google Gemini 2.5 Pro**, score responses using multiple strategies, and compare results across versions — all from a unified dashboard.

---

## Features

- **Test Suite Management** — Create, edit, and delete evaluation suites with configurable system prompts, scoring methods, and concurrency limits.
- **Prompt CRUD + CSV Import** — Add prompts individually or bulk-import via CSV (`prompt`, `expected` columns).
- **Evaluation Runs** — Fire-and-forget background pipeline with concurrency control and exponential-backoff retries.
- **4 Scoring Methods** — Exact match, keyword/contains (with stemming), regex, and LLM-as-judge.
- **Real-time Polling** — Dashboard polls every 2 seconds while a run is in progress.
- **Version Comparison** — Tag runs with version labels and compare results side-by-side with diff view.
- **Export** — Download results as CSV or JSON.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org/) (App Router) |
| Language | TypeScript 5 |
| UI | React 19, Tailwind CSS 4, Radix UI primitives |
| Icons | Lucide React |
| Database | SQLite ( Prisma ORM) |
| LLM Provider | Google Gemini 2.5 Pro (`@google/generative-ai`) |
| CSV Parsing | PapaParse |
| Diff View | `diff` library |
| Linting | ESLint 9 + eslint-config-next |

---



## Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **npm** (or yarn / pnpm)
- A **Google Gemini API key** — get one at [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd llm_comparision_engine
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
DATABASE_URL="file:./dev.db"
GEMINI_API_KEY="your-gemini-api-key-here"
```

Replace `your-gemini-api-key-here` with your actual Gemini API key.

### 4. Set up the database

```bash
npx prisma generate
npx prisma db push
```

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Build for production

```bash
npm run build
npm start
```

---


## Scoring Methods

| Method | Description | Pass Threshold |
|--------|-------------|----------------|
| `exact` | Whitespace-normalized, case-insensitive exact match | 100% |
| `contains` | Keyword matching with stemming and partial-word matching | 70% (explicit list) / 50% (auto-extracted) |
| `regex` | Regex pattern match against output | 100% |
| `llm-judge` | Uses Gemini to score output 0–100 with reasoning | 70% |

---

## CSV Format for Prompt Import

Upload a CSV file with the following columns:

```csv
prompt,expected
"Summarize photosynthesis","plants, sunlight, energy, carbon dioxide"
"What is 2+2?","4"
```

---

## License

This project is for evaluation and educational purposes.
