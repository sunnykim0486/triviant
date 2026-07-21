import type { MeetingSummary, RecommendationResponse, TranslationResponse } from "../schemas";
import type { AIProvider, RecommendInput, SummaryInput, TranslateInput } from "./provider";

/** Small dictionary so the sample scenario reads naturally in mock mode. */
const DICT: Record<string, string> = {
  "안녕하세요, 데크카본입니다. 샘플 테스트 진행 상황을 공유해 주실 수 있을까요?":
    "Buenos días, somos DACC Carbon. ¿Podrían compartir el estado de las pruebas de la muestra?",
  "Gracias por la muestra. Las pruebas iniciales muestran buena conductividad y esperamos terminar la validación a finales de agosto.":
    "샘플 감사합니다. 초기 테스트에서 좋은 전도성이 확인되었고, 8월 말까지 검증을 완료할 예정입니다.",
  "Estimamos una demanda anual de unas 40 toneladas si los resultados se confirman.":
    "결과가 확정되면 연간 약 40톤의 수요를 예상하고 있습니다.",
  "연간 40톤 수요는 긍정적입니다. 초기 주문 수량은 어느 정도로 생각하고 계신가요?":
    "Una demanda anual de 40 toneladas es positiva. ¿Qué cantidad tienen prevista para el pedido inicial?",
  "Para el primer pedido pensamos en unas 2 toneladas, pero necesitamos conocer el precio objetivo y las condiciones de pago.":
    "첫 주문으로 약 2톤을 생각하고 있습니다만, 목표 가격과 결제 조건을 알아야 합니다.",
  "También queremos discutir la exclusividad para España y Portugal.":
    "또한 스페인과 포르투갈에 대한 독점권도 논의하고 싶습니다.",
};

function contains(transcript: RecommendInput["transcript"], ...needles: string[]): boolean {
  const all = transcript.map((l) => `${l.text} ${l.translated ?? ""}`).join(" ").toLowerCase();
  return needles.some((n) => all.includes(n.toLowerCase()));
}

export class MockProvider implements AIProvider {
  readonly name = "mock";

  async translate(input: TranslateInput): Promise<TranslationResponse> {
    const hit = DICT[input.text.trim()];
    if (hit) return { translation: hit, confidence: "high" };
    const tag = input.targetLang === "ko" ? "[모의 번역]" : "[Traducción simulada]";
    return {
      translation: `${tag} ${input.text}`,
      confidence: "low",
      notes: "Mock 모드 — 실제 번역이 아닙니다.",
    };
  }

