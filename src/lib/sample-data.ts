import type { MeetingConfig, Speaker, Language } from "./schemas";

export const SAMPLE_MEETING: MeetingConfig = {
  id: "sample-graphene",
  title: "스페인 유통기업과 그래핀 복합소재 공급 협의",
  ourCompany: "데크카본",
  counterpartCompany: "Iberia Advanced Materials S.L.",
  product: "그래핀 복합소재 (탄소복합재 적용)",
  purpose: "샘플 테스트 이후 정식 공급 가능성과 유통계약 조건 협의",
  meetingType: "영상회의",
  sourceLang: "ko",
  targetLang: "es",
  keywords: ["MOQ", "공급가격", "납기", "인증", "독점권", "연간 구매량", "결제조건", "판매지역", "테스트 기준"],
  mustAskQuestions: [
    "예상 연간 구매량",
    "초기 주문 수량",
    "목표 공급가격",
    "독점권 요구 여부",
    "판매 대상 국가",
    "제품 인증 요구사항",
    "샘플 테스트 완료 일정",
    "계약 담당자와 의사결정 일정",
  ],
  referenceInfo:
    "그래핀 복합소재는 항공·방산·산업용 고강도 부품에 적용 가능. 샘플은 1차 제공 완료, 상대측 자체 테스트 진행 중.",
  cautions:
    "가격은 수량 확정 전 확정 제시하지 않는다. 독점권은 최소 구매량 보장 없이는 논의하지 않는다.",
  securityLevel: "internal",
  allowedInfo: "일반 제품 소개자료, 공개된 카탈로그 성능 범위, 샘플 제공 절차",
  forbiddenInfo: ["상세 제조공정", "원가 구조", "군납 실적 상세", "미공개 시험 데이터"],
  ndaSigned: true,
  techDataScope: "공개 카탈로그 수준의 물성 데이터까지만 제공 가능",
  priceDisclosureScope: "목표 단가 범위(밴드)만 제시 가능, 확정 단가는 내부 승인 필요",
  approvalRequiredItems: ["확정 단가", "독점권 부여", "기술이전"],
  mustConfirmFromCounterpart: ["실제 최종사용자", "판매 대상 국가", "연간 구매 약정 가능 수량"],
  dealBreakConditions: "최종사용자가 수출통제 대상일 경우 협상 보류, NDA 미체결 시 기술자료 논의 중단",
  maskingEnabled: false,
  externalAiEnabled: true,
};

/** Scripted conversation for Mock Audio Mode — lets the whole app be tested without a mic or API. */
export interface MockLine {
  speaker: Speaker;
  lang: Language;
  text: string;
}

export const MOCK_SCRIPT: MockLine[] = [
  { speaker: "us", lang: "ko", text: "안녕하세요, 데크카본입니다. 샘플 테스트 진행 상황을 공유해 주실 수 있을까요?" },
  { speaker: "counterpart", lang: "es", text: "Gracias por la muestra. Las pruebas iniciales muestran buena conductividad y esperamos terminar la validación a finales de agosto." },
  { speaker: "counterpart", lang: "es", text: "Estimamos una demanda anual de unas 40 toneladas si los resultados se confirman." },
  { speaker: "us", lang: "ko", text: "연간 40톤 수요는 긍정적입니다. 초기 주문 수량은 어느 정도로 생각하고 계신가요?" },
  { speaker: "counterpart", lang: "es", text: "Para el primer pedido pensamos en unas 2 toneladas, pero necesitamos conocer el precio objetivo y las condiciones de pago." },
  { speaker: "counterpart", lang: "es", text: "También queremos discutir la exclusividad para España y Portugal." },
];
