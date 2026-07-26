# SnapCV

**AI-powered resume builder that roasts your resume, scores it against ATS, and tailors it to any job description — in real time.**

🔗 **Live:** [snap-cv-ebon.vercel.app](https://snap-cv-ebon.vercel.app/)

---

## What it does

SnapCV is a full-stack resume tool built around one idea: most resume feedback is vague and useless. SnapCV gives you specific, brutal, actionable feedback powered by an LLM — then lets you fix and export in one place.

Four AI features, each solving a different problem:

- **Roast Mode** — A brutally honest senior-engineer review. Every problem comes paired with the exact fix, not just criticism.
- **ATS Checker** — Scores your resume against a job description (0–100), surfaces matched and missing keywords, and gives you one concrete improvement.
- **Job Analyzer** — Reads a job post against your resume and tells you what to emphasize, what to cut, a tailored summary, and an honest fit verdict.
- **AI Section Rewrite** — Rewrites any resume section into tight, ATS-optimized, action-verb-driven content.

Plus a live editor with real-time preview and one-click PDF export.

---

## Architecture

The interesting part isn't the React UI — it's how the LLM calls are handled.

```
React (CRA)  ──►  /api/generate  ──►  Groq LLM API
  frontend       serverless fn         (llama-3.3-70b)
```

**The API key never touches the client.** All LLM calls route through a serverless proxy (`api/generate.js`) that injects the key server-side from an environment variable. The browser only ever talks to the app's own origin — the Groq credential is never exposed in the bundle, in network requests, or anywhere a user can reach it.

This started as an Express proxy running locally, then migrated to a Vercel serverless function for zero-config deployment with the same security guarantee.

### Structured LLM output

Every AI feature needs machine-readable output, not prose. Each prompt instructs the model to return raw JSON, and the client defensively strips any stray markdown fences before parsing — so a model that occasionally wraps its answer in ```` ```json ```` doesn't break the UI.

---

## Tech stack

| Layer | Tools |
|-------|-------|
| Frontend | React 19, Create React App |
| AI proxy | Vercel Serverless Functions |
| LLM | Groq API (Llama 3.3 70B) |
| Export | jsPDF, html2canvas |
| Hosting | Vercel |

---

## Running locally

```bash
# 1. Clone
git clone https://github.com/Shahazadi-Shaguftha-Syed/SnapCv.git
cd SnapCv

# 2. Install
npm install

# 3. Add your Groq API key
echo "GROQ_API_KEY=your_key_here" > .env

# 4. Run with the serverless function locally
npm i -g vercel
vercel dev
```

Get a free Groq API key at [console.groq.com](https://console.groq.com).

> **Note:** Use `vercel dev`, not `npm start` — the app depends on the `/api/generate` serverless function, which `npm start` alone won't run.

---

## Project structure

```
SnapCv/
├── api/
│   └── generate.js        # Serverless LLM proxy — keeps the API key server-side
├── src/
│   ├── components/
│   │   ├── RoastMode.jsx
│   │   ├── ATSChecker.jsx
│   │   ├── JobAnalyzer.jsx
│   │   ├── Form.jsx
│   │   ├── ResumePreview.jsx
│   │   └── DownloadBtn.jsx
│   ├── ai.js              # All four AI feature functions + prompt engineering
│   └── App.js
├── vercel.json            # SPA routing config
└── package.json
```

---

## Roadmap

- [ ] UI overhaul — cleaner editor, better mobile layout
- [ ] More resume templates
- [ ] Save/load resumes
- [ ] Cover letter generation

---

## Author

**Shahazadi Shaguftha Syed** — [GitHub](https://github.com/Shahazadi-Shaguftha-Syed)

Built as a learning project in full-stack development and applied LLM integration.
