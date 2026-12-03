import type { Locale, LocalizedText, Scene } from "@fdg/shared";

/** 画面の固定文言。FAQ 本文と同じく ja を原文として管理する */
const ui = {
  tagline: {
    ja: "迷ったときに、その場で、使い慣れた言語で。",
    ko: "헷갈릴 때, 그 자리에서, 익숙한 언어로.",
    "zh-TW": "有疑問時，當下就能用熟悉的語言確認。",
    en: "When in doubt — right there, in your language.",
  },
  chooseLanguage: {
    ja: "言語を選んでください",
    ko: "언어를 선택하세요",
    "zh-TW": "請選擇語言",
    en: "Choose your language",
  },
  homeLead: {
    ja: "福岡の飲食店の使い方を、場面ごとに確認できます。",
    ko: "후쿠오카 음식점 이용 방법을 상황별로 확인할 수 있어요.",
    "zh-TW": "可依情境確認在福岡餐廳用餐的方式。",
    en: "Check how restaurants in Fukuoka work, step by step.",
  },
  guideHeading: {
    ja: "場面から探す",
    ko: "상황별로 찾기",
    "zh-TW": "依情境查詢",
    en: "Browse by situation",
  },
  askAi: { ja: "AIに質問する", ko: "AI에게 질문하기", "zh-TW": "詢問 AI", en: "Ask AI" },
  askAiDesc: {
    ja: "名前が分からなくても、状況をそのまま入力",
    ko: "이름을 몰라도 상황을 그대로 입력하세요",
    "zh-TW": "不知道名稱也沒關係，直接描述情況",
    en: "Describe the situation in your own words",
  },
  search: { ja: "キーワード検索", ko: "키워드 검색", "zh-TW": "關鍵字搜尋", en: "Keyword search" },
  searchDesc: {
    ja: "知っている言葉で探す",
    ko: "아는 단어로 찾기",
    "zh-TW": "用知道的詞語搜尋",
    en: "Search with words you know",
  },
  askPlaceholder: {
    ja: "例：頼んでいない料理が出てきた。お金がかかる？",
    ko: "예: 주문하지 않은 요리가 나왔어요. 돈을 내야 하나요?",
    "zh-TW": "例：送來了沒點的菜，要付錢嗎？",
    en: "e.g. A dish I didn't order arrived. Do I have to pay?",
  },
  send: { ja: "送信", ko: "보내기", "zh-TW": "送出", en: "Send" },
  asking: { ja: "確認中…", ko: "확인 중…", "zh-TW": "確認中…", en: "Checking…" },
  examples: { ja: "質問の例", ko: "질문 예시", "zh-TW": "提問範例", en: "Try asking" },
  aiNotice: {
    ja: "AIは質問に合う登録済みの案内を選ぶだけで、回答文を作成しません。",
    ko: "AI는 질문에 맞는 등록된 안내를 고를 뿐, 답변을 직접 만들지 않습니다.",
    "zh-TW": "AI 只會挑選符合問題的已登錄說明，不會自行產生回答。",
    en: "The AI only picks matching guide entries we have written. It does not write answers itself.",
  },
  aiPrivacy: {
    ja: "名前や連絡先などの個人情報は入力しないでください。",
    ko: "이름이나 연락처 등 개인정보는 입력하지 마세요.",
    "zh-TW": "請勿輸入姓名、聯絡方式等個人資料。",
    en: "Please don't enter personal information such as your name or contact details.",
  },
  noMatch: {
    ja: "この質問に合う案内は登録されていません。店舗ごとのことはスタッフに確認してください。場面別ガイドもご覧ください。",
    ko: "이 질문에 맞는 안내가 등록되어 있지 않습니다. 가게별 사항은 직원에게 확인해 주세요. 상황별 가이드도 확인해 보세요.",
    "zh-TW": "目前沒有符合此問題的說明。各店的規定請詢問店員，也可以參考情境指南。",
    en: "We don't have a guide entry for this question. For anything specific to this restaurant, please ask the staff. You can also browse the guide by situation.",
  },
  disabled: {
    ja: "現在AI機能を停止しています。場面別ガイドかキーワード検索をご利用ください。",
    ko: "현재 AI 기능을 중지했습니다. 상황별 가이드나 키워드 검색을 이용해 주세요.",
    "zh-TW": "AI 功能目前暫停中，請使用情境指南或關鍵字搜尋。",
    en: "The AI feature is currently paused. Please use the guide or keyword search.",
  },
  invalid: {
    ja: "質問を200文字以内で入力してください。",
    ko: "질문을 200자 이내로 입력해 주세요.",
    "zh-TW": "請在 200 字以內輸入問題。",
    en: "Please enter a question of up to 200 characters.",
  },
  networkError: {
    ja: "通信できませんでした。時間をおいてもう一度お試しください。",
    ko: "연결할 수 없습니다. 잠시 후 다시 시도해 주세요.",
    "zh-TW": "無法連線，請稍後再試。",
    en: "Couldn't connect. Please try again in a moment.",
  },
  storeCheck: {
    ja: "店舗ごとに異なります。店内の表示やスタッフに確認してください。",
    ko: "가게마다 다릅니다. 가게 안 안내나 직원에게 확인해 주세요.",
    "zh-TW": "各店不同，請確認店內告示或詢問店員。",
    en: "This differs by restaurant. Please check the signs or ask the staff.",
  },
  showStaff: {
    ja: "店員さんに見せる",
    ko: "직원에게 보여 주기",
    "zh-TW": "給店員看",
    en: "Show this to the staff",
  },
  showLarge: { ja: "大きく表示", ko: "크게 보기", "zh-TW": "放大顯示", en: "Show large" },
  close: { ja: "閉じる", ko: "닫기", "zh-TW": "關閉", en: "Close" },
  meaning: { ja: "意味", ko: "뜻", "zh-TW": "意思", en: "Meaning" },
  sources: { ja: "出典", ko: "출처", "zh-TW": "資料來源", en: "Sources" },
  sourcePending: {
    ja: "出典確認中",
    ko: "출처 확인 중",
    "zh-TW": "資料來源確認中",
    en: "Source being verified",
  },
  updated: { ja: "更新日", ko: "업데이트", "zh-TW": "更新日期", en: "Updated" },
  draft: {
    ja: "試作版：内容と翻訳は確認中です",
    ko: "시험판: 내용과 번역을 확인 중입니다",
    "zh-TW": "試行版：內容與翻譯確認中",
    en: "Prototype: content and translation under review",
  },
  searchPlaceholder: {
    ja: "例：チップ、券売機、カード",
    ko: "예: 팁, 식권, 카드",
    "zh-TW": "例：小費、餐券、刷卡",
    en: "e.g. tip, ticket, card",
  },
  noResults: {
    ja: "見つかりませんでした。別の言葉で試すか、AIに質問してください。",
    ko: "찾을 수 없습니다. 다른 단어로 시도하거나 AI에게 질문해 보세요.",
    "zh-TW": "找不到結果。請換個詞語，或試著詢問 AI。",
    en: "Nothing found. Try other words, or ask the AI.",
  },
  results: { ja: "件", ko: "건", "zh-TW": "筆", en: "results" },
  back: { ja: "戻る", ko: "뒤로", "zh-TW": "返回", en: "Back" },
  home: { ja: "ホーム", ko: "홈", "zh-TW": "首頁", en: "Home" },
  moreInScene: {
    ja: "この場面のほかの案内",
    ko: "이 상황의 다른 안내",
    "zh-TW": "此情境的其他說明",
    en: "More for this situation",
  },
  footer: {
    ja: "一般的な案内です。料金や店舗ごとのルールは各店舗で確認してください。公的な観光案内の代わりではありません。",
    ko: "일반적인 안내입니다. 요금이나 가게별 규칙은 각 가게에서 확인해 주세요. 공식 관광 안내를 대신하지 않습니다.",
    "zh-TW": "本服務為一般性說明。費用及各店規定請向店家確認。本服務不能取代官方觀光資訊。",
    en: "General guidance only. Please confirm prices and house rules with each restaurant. This does not replace official tourist information.",
  },
  officialInfo: {
    ja: "公的な旅行マナー情報（JNTO）",
    ko: "공식 여행 매너 정보 (JNTO)",
    "zh-TW": "官方旅遊禮儀資訊（JNTO）",
    en: "Official travel etiquette (JNTO)",
  },
  notFound: {
    ja: "ページが見つかりません。",
    ko: "페이지를 찾을 수 없습니다.",
    "zh-TW": "找不到頁面。",
    en: "Page not found.",
  },
  language: { ja: "言語", ko: "언어", "zh-TW": "語言", en: "Language" },
} satisfies Record<string, LocalizedText>;

