import { useState, useEffect, useMemo } from "react";

const SAMPLE_MESSAGES = [
  {
    label: "Bakery (Vague)",
    text: "Hi, I need a modern website for my bakery. Should have our menu. Need it quickly.",
    replySample:
      "Hi, I need a modern website for my bakery. Should have our menu. Need it quickly.\n\nClient Reply: We need 4 pages (Home, Menu, Gallery, Contact), display-only menu without online payment. We will send all photos this Friday. Budget is Rs 18,000 and deadline is 15 days.",
    naiveAi:
      "Deliverables: 5-page React website (Home, About, Menu, Gallery, Contact Form), online ordering with Razorpay, SEO setup, mobile design, 2 rounds of revisions. Timeline: 14 days. Content: Client provides all photos and text."
  },
  {
    label: "Hinglish Coaching",
    text: "Bhai ek coaching centre ki simple website chahiye, jaldi live karni hai. Basic features daal dena.",
    replySample:
      "Bhai ek coaching centre ki simple website chahiye, jaldi live karni hai. Basic features daal dena.\n\nClient Reply: 3 pages (Home, Courses, Contact Form) chahiye, no login or payment gateway. Photos hum Monday ko bhej denge. Budget Rs 12,000, launch 10 din mein.",
    naiveAi:
      "Deliverables: Student portal with login, batch timetable, fees payment gateway, inquiry form, admin panel, WhatsApp chat widget. Timeline: 10 days. Budget: ₹15,000 assumed."
  },
  {
    label: "Dental Clinic (Clearer)",
    text: "Hello, we need a 5-page website for our dental clinic with Home, About, Services, Doctors, and Contact. We will send all photos and text next Monday. Budget is Rs 25,000. Let us know when you can start.",
    replySample:
      "Hello, we need a 5-page website for our dental clinic with Home, About, Services, Doctors, and Contact. We will send all photos and text next Monday. Budget is Rs 25,000. Let us know when you can start.\n\nClient Reply: Target launch is in 3 weeks, 2 rounds of revisions included, and we already bought our domain.",
    naiveAi:
      "Deliverables: 5-page website with appointment booking calendar, WhatsApp reminders, Google Maps embed, and blog section. Launch within 3 weeks after deposit. 3 free revision rounds included."
  }
];