  async recommend(input: RecommendInput): Promise<RecommendationResponse> {
    const t = input.transcript;
    const asked = input.askedQuestions.join(" ");
    const answered: string[] = [];
    const partially: string[] = [];
    const unanswered: string[] = [];
    const facts: string[] = [];
    const risks: string[] = [];

    if (contains(t, "40 toneladas", "40톤")) {
      answered.push("예상 연간 구매량");
      facts.push("상대측은 연간 약 40톤 수요를 언급함 (검증 결과 확정 조건부)");
    } else unanswered.push("예상 연간 구매량");

    if (contains(t, "2 toneladas", "2톤")) {
      answered.push("초기 주문 수량");
      facts.push("첫 주문 약 2톤 언급됨");
    } else unanswered.push("초기 주문 수량");

    if (contains(t, "agosto", "8월")) partially.push("샘플 테스트 완료 일정 (8월 말 예상, 기준 미확인)");
    else unanswered.push("샘플 테스트 완료 일정");

    if (contains(t, "exclusividad", "독점")) {
      partially.push("독점권 요구 여부 (스페인·포르투갈 언급, 조건 미확인)");
      risks.push("독점권 요구 가능성 — 최소 구매량 보장 없이는 논의하지 않는다는 내부 방침 유의");
    } else unanswered.push("독점권 요구 여부");

    for (const item of ["목표 공급가격", "판매 대상 국가", "제품 인증 요구사항", "계약 담당자와 의사결정 일정", "결제조건", "최종사용자"]) {
      if (!contains(t, item)) unanswered.push(item);
    }

    const pool = [
      {
        id: "q-moq",
        question_ko: "초기 주문 이후 정기 주문의 최소 주문수량(MOQ)은 어느 정도를 고려하고 계십니까?",
        question_es: "¿Qué cantidad mínima de pedido (MOQ) contemplan para los pedidos regulares después del pedido inicial?",
        reason: "초기 주문 수량은 언급되었지만 정기 주문 MOQ는 확인되지 않았습니다.",
        related_keywords: ["MOQ", "초기 주문"],
        priority: "high" as const,
        evidence: "상대측은 첫 주문 2톤만 언급함",
        already_asked: asked.includes("MOQ"),
      },
      {
        id: "q-exclusive",
        question_ko: "독점권을 원하시는 경우, 연간 최소 구매 약정 수량은 어느 정도까지 보장 가능하십니까?",
        question_es: "Si desean la exclusividad, ¿qué volumen mínimo de compra anual podrían garantizar?",
        reason: "상대측이 독점권을 언급했으나 최소 구매 보장 조건이 확인되지 않았습니다. 내부 방침상 보장 없는 독점권 논의는 주의가 필요합니다.",
        related_keywords: ["독점권", "연간 구매량"],
        priority: "high" as const,
        evidence: "상대측이 스페인·포르투갈 독점권 논의를 요청함",
        already_asked: asked.includes("독점"),
      },
      {
        id: "q-enduser",
        question_ko: "이 소재가 적용될 최종 제품과 최종사용자 산업 분야를 알려주실 수 있습니까?",
        question_es: "¿Podrían indicarnos el producto final y el sector del usuario final donde se aplicará este material?",
        reason: "최종사용자가 확인되지 않았습니다. 수출통제 검토를 위해 반드시 필요한 정보입니다.",
        related_keywords: ["최종사용자", "판매지역"],
        priority: "high" as const,
        evidence: "현재 대화만으로는 확인되지 않았습니다.",
        already_asked: asked.includes("최종사용자") || asked.includes("usuario final"),
      },
      {
        id: "q-cert",
        question_ko: "스페인 및 EU 판매 시 요구되는 제품 인증이나 시험 기준이 있습니까?",
        question_es: "¿Existen certificaciones o normas de ensayo requeridas para la venta en España y la UE?",
        reason: "인증 요구사항이 아직 확인되지 않았습니다.",
        related_keywords: ["인증", "테스트 기준"],
        priority: "medium" as const,
        evidence: "현재 대화만으로는 확인되지 않았습니다.",
        already_asked: asked.includes("인증"),
      },
      {
        id: "q-payment",
        question_ko: "선호하시는 결제조건(L/C, T/T 등)과 결제 기한을 알려주시겠습니까?",
        question_es: "¿Podrían indicarnos las condiciones de pago preferidas (carta de crédito, transferencia) y los plazos?",
        reason: "상대측이 결제 조건 논의를 요청했으나 구체 조건은 미확인입니다.",
        related_keywords: ["결제조건"],
        priority: "medium" as const,
        evidence: "상대측이 결제 조건 확인 필요성을 언급함",
        already_asked: asked.includes("결제"),
      },
    ];

    const recommended = pool.filter((q) => !q.already_asked).slice(0, 3);

    return {
      meeting_state: {
        summary:
          t.length === 0
            ? "아직 발언이 없습니다. 현재 대화만으로는 확인되지 않았습니다."
            : "샘플 테스트 진행 상황과 수요 규모, 초기 주문, 독점권 논의가 진행 중입니다. (Mock 분석)",
        answered_topics: answered,
        partially_answered_topics: partially,
        unanswered_topics: unanswered.slice(0, 8),
        risks,
        important_facts: facts,
        next_focus: recommended[0]?.related_keywords[0] ?? "필수 확인사항",
      },
      recommended_questions: recommended,
    };
  }

  async summarize(input: SummaryInput): Promise<MeetingSummary> {
    const t = input.transcript;
    const has = (s: string) => t.some((l) => (l.text + (l.translated ?? "")).includes(s));
    return {
      overview: `${input.config.title} — 총 ${t.length}개 발언이 기록되었습니다. (Mock 요약: 실제 AI 분석이 아닙니다)`,
      key_discussions: [
        has("40") ? "연간 수요 규모 논의 (약 40톤 언급)" : "수요 규모 논의",
        has("2") ? "초기 주문 수량 논의 (약 2톤 언급)" : "초기 주문 논의",
      ],
      counterpart_key_info: t.filter((l) => l.speaker === "counterpart").map((l) => l.translated || l.text).slice(0, 5),
      agreed: [],
      not_agreed: [],
      unconfirmed: ["목표 공급가격 — 현재 대화만으로는 확인되지 않았습니다.", "제품 인증 요구사항 — 현재 대화만으로는 확인되지 않았습니다."],
      risks: has("exclusividad") || has("독점") ? ["독점권 요구 — 최소 구매 보장 조건 미확인"] : [],
      next_meeting_questions: ["목표 공급가격 범위", "인증 요구사항", "최종사용자 확인"],
      our_actions: [{ action: "가격 밴드 내부 승인 요청", owner: "해외사업 담당", due: "미정" }],
      counterpart_actions: [{ action: "샘플 검증 결과 공유", owner: "상대측 기술팀", due: "8월 말(언급 기준)" }],
      followup_email_ko: "안녕하세요,\n\n오늘 미팅에 시간 내주셔서 감사합니다. 논의된 내용을 정리하여 공유드리며, 샘플 검증 결과를 기다리겠습니다.\n\n감사합니다.",
      followup_email_es: "Estimados señores:\n\nGracias por su tiempo en la reunión de hoy. Adjuntamos un resumen de los puntos tratados y quedamos a la espera de los resultados de la validación de la muestra.\n\nAtentamente,",
    };
  }
}
