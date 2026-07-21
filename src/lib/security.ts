import type { MeetingConfig, SecurityWarning, WarningType } from "./schemas";

interface Pattern {
  type: WarningType;
  keywords: string[];
  message: string;
}

/**
 * Local, rule-based detection. Runs entirely in the browser so it also works
 * for confidential meetings where external AI calls are disabled.
 * The AI never issues a definitive legal/security verdict — messages are
 * phrased as possibilities with a recommendation to consult internal staff.
 */
const PATTERNS: Pattern[] = [
  {
    type: "undisclosed_tech",
    keywords: ["공정", "배합", "제조방법", "도면", "설계", "조성", "스펙", "사양", "성능수치", "데이터시트", "proceso", "especificaciones", "composición"],
    message: "미공개 기술정보와 관련될 가능성이 있습니다. 구체적인 답변 전에 사내 기술보안 담당자의 확인을 권장합니다.",
  },
  {
    type: "nda_check",
    keywords: ["nda", "비밀유지", "기밀유지", "confidencialidad", "acuerdo de confidencialidad"],
    message: "NDA 체결 여부 및 적용 범위 확인이 필요할 수 있습니다.",
  },
  {
    type: "price_approval",
    keywords: ["가격", "단가", "할인", "원가", "마진", "precio", "descuento", "coste"],
    message: "가격 관련 발언입니다. 승인된 공개 범위를 벗어나는 답변 전에 내부 승인 확인을 권장합니다.",
  },
  {
    type: "contract_terms",
    keywords: ["독점", "계약", "위약금", "보증", "배상", "exclusividad", "contrato", "penalización", "garantía"],
    message: "계약 조건과 관련될 수 있습니다. 확정적인 약속 전에 계약 담당자 확인을 권장합니다.",
  },
  {
    type: "export_control",
    keywords: ["수출허가", "수출통제", "군용", "방산", "무기", "ear", "itar", "최종사용자", "전략물자", "uso militar", "usuario final", "licencia de exportación"],
    message: "수출통제 검토 대상과 관련될 가능성이 있습니다. 전략물자·수출허가 담당 부서의 확인을 권장합니다.",
  },
  {
    type: "certification_check",
    keywords: ["인증", "시험성적서", "테스트 결과", "성적서", "certificación", "certificado", "resultados de prueba"],
    message: "인증 또는 시험결과 관련 발언입니다. 공개 가능한 시험 데이터 범위를 확인한 뒤 답변하시기 바랍니다.",
  },
];

let seq = 0;
function newId(): string {
  seq += 1;
  return `w-${Date.now()}-${seq}`;
}

export function detectWarnings(text: string, config: MeetingConfig): SecurityWarning[] {
  const warnings: SecurityWarning[] = [];
  const lower = text.toLowerCase();

  // 1) User-defined forbidden topics take priority.
  for (const item of config.forbiddenInfo) {
    const needle = item.trim().toLowerCase();
    if (!needle) continue;
    const tokens = needle.split(/\s+/).filter((t) => t.length >= 2);
    const hit = lower.includes(needle) || (tokens.length > 0 && tokens.some((t) => lower.includes(t)));
    if (hit) {
      warnings.push({
        id: newId(),
        type: "forbidden_topic",
        message: `이 내용은 사용자가 입력한 공개 금지 항목("${item}")과 관련될 가능성이 있습니다. 구체적인 답변 전에 사내 보안 담당자의 확인을 권장합니다.`,
        relatedText: text,
        timestamp: Date.now(),
      });
      break; // one forbidden-topic warning per utterance is enough
    }
  }

  // 2) Built-in patterns.
  for (const p of PATTERNS) {
    if (p.keywords.some((k) => lower.includes(k))) {
      warnings.push({
        id: newId(),
        type: p.type,
        message: p.message,
        relatedText: text,
        timestamp: Date.now(),
      });
    }
  }

  // 3) Items requiring CEO approval.
  for (const item of config.approvalRequiredItems) {
    const needle = item.trim().toLowerCase();
    if (needle && lower.includes(needle)) {
      warnings.push({
        id: newId(),
        type: "security_review",
        message: `"${item}" 항목은 대표 승인 없이 답변할 수 없는 항목으로 설정되어 있습니다.`,
        relatedText: text,
        timestamp: Date.now(),
      });
    }
  }

  return warnings.slice(0, 4);
}