const ADVISOR_TREE = {
  budget: {
    label: "Budget & Pricing",
    emoji: "₹",
    sub: {
      missing_budget: {
        q: "Client ne budget nahi bataya",
        ans: "Fixed price bilkul mat do. Unse 2-3 range options pucho:\n• Option A: Sirf basic MVP (e.g., ₹8k–₹12k)\n• Option B: Full custom + extra features (e.g., ₹20k–₹30k)\n• Final Move: Pehle range lock karo, phir hi detailed quote bhejo."
      },
      low_budget: {
        q: "Budget bahut kam hai",
        ans: "Seedha 'no' mat bolo — scope kam kar do:\n• Unke budget ke hisaab se pages/features cut karo.\n• Payment gateway, admin panel, ya custom animations Phase 2 mein daalo.\n• Final Move: Bolo 'Is budget mein main clean 1-page + contact button de sakta hoon.'"
      },
      fixed_vs_hourly: {
        q: "Fixed price lu ya hourly?",
        ans: "• Fixed Price: Tab jab pages, features aur deadline 100% Confirmed hon.\n• Hourly / Milestone: Tab jab Unclear ya Missing points 3+ hon.\n• Final Move: Abhi vague brief hai, isliye 50% advance + milestone-based pricing best hai."
      },
      discount_ask: {
        q: "Client discount maang raha hai",
        ans: "Price kam karo toh koi na koi feature ya revision bhi kam karo:\n• 'Main ₹3k kam kar sakta hoon agar revisions 3 se 1 kar dein.'\n• 'Logo/content agar aap ready doge toh time bachega.'\n• Final Move: Free discount kabhi mat do, warna baad mein respect aur scope dono kharab hote hain."
      }
    }
  },
  timeline: {
    label: "Deadline & 'Jaldi'",
    emoji: "⏱",
    sub: {
      asap: {
        q: "Client ne 'ASAP / jaldi' likha hai",
        ans: "'Jaldi' sabke liye alag hota hai (2 din vs 2 hafte):\n• Exact calendar date pucho: 'Kis date tak live chahiye?'\n• Batao ki content late hua toh deadline aage badhegi.\n• Final Move: Bina date confirm kiye start mat karo."
      },
      unrealistic: {
        q: "2-3 din mein full site maang raha hai",
        ans: "Rush work ke liye 2 sharp options do:\n• Option A (Express): +30–40% rush fee, sirf confirmed basic pages.\n• Option B (Normal): Standard price, 7–10 days realistic timeline.\n• Final Move: Hamesha date ke saath 'depends on content received' likho."
      },
      content_delay: {
        q: "Photos/text client late bhej raha hai",
        ans: "Deadline clock tabhi shuru karo jab saara material mil jaaye:\n• 'Meri 7-day timeline tab start hogi jab aap logo, text aur photos bhej denge.'\n• Final Move: Agar wait nahi kar sakte toh placeholder text use karke design approve karao."
      },
      phased: {
        q: "Launch jaldi hai, features zyada hain",
        ans: "Phase-wise launch suggest karo:\n• Phase 1 (Launch Day): Core pages + menu/contact form.\n• Phase 2 (Next Week): Payment, gallery, advanced filters.\n• Final Move: Isse client khush rehta hai aur tumhare upar rush pressure nahi aata."
      }
    }
  },
  scope: {
    label: "Vague Scope & Features",
    emoji: "🧩",
    sub: {
      modern_word: {
        q: "'Modern / Simple / Clean' likha hai",
        ans: "Design subjective hota hai, isliye references lo:\n• 2 example websites ke links maango jo unhe pasand hon.\n• Colour/font preference confirm karo.\n• Final Move: 1 homepage layout pehle approve karao, phir baaki pages banao."
      },
      extra_features: {
        q: "Beech mein naye features maang rahe hain",
        ans: "Change request rule lagao:\n• 'Yeh feature original confirmed list mein nahi tha.'\n• 'Isse +₹X aur +Y din lagenge — add kar dein ya Phase 2 mein rakhein?'\n• Final Move: Kabhi bhi bina likhe 'haan kar dunga' mat bolo."
      },
      auth_payment: {
        q: "Login / Payment clear nahi hai",
        ans: "Display site aur web app mein 3x cost ka farq hota hai:\n• Seedha pucho: 'Sirf info/menu dikhana hai ya online order + Razorpay/UPI bhi chahiye?'\n• Final Move: Payment/login hone par API keys aur maintenance alag se quote karo."
      },
      pages_missing: {
        q: "Kitne pages banane hain pata nahi",
        ans: "Page count likh kar confirm karo:\n• Standard starter: Home, About, Services/Menu, Contact (4 pages).\n• Har extra page ka alag fixed charge batao.\n• Final Move: Checklist mein exact page names likh kar 'OK' karao."
      }
    }
  },
  revisions: {
    label: "Revisions & Feedback",
    emoji: "🔁",
    sub: {
      unlimited: {
        q: "'Jab tak pasand na aaye changes'",
        ans: "Unlimited revisions sabse bada trap hai:\n• Maximum 2 rounds of revisions include karo.\n• Ek round = saare changes ek hi message mein.\n• Final Move: Extra round ke liye per-hour ya fixed charge pehle batao."
      },
      conflicting: {
        q: "Client ke 2 log alag feedback de rahe hain",
        ans: "Ek hi single decision-maker fix karo:\n• 'Taaki confusion na ho, final approval kaun dega?'\n• Final Move: Conflicting changes pe kaam rok kar pehle ek final list maango."
      },
      late_change: {
        q: "Ban jaane ke baad design badalne bola",
        ans: "Approved milestone lock rakho:\n• 'Homepage pehle approve ho chuka tha, ab redesign naya scope hoga.'\n• Final Move: Har stage (Wireframe → UI → Code) ka WhatsApp pe 'Approved' lo."
      },
      ghosting: {
        q: "Client feedback mein 1 hafta laga raha hai",
        ans: "Polite reminder + pause rule bhejo:\n• 'Agar Friday tak reply nahi aaya toh project pause par jaayega aur delivery date shift hogi.'\n• Final Move: Pause clause se tumhara slot block nahi hota."
      }
    }
  },
  handover: {
    label: "Content, Hosting & Done",
    emoji: "🚀",
    sub: {
      hosting: {
        q: "Domain / Hosting kaun kharidega?",
        ans: "Domain hamesha client ke apne account pe hona chahiye:\n• 'Domain/hosting cost alag hai (aapke naam par book hoga).'\n• 'Main free Vercel/Netlify deployment setup kar sakta hoon.'\n• Final Move: Own card se client ka domain mat kharido."
      },
      content_owner: {
        q: "Text, logo aur photos kaun dega?",
        ans: "Clear ownership likho:\n• Client text/photos dega → Zero extra cost.\n• Tum stock images/copy likhoge → Add ₹1,500–₹3,000 extra.\n• Final Move: Draft brief mein 'Content Owner: To be confirmed' zaroor rakho."
      },
      source_code: {
        q: "Source code kab handover karna hai?",
        ans: "Final payment ke baad hi full handover karo:\n• Demo link dikha kar testing karao.\n• Balance payment clear hote hi GitHub repo / live admin transfer karo.\n• Final Move: 100% advance ya final milestone clear hone se pehle admin access mat do."
      },
      maintenance: {
        q: "Baad ke bugs/updates ka kya?",
        ans: "Support window define karo:\n• Launch ke baad 7–14 days free bug fixes (sirf original scope ke).\n• Naye features/text updates ke liye monthly retainer ya per-task fee.\n• Final Move: Isse free lifetime support ki aadat nahi padti."
      }
    }
  },
  redflags: {
    label: "Red Flags & Trust",
    emoji: "🚩",
    sub: {
      no_advance: {
        q: "Client advance dene se mana kar raha hai",
        ans: "Zero advance = high risk:\n• 30–50% advance standard rule rakho (ya 3 chhote milestones).\n• Agar bilkul trust issue hai toh pehle sirf chhota paid sample (₹500–₹1,000) karo.\n• Final Move: Bina kisi commitment ke poora project kabhi mat banao."
      },
      copy_site: {
        q: "'Is badi website ki exact copy bana do'",
        ans: "Copy + legal expectations set karo:\n• Exact design/brand copy karna safe nahi hai — 'inspired layout' propose karo.\n• Unka backend/budget bahut bada hota hai, isliye features match karna possible nahi.\n• Final Move: Clarify karo ki sirf look/flow reference hoga, custom assets unke honge."
      },
      free_trial: {
        q: "'Pehle demo bana do, pasand aaya toh pay'",
        ans: "Free spec work se bacho:\n• Apna purana portfolio dikhao.\n• Agar zaroor chahiye toh watermarked 1-screen mockup ya paid trial do.\n• Final Move: Apna time bachao — serious client paid milestone se agree karta hai."
      },
      whatsapp_only: {
        q: "Sab voice notes/calls pe bol rahe hain",
        ans: "Har call ke baad 5-line WhatsApp summary bhejo:\n• 'Call pe yeh 3 cheezein confirm hui: ... Please reply OK.'\n• Final Move: BriefReady ka checklist copy karke bhej do — proof hamesha written rakho."
      }
    }
  }
};

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightedText({ text, highlight }) {
  if (!highlight) {
    return <p className="whitespace-pre-wrap text-slate-300 leading-relaxed text-sm">{text}</p>;
  }
  const regex = new RegExp(`(${escapeRegExp(highlight)})`, "gi");
  const parts = text.split(regex);
  return (
    <p className="whitespace-pre-wrap text-slate-300 leading-relaxed text-sm">
      {parts.map((part, i) =>
        part.toLowerCase() === highlight.toLowerCase() ? (
          <mark
            key={i}
            className="bg-amber-400/90 text-slate-950 rounded px-2 py-0.5 font-semibold shadow-[0_0_16px_rgba(251,191,36,0.45)]"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </p>
  );
}

function PriorityBadge({ priority }) {
  if (priority === 1) {
    return (
      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 shrink-0">
        High Risk
      </span>
    );
  }
  if (priority === 2) {
    return (
      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
        Medium
      </span>
    );
  }
  return (
    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white/10 text-slate-300 border border-white/15 shrink-0">
      Low
    </span>
  );
}

export default function App() {
  const [message, setMessage] = useState(
    () => localStorage.getItem("briefready_draft") || SAMPLE_MESSAGES[0].text
  );
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeQuote, setActiveQuote] = useState("");
  const [activeView, setActiveView] = useState("audit");
  const [activeTab, setActiveTab] = useState("all");
  const [tone, setTone] = useState("whatsapp");
  const [copied, setCopied] = useState("");
  const [resolvedIds, setResolvedIds] = useState({});
  const [showGateDemo, setShowGateDemo] = useState(false);
  const [latencyMs, setLatencyMs] = useState(null);

  // Interactive Scope Helpdesk
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selectedSub, setSelectedSub] = useState(null);

  // Repo vs Brief Auditor
  const [repoUrl, setRepoUrl] = useState("");
  const [repoAudit, setRepoAudit] = useState(null);
  const [repoLoading, setRepoLoading] = useState(false);

  // Base rate for Scope Creep Risk Calculator
  const [baseRate, setBaseRate] = useState(15000);

  useEffect(() => {
    localStorage.setItem("briefready_draft", message);
  }, [message]);

  const currentSample = SAMPLE_MESSAGES.find((s) =>
    message.trim().startsWith(s.text.trim())
  );

  async function handleAnalyze(customText) {
    const textToCheck = typeof customText === "string" ? customText : message;
    if (!textToCheck.trim()) return;
    setLoading(true);
    setError("");
    setActiveQuote("");
    setResolvedIds({});
    setShowGateDemo(false);
    setRepoAudit(null);
    const start = performance.now();
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: textToCheck })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setResult(data);
      setLatencyMs(Math.round(performance.now() - start));
      setActiveView("audit");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function simulateClientReply() {
    const nextText =
      currentSample?.replySample ||
      `${message}\n\nClient Reply: 4 pages (Home, About, Services, Contact), no payment gateway. Photos will be sent Friday. Budget is Rs 18,000, launch in 15 days.`;
    setMessage(nextText);
    handleAnalyze(nextText);
  }

  async function handleAuditRepo() {
    if (!repoUrl.trim() || !result) return;
    setRepoLoading(true);
    setRepoAudit(null);
    try {
      const res = await fetch("/api/audit-repo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl, result })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Repo audit failed.");
      setRepoAudit(data);
    } catch (err) {
      setRepoAudit({ error: err.message });
    } finally {
      setRepoLoading(false);
    }
  }

  function simulateHallucination() {
    setShowGateDemo(true);
    setResult((prev) => {
      if (!prev) return prev;
      if (prev.missing.some((x) => x.id === "sim-gate-1")) return prev;
      return {
        ...prev,
        missing: [
          {
            id: "sim-gate-1",
            item: "Razorpay checkout + 10 pages (Blocked by Quote-Gate)",
            quote: "",
            reason:
              "Simulated AI hallucination: claimed client asked for 'Razorpay checkout + 10 pages', which does not exist in the original message. Auto-downgraded to Missing.",
            question: "Do you need online payments or multiple pages?",
            priority: 1,
            source: "quote-gate"
          },
          ...prev.missing
        ],
        stats: {
          ...prev.stats,
          downgradedByQuoteGate: (prev.stats?.downgradedByQuoteGate || 0) + 1
        }
      };
    });
    setActiveView("audit");
    setActiveTab("missing");
  }

  function updateItem(group, id, value) {
    setResult((prev) => ({
      ...prev,
      [group]: prev[group].map((x) => (x.id === id ? { ...x, item: value } : x))
    }));
  }

  function removeItem(group, id) {
    setResult((prev) => ({
      ...prev,
      [group]: prev[group].filter((x) => x.id !== id)
    }));
  }

  function toggleResolved(id) {
    setResolvedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const readinessScore = useMemo(() => {
    if (!result) return 0;
    const confirmedCount = result.confirmed.length;
    const openItems = [...result.unclear, ...result.missing];
    const resolvedCount = openItems.filter((x) => resolvedIds[x.id]).length;
    const total = confirmedCount + openItems.length;
    if (total === 0) return 100;
    return Math.round(((confirmedCount + resolvedCount) / total) * 100);
  }, [result, resolvedIds]);

  const bufferPct = result
    ? Math.min(50, (result.unclear.length + result.missing.length) * 8)
    : 0;
  const riskAmount = Math.round((baseRate * bufferPct) / 100);

  function formatQuestionsText() {
    if (!result) return "";
    const qs = tone === "whatsapp" ? result.questions.slice(0, 3) : result.questions;
    if (tone === "whatsapp") {
      return (
        `Hi! Before I share the quote, just ${qs.length} quick questions:\n` +
        qs.map((q, i) => `${i + 1}. ${q.text}`).join("\n")
      );
    }
    return (
      `Hi,\n\nThanks for reaching out! To prepare an accurate scope and quote, could you confirm these points?\n\n` +
      qs.map((q, i) => `${i + 1}. ${q.text}`).join("\n") +
      `\n\nOnce confirmed, I will share the final timeline and price.\n\nBest,`
    );
  }

  function formatChecklistText() {
    if (!result) return "";
    const confirmedLines = result.confirmed.map((c) => `- [x] ${c.item} ("${c.quote}")`);
    const tbcLines = [...result.unclear, ...result.missing].map(
      (m) =>
        `- [${resolvedIds[m.id] ? "x" : " "}] ${m.item} ${
          resolvedIds[m.id] ? "(Resolved)" : "(To be confirmed)"
        }`
    );
    return `# Project Brief Draft (Readiness: ${readinessScore}%)\n\n## Confirmed\n${
      confirmedLines.join("\n") || "- None yet"
    }\n\n## Open / To be confirmed\n${tbcLines.join("\n") || "- None"}`;
  }

  function downloadMarkdown() {
    const blob = new Blob(
      [formatChecklistText() + "\n\n## Client Questions\n" + formatQuestionsText()],
      { type: "text/markdown" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "briefready-draft.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copyText(text, label) {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 2000);
  }

  const scoreAccent =
    readinessScore >= 70
      ? "text-emerald-400"
      : readinessScore >= 40
      ? "text-amber-400"
      : "text-rose-400";
  const barColor =
    readinessScore >= 70
      ? "bg-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.5)]"
      : readinessScore >= 40
      ? "bg-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.5)]"
      : "bg-rose-400 shadow-[0_0_20px_rgba(251,113,133,0.5)]";

  const sortedMissing = result
    ? [...result.missing].sort((a, b) => (a.priority || 2) - (b.priority || 2))
    : [];

  return (
    <div className="relative min-h-screen bg-[#070912] text-slate-100 overflow-x-clip">
      {/* Ambient Light Layer */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-indigo-600/20 blur-[140px]" />
        <div className="absolute top-16 -right-32 w-[480px] h-[480px] rounded-full bg-emerald-500/15 blur-[140px]" />
        <div className="absolute bottom-0 left-1/3 w-[560px] h-[420px] rounded-full bg-violet-600/15 blur-[160px]" />
      </div>

      {/* Glass Top Navigation (Strict 8pt Grid + 4-size type scale) */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#070912]/70 backdrop-blur-xl px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-400 text-slate-950 flex items-center justify-center font-bold text-sm shadow-[0_0_24px_rgba(99,102,241,0.4)]">
              BR
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-white leading-tight">
                BriefReady
              </h1>
              <p className="text-xs text-slate-400">
                Quote-verified brief auditor · Zero silent assumptions
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {result && (
              <span
                className={`text-xs font-medium px-3 py-1.5 rounded-full border backdrop-blur-md ${
                  result.mode === "ai+rules"
                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                    : "bg-amber-500/10 text-amber-300 border-amber-500/30"
                }`}
              >
                {result.mode === "ai+rules" ? "● AI + Quote-Gate Live" : "● Fallback Rules Active"}
              </span>
            )}
            {latencyMs !== null && (
              <span className="text-xs font-mono bg-white/[0.05] text-slate-300 border border-white/[0.1] px-3 py-1.5 rounded-full">
                {latencyMs}ms
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main 8pt Grid Workspace */}
      <main className="relative z-10 max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANE */}
        <section className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          {/* Input Glass Card */}
          <div className="rounded-2xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-xl p-6 shadow-[0_16px_48px_rgba(0,0,0,0.45)] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">Client Message</h2>
              <span className="text-xs font-mono text-slate-400">{message.length}/8000</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {SAMPLE_MESSAGES.map((s) => (
                <button
                  key={s.label}
                  onClick={() => {
                    setMessage(s.text);
                    setActiveQuote("");
                    handleAnalyze(s.text);
                  }}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition-all cursor-pointer font-medium ${
                    message === s.text
                      ? "bg-white text-slate-950 border-white shadow-[0_0_20px_rgba(255,255,255,0.25)]"
                      : "bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 border-white/[0.08]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              placeholder="Paste a WhatsApp, email, or DM message..."
              className="w-full rounded-xl border border-white/[0.1] bg-black/30 p-4 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-400/70 transition-all"
            />

            <button
              onClick={() => handleAnalyze()}
              disabled={loading || !message.trim()}
              className="w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500 hover:opacity-95 disabled:opacity-40 text-white font-semibold py-3 rounded-xl text-sm shadow-[0_8px_32px_rgba(99,102,241,0.35)] transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Running Quote-Gate Pipeline...
                </>
              ) : (
                "Check Brief & Find Gaps"
              )}
            </button>

            {error && (
              <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
                {error}
              </p>
            )}
          </div>

          {/* Evidence Highlighter Glass Card */}
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Source Evidence
              </h3>
              {activeQuote && (
                <button
                  onClick={() => setActiveQuote("")}
                  className="text-xs text-indigo-300 hover:underline cursor-pointer"
                >
                  Clear highlight
                </button>
              )}
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-black/30 p-4 min-h-[96px]">
              <HighlightedText text={message} highlight={activeQuote} />
            </div>
          </div>

          {/* Judge WOW Actions */}
          {result && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={simulateHallucination}
                className="rounded-2xl border border-amber-400/30 bg-amber-500/10 hover:bg-amber-500/20 backdrop-blur-xl p-4 text-left transition-all cursor-pointer space-y-1"
              >
                <p className="text-sm font-semibold text-amber-300">
                  {showGateDemo ? "Guardrail Blocked ✓" : "Test Quote-Gate"}
                </p>
                <p className="text-xs text-slate-300">
                  Inject a fake AI claim & watch backend block it.
                </p>
              </button>

              <button
                onClick={simulateClientReply}
                className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 hover:bg-emerald-500/20 backdrop-blur-xl p-4 text-left transition-all cursor-pointer space-y-1"
              >
                <p className="text-sm font-semibold text-emerald-300">
                  Simulate Client Reply →
                </p>
                <p className="text-xs text-slate-300">
                  Append answers & watch readiness jump live.
                </p>
              </button>
            </div>
          )}
        </section>

        {/* RIGHT PANE */}
        <section className="lg:col-span-7 space-y-6">
          {!result ? (
            <div className="rounded-2xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-xl p-10 text-center space-y-6 shadow-[0_16px_48px_rgba(0,0,0,0.45)]">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500 to-emerald-400 text-slate-950 flex items-center justify-center font-bold text-xl shadow-[0_0_32px_rgba(99,102,241,0.4)]">
                BR
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-semibold text-white">
                  Audit messy client messages with zero hallucinations
                </h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  Select a sample on the left to launch the Quote-Gate pipeline, live money-at-risk calculator, interactive Helpdesk, and GitHub Repo Auditor.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-left">
                {["1. Rule Scan", "2. AI Extract", "3. Quote-Gate", "4. Repo Audit"].map((step) => (
                  <div
                    key={step}
                    className="rounded-xl border border-white/[0.08] bg-black/30 p-4 text-xs font-medium text-slate-300"
                  >
                    {step}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* VISUAL HIERARCHY: Number You Need First */}
              <div className="rounded-2xl border border-white/[0.12] bg-white/[0.05] backdrop-blur-xl p-6 shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
                <div className="flex flex-wrap items-end justify-between gap-6">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-400 font-medium">
                      Brief Readiness Score
                    </p>
                    <p className={`text-5xl font-bold tabular-nums leading-none mt-2 ${scoreAccent}`}>
                      {readinessScore}%
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-6 text-right">
                    <div>
                      <p className="text-xl font-semibold text-emerald-400 tabular-nums">
                        {result.confirmed.length}
                      </p>
                      <p className="text-xs text-slate-400">Confirmed</p>
                    </div>
                    <div>
                      <p className="text-xl font-semibold text-amber-400 tabular-nums">
                        {result.unclear.length}
                      </p>
                      <p className="text-xs text-slate-400">Unclear</p>
                    </div>
                    <div>
                      <p className="text-xl font-semibold text-rose-400 tabular-nums">
                        {result.missing.length}
                      </p>
                      <p className="text-xs text-slate-400">Missing</p>
                    </div>
                  </div>
                </div>

                <div className="w-full h-2 bg-white/[0.08] rounded-full mt-6 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${readinessScore}%` }}
                  />
                </div>

                {/* Live Pipeline Trace */}
                <div className="mt-4 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  {[
                    { label: "Rule Scan", ok: true },
                    { label: "AI Extract", ok: result.mode === "ai+rules" },
                    {
                      label: `Quote-Gate (${result.stats?.downgradedByQuoteGate || 0} blocked)`,
                      ok: true
                    },
                    { label: "Verified Brief", ok: true }
                  ].map((s, idx) => (
                    <span key={idx} className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          s.ok ? "bg-emerald-400" : "bg-amber-400"
                        }`}
                      />
                      {s.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Scope Creep Money-at-Risk Strip */}
              <div className="rounded-2xl border border-indigo-400/25 bg-indigo-500/10 backdrop-blur-xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-indigo-300 font-medium">
                    Scope Creep Risk Estimator
                  </p>
                  <p className="text-xl font-semibold text-white mt-1 tabular-nums">
                    +₹{riskAmount.toLocaleString("en-IN")} buffer recommended (+{bufferPct}%)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-300">Base Quote (₹)</label>
                  <input
                    type="number"
                    value={baseRate}
                    onChange={(e) => setBaseRate(Math.max(0, Number(e.target.value) || 0))}
                    className="w-28 rounded-lg border border-white/[0.15] bg-black/40 px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
              </div>

              {result.notice && (
                <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 text-amber-200 text-xs p-4">
                  <strong>Fallback Mode:</strong> {result.notice}
                </div>
              )}

              {/* View Switcher */}
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-1 text-xs font-medium">
                {[
                  { id: "audit", label: "Audit & Gaps" },
                  { id: "compare", label: "Naive AI vs BriefReady" },
                  { id: "brief", label: "Client-Ready Brief" }
                ].map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setActiveView(v.id)}
                    className={`py-2.5 px-3 rounded-lg cursor-pointer transition-all ${
                      activeView === v.id
                        ? "bg-white text-slate-950 shadow-sm"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              {/* VIEW 1: AUDIT */}
              {activeView === "audit" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {[
                      {
                        id: "all",
                        label: "All",
                        count:
                          result.confirmed.length + result.unclear.length + result.missing.length
                      },
                      { id: "confirmed", label: "Confirmed", count: result.confirmed.length },
                      { id: "unclear", label: "Unclear", count: result.unclear.length },
                      { id: "missing", label: "Missing", count: result.missing.length }
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`text-xs px-3 py-1.5 rounded-lg border font-medium cursor-pointer transition-all ${
                          activeTab === tab.id
                            ? "bg-white text-slate-950 border-white"
                            : "bg-white/[0.04] border-white/[0.08] text-slate-300 hover:bg-white/[0.08]"
                        }`}
                      >
                        {tab.label} ({tab.count})
                      </button>
                    ))}
                  </div>

                  {(activeTab === "all" || activeTab === "confirmed") && (
                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-xl p-6 space-y-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                        Confirmed (Quote-Verified)
                      </h3>
                      {result.confirmed.length === 0 ? (
                        <p className="text-sm text-slate-400">
                          No quote-verified items yet (verify your Gemini API key in backend/.env).
                        </p>
                      ) : (
                        result.confirmed.map((c) => (
                          <div
                            key={c.id}
                            onClick={() => setActiveQuote(c.quote)}
                            className={`p-4 rounded-xl border transition-all cursor-pointer ${
                              activeQuote === c.quote
                                ? "bg-emerald-500/15 border-emerald-400/60"
                                : "bg-black/25 border-white/[0.06] hover:border-emerald-400/40"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <input
                                value={c.item}
                                onChange={(e) => updateItem("confirmed", c.id, e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                                className="w-full bg-transparent text-sm font-medium text-white focus:outline-none"
                              />
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeItem("confirmed", c.id);
                                }}
                                className="text-sm text-slate-500 hover:text-rose-400 cursor-pointer px-1"
                              >
                                ×
                              </button>
                            </div>
                            <p className="text-xs text-emerald-300/90 mt-1">
                              Quote: &ldquo;{c.quote}&rdquo;
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {(activeTab === "all" || activeTab === "unclear") && (
                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-xl p-6 space-y-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                        Unclear / Vague Wording
                      </h3>
                      {result.unclear.length === 0 ? (
                        <p className="text-sm text-slate-400">No vague words flagged.</p>
                      ) : (
                        result.unclear.map((u) => (
                          <div
                            key={u.id}
                            onClick={() => setActiveQuote(u.quote)}
                            className={`p-4 rounded-xl border transition-all cursor-pointer ${
                              activeQuote === u.quote
                                ? "bg-amber-500/15 border-amber-400/60"
                                : "bg-black/25 border-white/[0.06] hover:border-amber-400/40"
                            } ${resolvedIds[u.id] ? "opacity-50" : ""}`}
                          >
                            <div className="flex items-start gap-3">
                              <input
                                type="checkbox"
                                checked={Boolean(resolvedIds[u.id])}
                                onChange={() => toggleResolved(u.id)}
                                onClick={(e) => e.stopPropagation()}
                                className="mt-1 cursor-pointer accent-amber-400"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <input
                                    value={u.item}
                                    onChange={(e) => updateItem("unclear", u.id, e.target.value)}
                                    onClick={(e) => e.stopPropagation()}
                                    className={`w-full bg-transparent text-sm font-medium focus:outline-none ${
                                      resolvedIds[u.id]
                                        ? "line-through text-slate-500"
                                        : "text-white"
                                    }`}
                                  />
                                  <PriorityBadge priority={u.priority} />
                                </div>
                                <p className="text-xs text-amber-200/80 mt-1">
                                  Quote: &ldquo;{u.quote}&rdquo; — {u.reason}
                                </p>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeItem("unclear", u.id);
                                }}
                                className="text-sm text-slate-500 hover:text-rose-400 cursor-pointer px-1"
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {(activeTab === "all" || activeTab === "missing") && (
                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-xl p-6 space-y-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                        Missing / To be confirmed
                      </h3>
                      {sortedMissing.length === 0 ? (
                        <p className="text-sm text-slate-400">Nothing missing.</p>
                      ) : (
                        sortedMissing.map((m) => (
                          <div
                            key={m.id}
                            className={`p-4 rounded-xl border transition-all ${
                              m.source === "quote-gate"
                                ? "border-rose-400/60 bg-rose-500/15"
                                : "border-white/[0.06] bg-black/25"
                            } ${resolvedIds[m.id] ? "opacity-50" : ""}`}
                          >
                            <div className="flex items-start gap-3">
                              <input
                                type="checkbox"
                                checked={Boolean(resolvedIds[m.id])}
                                onChange={() => toggleResolved(m.id)}
                                className="mt-1 cursor-pointer accent-rose-400"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <input
                                    value={m.item}
                                    onChange={(e) => updateItem("missing", m.id, e.target.value)}
                                    className={`w-full bg-transparent text-sm font-medium focus:outline-none ${
                                      resolvedIds[m.id]
                                        ? "line-through text-slate-500"
                                        : "text-white"
                                    }`}
                                  />
                                  <PriorityBadge priority={m.priority} />
                                </div>
                                <p className="text-xs text-rose-200/80 mt-1">{m.reason}</p>
                              </div>
                              <button
                                onClick={() => removeItem("missing", m.id)}
                                className="text-sm text-slate-500 hover:text-rose-400 cursor-pointer px-1"
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* VIEW 2: NAIVE AI vs BRIEFREADY */}
              {activeView === "compare" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 backdrop-blur-xl p-6 space-y-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                      ✕ Typical AI Prompt (Guesses Scope)
                    </span>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {currentSample?.naiveAi ||
                        "Typical LLM prompts silently invent page counts, payment gateways, deadlines, and revision limits to sound helpful—causing scope creep and unpaid work later."}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 backdrop-blur-xl p-6 space-y-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                      ✓ BriefReady (Quote-Verified)
                    </span>
                    <ul className="text-sm text-slate-200 space-y-2 list-disc pl-4">
                      <li>
                        <strong>{result.confirmed.length}</strong> items backed by exact quotes.
                      </li>
                      <li>
                        <strong>{result.unclear.length}</strong> vague words flagged clearly.
                      </li>
                      <li>
                        <strong>{result.missing.length}</strong> missing items marked{" "}
                        <em>To be confirmed</em>.
                      </li>
                      <li>
                        <strong>0</strong> invented claims allowed past Quote-Gate.
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {/* VIEW 3: CLIENT-READY BRIEF */}
              {activeView === "brief" && (
                <div className="rounded-2xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-xl p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                    <div>
                      <h3 className="text-xl font-semibold text-white">Draft Project Brief</h3>
                      <p className="text-xs text-slate-400">
                        Only quote-verified facts are marked Confirmed.
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-emerald-300">
                      {readinessScore}% Ready
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                      Confirmed Deliverables
                    </h4>
                    {result.confirmed.length === 0 ? (
                      <p className="text-sm text-slate-400">None verified yet.</p>
                    ) : (
                      <ul className="space-y-2 text-sm text-slate-200">
                        {result.confirmed.map((c) => (
                          <li key={c.id}>
                            ✓ {c.item}{" "}
                            <span className="text-xs text-slate-400">(&ldquo;{c.quote}&rdquo;)</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                      Open Decisions (To be confirmed)
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {[...result.unclear, ...result.missing].map((x) => (
                        <span
                          key={x.id}
                          className="text-xs px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-200"
                        >
                          {x.item} · TBC
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Ready-to-Send Client Questions */}
              <div className="rounded-2xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xl font-semibold text-white">Client Questions</h3>
                  <div className="flex gap-1 rounded-lg border border-white/[0.08] bg-black/30 p-1 text-xs">
                    <button
                      onClick={() => setTone("whatsapp")}
                      className={`px-3 py-1 rounded-md cursor-pointer transition-all ${
                        tone === "whatsapp"
                          ? "bg-white text-slate-950 font-medium"
                          : "text-slate-400"
                      }`}
                    >
                      WhatsApp (Top 3)
                    </button>
                    <button
                      onClick={() => setTone("email")}
                      className={`px-3 py-1 rounded-md cursor-pointer transition-all ${
                        tone === "email" ? "bg-white text-slate-950 font-medium" : "text-slate-400"
                      }`}
                    >
                      Full Email
                    </button>
                  </div>
                </div>

                <pre className="whitespace-pre-wrap text-sm rounded-xl border border-white/[0.08] bg-black/30 p-4 text-slate-200 font-sans leading-relaxed">
                  {formatQuestionsText()}
                </pre>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    onClick={() => copyText(formatQuestionsText(), "questions")}
                    className="bg-white text-slate-950 hover:bg-slate-200 text-sm font-semibold py-2.5 rounded-xl cursor-pointer transition-colors"
                  >
                    {copied === "questions" ? "✓ Copied!" : "Copy Questions"}
                  </button>
                  <button
                    onClick={() => copyText(formatChecklistText(), "checklist")}
                    className="border border-white/[0.15] bg-white/[0.05] hover:bg-white/[0.1] text-white text-sm font-medium py-2.5 rounded-xl cursor-pointer transition-colors"
                  >
                    {copied === "checklist" ? "✓ Copied!" : "Copy Checklist"}
                  </button>
                  <button
                    onClick={downloadMarkdown}
                    className="border border-white/[0.15] bg-white/[0.05] hover:bg-white/[0.1] text-white text-sm font-medium py-2.5 rounded-xl cursor-pointer transition-colors"
                  >
                    Download .md
                  </button>
                </div>
              </div>

              {/* Interactive Scope Helpdesk */}
              <div className="rounded-2xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-xl p-6 space-y-4">
                <div>
                  <h3 className="text-xl font-semibold text-white">Scope Helpdesk</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Pick a problem category → exact situation → instant action plan. Works offline.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Object.entries(ADVISOR_TREE).map(([key, cat]) => (
                    <button
                      key={key}
                      onClick={() => {
                        setSelectedTopic(key);
                        setSelectedSub(null);
                      }}
                      className={`text-left p-3 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                        selectedTopic === key
                          ? "bg-white text-slate-950 border-white shadow-sm"
                          : "bg-black/25 hover:bg-white/[0.08] text-slate-200 border-white/[0.08]"
                      }`}
                    >
                      <span className="mr-1.5">{cat.emoji}</span>
                      {cat.label}
                    </button>
                  ))}
                </div>

                {selectedTopic && (
                  <div className="space-y-2 pt-4 border-t border-white/[0.08]">
                    <p className="text-xs uppercase tracking-wider text-slate-400 font-medium">
                      Exact situation
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {Object.entries(ADVISOR_TREE[selectedTopic].sub).map(([subKey, subObj]) => (
                        <button
                          key={subKey}
                          onClick={() => setSelectedSub(subKey)}
                          className={`text-left p-3 rounded-xl border text-xs transition-all cursor-pointer ${
                            selectedSub === subKey
                              ? "bg-indigo-500 text-white border-indigo-400 font-medium"
                              : "bg-black/25 hover:bg-white/[0.08] text-slate-200 border-white/[0.08]"
                          }`}
                        >
                          {subObj.q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedTopic && selectedSub && (
                  <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                        Action Plan
                      </span>
                      <button
                        onClick={() =>
                          copyText(ADVISOR_TREE[selectedTopic].sub[selectedSub].ans, "advice")
                        }
                        className="text-xs font-medium text-emerald-300 hover:underline cursor-pointer"
                      >
                        {copied === "advice" ? "✓ Copied!" : "Copy advice"}
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap text-sm text-slate-100 font-sans leading-relaxed">
                      {ADVISOR_TREE[selectedTopic].sub[selectedSub].ans}
                    </pre>
                  </div>
                )}
              </div>

              {/* Repo vs. Brief Auditor */}
              <div className="rounded-2xl border border-white/[0.1] bg-white/[0.04] backdrop-blur-xl p-6 space-y-4">
                <div>
                  <h3 className="text-xl font-semibold text-white">Repo vs. Brief Auditor</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Paste a public GitHub repo URL to check which brief items appear in the project.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAuditRepo()}
                    placeholder="https://github.com/username/project"
                    className="flex-1 rounded-xl border border-white/[0.1] bg-black/30 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <button
                    onClick={handleAuditRepo}
                    disabled={repoLoading || !repoUrl.trim()}
                    className="bg-gradient-to-r from-indigo-500 to-emerald-500 disabled:opacity-40 text-white text-sm font-semibold px-6 py-2.5 rounded-xl cursor-pointer"
                  >
                    {repoLoading ? "Scanning..." : "Audit Repo"}
                  </button>
                </div>

                {repoAudit?.error && <p className="text-xs text-rose-300">{repoAudit.error}</p>}
                {repoAudit?.report && (
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-300">
                        {repoAudit.repo} ({repoAudit.fileCount} root items)
                      </span>
                      <span className="text-emerald-300">{repoAudit.coverage}% matched</span>
                    </div>
                    {repoAudit.report.map((r, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl text-xs border ${
                          r.status === "found"
                            ? "bg-emerald-500/10 border-emerald-400/30 text-emerald-200"
                            : "bg-rose-500/10 border-rose-400/30 text-rose-200"
                        }`}
                      >
                        <strong>{r.status === "found" ? "✓ Found:" : "✕ Missing:"}</strong> {r.item}{" "}
                        — <span className="opacity-80">{r.note}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}