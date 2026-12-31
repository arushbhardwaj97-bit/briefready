import assert from "node:assert/strict";
import { enforceQuoteGate, runDeterministicScan } from "./rules.js";

const sampleMessage = "Hi, I need a modern website for my bakery. Should have our menu. Need it quickly.";

// Test 1: Valid quote passes, fake quote gets downgraded
const mockAiOutput = {
  confirmed: [
    { item: "Website for a bakery", quote: "website for my bakery", reason: "Direct" },
    { item: "10 pages with payment", quote: "10 pages and razorpay checkout", reason: "Hallucinated" }
  ],
  unclear: [
    { item: "Style", quote: "modern", reason: "Vague", question: "Which style?", priority: 2 }
  ],
  missing: []
};

const result = enforceQuoteGate(sampleMessage, mockAiOutput);
assert.equal(result.confirmed.length, 1, "Only 1 quote-verified item should remain confirmed");
assert.equal(result.downgradedCount, 1, "Fake quote must be downgraded");

// Test 2: Hinglish & short message fallback scan
const hinglish = "website chahiye, jaldi bhej dena";
const scan = runDeterministicScan(hinglish);
assert.ok(scan.unclear.some((u) => u.quote.toLowerCase() === "jaldi"), "Should flag Hinglish vague word 'jaldi'");
assert.ok(scan.missing.length >= 5, "Should detect missing scope items on short message");

console.log("ALL QUOTE-GATE & FALLBACK TESTS PASSED!");