export type UiKey = keyof typeof ui;

export function t(key: UiKey, locale: Locale): string {
  return ui[key][locale];
}

export const sceneLabels: Record<Scene, { name: LocalizedText; desc: LocalizedText }> = {
  before: {
    name: { ja: "入店前", ko: "입장 전", "zh-TW": "進店前", en: "Before entering" },
    desc: {
      ja: "行列・入店・喫煙・持ち込み",
      ko: "줄서기・입장・흡연・음식 반입",
      "zh-TW": "排隊・進店・吸菸・自帶",
      en: "Lines, entering, smoking, outside food",
    },
  },
  ordering: {
    name: { ja: "注文時", ko: "주문할 때", "zh-TW": "點餐時", en: "Ordering" },
    desc: {
      ja: "お通し・券売機・注文方法・アレルギー",
      ko: "오토시・식권 자판기・주문 방법・알레르기",
      "zh-TW": "お通し・餐券機・點餐方式・過敏",
      en: "Otoshi, ticket machines, how to order, allergies",
    },
  },
  during: {
    name: { ja: "食事中", ko: "식사 중", "zh-TW": "用餐中", en: "During the meal" },
    desc: {
      ja: "麺の食べ方・箸・おしぼり・写真・時間",
      ko: "면 먹는 법・젓가락・물수건・사진・시간",
      "zh-TW": "吃麵・筷子・濕毛巾・拍照・時間",
      en: "Noodles, chopsticks, towels, photos, time",
    },
  },
  payment: {
    name: { ja: "会計時", ko: "계산할 때", "zh-TW": "結帳時", en: "Paying" },
    desc: {
      ja: "支払い場所・決済手段・チップ・追加料金",
      ko: "계산 위치・결제 수단・팁・추가 요금",
      "zh-TW": "結帳地點・付款方式・小費・額外費用",
      en: "Where to pay, cards, tipping, extra charges",
    },
  },
};

export const askExamples: Record<Locale, string[]> = {
  ja: ["頼んでいない料理が出てきた。お金がかかる？", "入口の機械の使い方は？", "チップは必要？"],
  ko: ["주문하지 않은 요리가 나왔어요. 돈을 내야 하나요?", "입구에 있는 기계는 어떻게 쓰나요?", "팁을 줘야 하나요?"],
  "zh-TW": ["送來了沒點的菜，要付錢嗎？", "門口的機器怎麼用？", "需要給小費嗎？"],
  en: ["A dish I didn't order arrived. Do I have to pay?", "How do I use the machine at the entrance?", "Should I tip?"],
};

export const localeNames: Record<Locale, string> = {
  ko: "한국어",
  "zh-TW": "繁體中文",
  en: "English",
  ja: "日本語",
};

/** 正しい字形で表示するための lang 属性 */
export const htmlLang: Record<Locale, string> = {
  ko: "ko",
  "zh-TW": "zh-Hant-TW",
  en: "en",
  ja: "ja",
};

export function formatDate(iso: string, locale: Locale): string {
  const d = new Date(`${iso}T00:00:00+09:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(htmlLang[locale], { year: "numeric", month: "short", day: "numeric", timeZone: "Asia/Tokyo" }).format(d);
}
