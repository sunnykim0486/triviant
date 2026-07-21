import type { MeetingConfig } from "./schemas";

export interface MaskResult {
  masked: string;
  map: Record<string, string>; // token -> original
}

/** Collect sensitive terms from the meeting config (longest first for safe replacement). */
export function buildSensitiveTerms(config: MeetingConfig): string[] {
  const terms = new Set<string>();
  const add = (v?: string) => {
    if (v && v.trim().length >= 2) terms.add(v.trim());
  };
  add(config.ourCompany);
  add(config.counterpartCompany);
  add(config.product);
  for (const f of config.forbiddenInfo) add(f);
  return [...terms].sort((a, b) => b.length - a.length);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Deterministic token map: token -> original term. */
export function buildTermMap(terms: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  terms.forEach((t, i) => {
    map[`[민감정보${i + 1}]`] = t;
  });
  return map;
}

/** Replace every sensitive term with its token. */
export function applyMask(text: string, termMap: Record<string, string>): string {
  let out = text;
  for (const [token, term] of Object.entries(termMap)) {
    out = out.replace(new RegExp(escapeRegExp(term), "gi"), token);
  }
  return out;
}

/** Convenience wrapper — mask one text and return only the tokens actually used. */
export function maskText(text: string, terms: string[]): MaskResult {
  const termMap = buildTermMap(terms);
  const masked = applyMask(text, termMap);
  const used: Record<string, string> = {};
  for (const [token, term] of Object.entries(termMap)) {
    if (masked.includes(token)) used[token] = term;
  }
  return { masked, map: used };
}

/** Restore original terms in AI output (works on any string, incl. serialized JSON). */
export function unmaskText(text: string, map: Record<string, string>): string {
  let out = text;
  for (const [token, original] of Object.entries(map)) {
    out = out.split(token).join(original);
  }
  return out;
}

/** Mask all string fields of the meeting config before it is sent to an external AI API. */
export function maskConfig(config: MeetingConfig, termMap: Record<string, string>): MeetingConfig {
  const m = (s: string) => applyMask(s, termMap);
  return {
    ...config,
    title: m(config.title),
    ourCompany: m(config.ourCompany),
    counterpartCompany: m(config.counterpartCompany),
    product: m(config.product),
    purpose: m(config.purpose),
    referenceInfo: m(config.referenceInfo),
    cautions: m(config.cautions),
    allowedInfo: m(config.allowedInfo),
    techDataScope: m(config.techDataScope),
    priceDisclosureScope: m(config.priceDisclosureScope),
    dealBreakConditions: m(config.dealBreakConditions),
    keywords: config.keywords.map(m),
    mustAskQuestions: config.mustAskQuestions.map(m),
    forbiddenInfo: config.forbiddenInfo.map(m),
    approvalRequiredItems: config.approvalRequiredItems.map(m),
    mustConfirmFromCounterpart: config.mustConfirmFromCounterpart.map(m),
  };
}
