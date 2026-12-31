export const VAGUE_TERMS = [
  { word: "modern", question: "What specific visual style or reference websites do you like for 'modern'?" },
  { word: "simple", question: "Which exact features do you want included to keep it 'simple'?" },
  { word: "basic", question: "Can you list the exact 'basic' features you expect in version 1?" },
  { word: "quickly", question: "By which exact calendar date should this be live?" },
  { word: "jaldi", question: "Kis exact date tak website/project live chahiye?" },
  { word: "asap", question: "What is your firm deadline date for launch?" },
  { word: "soon", question: "What exact launch date are you targeting?" },
  { word: "fast", question: "Are you referring to delivery timeline or page load speed?" },
  { word: "clean", question: "Can you share 1-2 example sites whose 'clean' look you prefer?" },
  { word: "nice", question: "What design elements would make it look 'nice' to you?" },
  { word: "cheap", question: "What is your target budget range for this project?" },
  { word: "affordable", question: "What budget range are you comfortable with?" },
  { word: "sasta", question: "Aapka estimated budget range kitna hai?" }
];

export const MUST_KNOW_CHECKS = [
  {
    key: "pages",
    label: "Number of pages or screens",
    regex: /\b(\d+\s*(page|pages|screen|screens)|home|about|contact|menu|landing page|one page|single page)\b/i,
    question: "How many pages or screens should the project have?",
    priority: 1
  },
  {
    key: "auth_payment",
    label: "Login, signup, or online payments",
    regex: /\b(login|signup|sign up|auth|account|payment|checkout|razorpay|stripe|upi|order online|cart|buy)\b/i,
    question: "Do you need user login or online ordering/payments, or is it display-only?",
    priority: 1
  },
  {
    key: "content_owner",
    label: "Who provides text, photos, and logo",
    regex: /\b(i will send|we will share|content ready|photos ready|logo|copywriting|text|images|provide)\b/i,
    question: "Will you provide the final text, photos, and logo, or should I create them?",
    priority: 2
  },
  {
    key: "deadline",
    label: "Exact deadline date",
    regex: /\b(\d{1,2}\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|next monday|next week|\d+\s*days|\d+\s*weeks|\d{1,2}\/\d{1,2})\b/i,
    question: "By which exact date do you need this delivered?",
    priority: 1
  },
  {
    key: "budget",
    label: "Budget range",
    regex: /\b(rs\.?|inr|₹|\$|usd|budget|lakh|k\b|\d{4,6})\b/i,
    question: "What budget range do you have in mind for this project?",
    priority: 2
  },
  {
    key: "revisions",
    label: "Number of revisions included",
    regex: /\b(revision|revisions|changes|rounds|edits|feedback)\b/i,
    question: "How many rounds of revisions should be included before final handover?",
    priority: 3
  },
  {
    key: "done_criteria",
    label: "Definition of done / handover",
    regex: /\b(deploy|host|domain|live|source code|handover|github|vercel|netlify)\b/i,
    question: "Should I deploy it to your domain/hosting, or just hand over the source files?",
    priority: 3
  }
];

export function normalizeText(str = "") {
  return String(str)
    .toLowerCase()
    .replace(/[“”"']/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function quoteExistsInSource(sourceText, quote) {
  if (!quote || typeof quote !== "string") return false;
  const normSource = normalizeText(sourceText);
  const normQuote = normalizeText(quote);
  if (normQuote.length < 2) return false;
  return normSource.includes(normQuote);
}

export function runDeterministicScan(text) {
  const safeText = String(text || "");
  const lower = safeText.toLowerCase();

  const unclear = [];
  for (const term of VAGUE_TERMS) {
    const regex = new RegExp(`\\b${term.word}\\b`, "i");
    const match = safeText.match(regex);
    if (match) {
      unclear.push({
        id: `vague-${term.word}`,
        item: `Vague word: "${match[0]}"`,
        quote: match[0],
        reason: "Word is subjective and needs a concrete answer.",
        question: term.question,
        priority: 2,
        source: "rule"
      });
    }
  }

  const missing = [];
  for (const check of MUST_KNOW_CHECKS) {
    if (!check.regex.test(lower)) {
      missing.push({
        id: `miss-${check.key}`,
        item: check.label,
        quote: "",
        reason: "Not clearly stated in the client message.",
        question: check.question,
        priority: check.priority,
        source: "rule"
      });
    }
  }

  return { unclear, missing };
}

export function enforceQuoteGate(sourceText, aiItems) {
  const confirmed = [];
  const unclear = [];
  const missing = [];
  let downgradedCount = 0;

  for (const raw of Array.isArray(aiItems.confirmed) ? aiItems.confirmed : []) {
    if (quoteExistsInSource(sourceText, raw.quote)) {
      confirmed.push({
        id: `c-${confirmed.length + 1}`,
        item: String(raw.item || "").trim(),
        quote: String(raw.quote || "").trim(),
        reason: String(raw.reason || "Explicitly stated in the message.").trim(),
        source: "ai-verified"
      });
    } else {
      downgradedCount++;
      missing.push({
        id: `dg-${downgradedCount}`,
        item: String(raw.item || "Unverified requirement").trim(),
        quote: "",
        reason: "AI quote did not match the original message, moved to Missing.",
        question: `Can you confirm: ${String(raw.item || "this detail").trim()}?`,
        priority: 1,
        source: "quote-gate"
      });
    }
  }

  for (const raw of Array.isArray(aiItems.unclear) ? aiItems.unclear : []) {
    if (quoteExistsInSource(sourceText, raw.quote)) {
      unclear.push({
        id: `u-${unclear.length + 1}`,
        item: String(raw.item || "").trim(),
        quote: String(raw.quote || "").trim(),
        reason: String(raw.reason || "Needs clarification.").trim(),
        question: String(raw.question || `Could you clarify "${raw.quote}"?`).trim(),
        priority: Number(raw.priority) || 2,
        source: "ai-verified"
      });
    }
  }

  for (const raw of Array.isArray(aiItems.missing) ? aiItems.missing : []) {
    missing.push({
      id: `m-${missing.length + 1}`,
      item: String(raw.item || "").trim(),
      quote: "",
      reason: String(raw.reason || "Not mentioned in message.").trim(),
      question: String(raw.question || `Please clarify: ${raw.item}`).trim(),
      priority: Number(raw.priority) || 2,
      source: "ai"
    });
  }

  return { confirmed, unclear, missing, downgradedCount };
}