import type { MeetingConfig, MeetingSummary, TranscriptEntry } from "./schemas";
import { LANGUAGES } from "./schemas";

function section(title: string, items: string[]): string {
  return `## ${title}\n\n${items.length > 0 ? items.map((i) => `- ${i}`).join("\n") : "- 현재 대화만으로는 확인되지 않았습니다."}\n`;
}

function actions(title: string, list: { action: string; owner: string; due: string }[]): string {
  if (list.length === 0) return `## ${title}\n\n- 현재 대화만으로는 확인되지 않았습니다.\n`;
  return `## ${title}\n\n| 후속조치 | 담당자 | 기한 |\n|---|---|---|\n${list.map((a) => `| ${a.action} | ${a.owner} | ${a.due} |`).join("\n")}\n`;
}

export function transcriptToMarkdown(entries: TranscriptEntry[], config: MeetingConfig): string {
  return entries
    .map((e) => {
      const who = e.speaker === "us" ? config.ourCompany || "우리측" : config.counterpartCompany || "상대측";
      const time = new Date(e.timestamp).toLocaleTimeString("ko-KR");
      return `**[${time}] ${who}** (${LANGUAGES[e.lang].label})\n> ${e.originalText}\n>\n> _${e.translatedText || "(번역 없음)"}_`;
    })
    .join("\n\n");
}

export function summaryToMarkdown(s: MeetingSummary, config: MeetingConfig, entries: TranscriptEntry[]): string {
  return `# 회의록 — ${config.title}

**일시:** ${new Date().toLocaleDateString("ko-KR")}  |  **참석:** ${config.ourCompany} · ${config.counterpartCompany}  |  **유형:** ${config.meetingType}

## 미팅 개요

${s.overview || "현재 대화만으로는 확인되지 않았습니다."}

${section("주요 논의 내용", s.key_discussions)}
${section("상대방이 제공한 핵심 정보", s.counterpart_key_info)}
${section("합의된 내용", s.agreed)}
${section("미합의 내용", s.not_agreed)}
${section("확인하지 못한 항목", s.unconfirmed)}
${section("리스크와 주의사항", s.risks)}
${section("다음 미팅에서 물어야 할 질문", s.next_meeting_questions)}
${actions(`${config.ourCompany || "우리 회사"} 후속조치`, s.our_actions)}
${actions(`${config.counterpartCompany || "상대 회사"} 후속조치`, s.counterpart_actions)}
## 후속 이메일 초안 (한국어)

${s.followup_email_ko || "-"}

## 후속 이메일 초안 (Español)

${s.followup_email_es || "-"}

## 전체 대화 기록

${transcriptToMarkdown(entries, config)}
`;
}

export function summaryToPlainText(s: MeetingSummary, config: MeetingConfig, entries: TranscriptEntry[]): string {
  return summaryToMarkdown(s, config, entries)
    .replace(/^#{1,3} /gm, "")
    .replace(/\*\*/g, "")
    .replace(/^> /gm, "  ")
    .replace(/^_|_$/gm, "");
}

export function summaryToJson(s: MeetingSummary, config: MeetingConfig, entries: TranscriptEntry[]): string {
  return JSON.stringify({ config, summary: s, transcript: entries }, null, 2);
}
