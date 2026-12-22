import { describe, expect, test } from "vitest";
import { normalizeIntegrityReview, persistentMultipleFaces, reportSecurityEvents, type SecurityEventKind } from "./integrity";
import { generateLocalFollowUp } from "./question-bank";

describe("interview integrity rules", () => {
  test("reports omit only background-voice heuristics and preserve all other events unchanged", () => {
    const kinds: SecurityEventKind[] = ["multiple_faces", "possible_background_voice", "multiple_faces_cleared", "terminated", "identity_mismatch", "identity_verified", "identity_unavailable", "sustained_gaze_away", "possible_background_voice"];
    const events = kinds.map((kind, index) => ({ eventKey: String(index), questionId: `question-${index}`, kind, observedAt: "2026-12-22T07:19:15Z", details: `Observation ${index}` }));
    const visible = reportSecurityEvents(events);
    expect(visible).toEqual([events[0], events[2], events[3], events[4], events[5], events[6], events[7]]);
    expect(events).toHaveLength(9);
    expect(reportSecurityEvents([events[1]!])).toEqual([]);
  });
  test("multiple faces terminate only after 2 persistent seconds", () => {
    expect(persistentMultipleFaces(100, 2099)).toBe(false);
    expect(persistentMultipleFaces(100, 2100)).toBe(true);
    expect(persistentMultipleFaces(null, 8000)).toBe(false);
  });
  test("unknown suspicion is unassessed rather than a clean verdict", () => {
    expect(normalizeIntegrityReview({}).suspicionScore).toBeNull();
  });
  test("suspicion is bounded to 0–100", () => {
    expect(normalizeIntegrityReview({ suspicion_score: 140 }).suspicionScore).toBe(100);
    expect(normalizeIntegrityReview({ suspicion_score: -5 }).suspicionScore).toBe(0);
  });
  test("unknown-topic answers get a probe grounded in their actual statement", () => {
    const input = { jobRole: "Frontend Engineer", seniority: "junior", questionText: "Tell me about your project", transcript: "I built a community garden tracker.", history: [], isLastQuestion: false };
    const probe = generateLocalFollowUp(input);
    expect(probe).toContain("I built a community garden tracker");
    expect(generateLocalFollowUp({ ...input, askedQuestions: [probe ?? ""] })).not.toBe(probe);
  });
});