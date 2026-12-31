# BriefReady — Zero-Assumption Project Brief Auditor

> Know what the client has **not** told you, before you quote or write code.

BriefReady turns messy WhatsApp, email, or DM client messages into a **quote-verified project brief**. Unlike generic AI prompts that silently guess page counts, budgets, or deadlines, BriefReady enforces a deterministic **Quote-Gate** on the backend so no invented requirement can ever sneak into `Confirmed`.

---

## Live Links
- **Frontend (Vercel):** `https://briefready-eight-phi.vercel.app/`
- **Backend API (Render):** ` https://briefready-backend-6zv8.onrender.com`
- **Health Check:** `/api/health`

*(Deploy hone ke baad upar ke dono placeholder links replace kar dena.)*

---

## Why BriefReady? (The Problem)
When a freelancer receives a vague message like *"I need a modern bakery website with our menu, need it quickly"*, typical AI tools invent extra scope (5 pages, Razorpay checkout, 14-day timeline). That leads to unpaid scope creep and unhappy clients.

**BriefReady fixes this with a 4-stage pipeline:**
1. **Deterministic Rule Scan** — Flags subjective/vague words (`modern`, `quickly`, `simple`, `jaldi`, `basic`) and checks for missing essentials (budget, deadline, pages, auth/payment, content owner).
2. **AI Extraction (Gemini API)** — Extracts candidate requirements strictly as JSON with word-for-word source quotes.
3. **Quote-Gate Verification** — Backend verifies that every `Confirmed` quote **actually exists** in the original client message. Anything unverified is automatically downgraded to `Missing`.
4. **Actionable Brief + Post-Build Audit** — Generates copy-ready WhatsApp/Email clarification questions, a Markdown brief, an offline Scope Helpdesk, and a GitHub Repo vs. Brief Auditor.

---

## Key Features
- **Brief Readiness Score (0–100%)** — Visual hero metric that updates live as open gaps are ticked off or client replies are added.
- **Live Quote Highlighting** — Click any Confirmed/Unclear card to highlight the exact phrase in the original message.
- **Live Quote-Gate Guardrail Test** — One-click demo that injects a hallucinated AI claim and shows the backend blocking it.
- **Naive AI vs. BriefReady Comparison** — Side-by-side proof of what generic AI guesses vs. what BriefReady verifies.
- **Client Reply Simulator** — Append a client reply and watch the Readiness Score jump in real time.
- **Scope Creep Risk Estimator (₹)** — Calculates a recommended pricing buffer based on unresolved gaps.
- **Interactive Scope Helpdesk (Offline)** — 6 problem categories × 4 real freelancing situations (24 instant action plans, zero API failure).
- **Repo vs. Brief Auditor** — Paste a public GitHub repo URL to check which brief items appear in the project files/README.
- **Privacy-First** — No database; drafts stay in browser `localStorage`.

---

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS (8-point grid, 4-size type scale, layered glassmorphism)
- **Backend:** Node.js, Express
- **AI & Verification:** Gemini API (`gemini-2.5-flash` / `2.0-flash` / `1.5-flash` fallback) + deterministic Quote-Gate (`rules.js`)
- **Deployment:** Vercel (frontend) + Render (backend)

---

## Project Structure
```text
briefready/
├── backend/
│   ├── server.js          # Express API (/api/analyze, /api/chat, /api/audit-repo, /api/health)
│   ├── rules.js           # Deterministic vague-word scanner & Quote-Gate
│   ├── test-quotes.js     # Automated Quote-Gate & fallback tests
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Complete BriefReady UI
│   │   └── index.css      # Tailwind CSS entry
│   ├── vite.config.js     # Local /api proxy
│   ├── vercel.json        # Production /api rewrite to Render backend
│   └── package.json
├── .gitignore
└── README.md