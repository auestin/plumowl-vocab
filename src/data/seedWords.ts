import type { VocabWord } from '../types';

const now = Date.now();

function makeSeed(
  partial: Omit<
    VocabWord,
    | 'seenCount'
    | 'correctCount'
    | 'wrongCount'
    | 'lastSeenAt'
    | 'repetitions'
    | 'intervalDays'
    | 'easeFactor'
    | 'nextReviewAt'
    | 'createdAt'
    | 'updatedAt'
  >
): VocabWord {
  return {
    ...partial,
    seenCount: 0,
    correctCount: 0,
    wrongCount: 0,
    lastSeenAt: null,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    nextReviewAt: now,
    createdAt: now,
    updatedAt: now,
  };
}

export const SEED_WORDS: VocabWord[] = [
  // ==================== ENGLISH (with multi-level TOEIC examples!) ====================
  makeSeed({
    id: 'en-itinerary',
    lang: 'en',
    word: 'itinerary',
    meaning: '行程表；旅遊路線',
    partOfSpeech: 'n.',
    phonetic: '/aɪˈtɪn.ə.rer.i/',
    emoji: '🗺️',
    mnemonic: '想像「愛踢那裡 (i-ti-ner-ary)」——把想去踩點的地方通通排進行程表！',
    article: '',
    plural: 'itineraries',
    verbForms: '',
    synonyms: 'schedule, route, agenda',
    antonyms: '',
    example: 'Please review the travel itinerary before our flight to Berlin tomorrow.',
    exampleZh: '明天飛往柏林前，請先確認一下這份旅遊行程表。',
    exampleLevel: 'TOEIC 700',
    exampleByLevel: {
      'TOEIC 400': {
        example: 'Here is our trip itinerary.',
        exampleZh: '這是我們的旅遊行程表。',
      },
      'TOEIC 550': {
        example: 'I sent the travel itinerary to your email.',
        exampleZh: '我已經把旅遊行程表寄到你的信箱了。',
      },
      'TOEIC 700': {
        example: 'Please review the travel itinerary before our flight to Berlin tomorrow.',
        exampleZh: '明天飛往柏林前，請先確認一下這份旅遊行程表。',
      },
      'TOEIC 850': {
        example: 'The executive assistant revised the itinerary to accommodate an unexpected client briefing.',
        exampleZh: '高階主管秘書修改了行程表，以安排一場臨時的客戶簡報。',
      },
      'TOEIC 950': {
        example: 'Despite last-minute logistical disruptions, the delegation adhered closely to its tightly structured itinerary.',
        exampleZh: '儘管最後關頭出現後勤調度突發狀況，代表團仍嚴格依照緊湊的行程表推進。',
      },
    },
    tags: ['TOEIC高頻', '旅遊'],
  }),
  makeSeed({
    id: 'en-reimburse',
    lang: 'en',
    word: 'reimburse',
    meaning: '報銷；償還費用',
    partOfSpeech: 'v.',
    phonetic: '/ˌriː.ɪmˈbɜːrs/',
    emoji: '🧾',
    mnemonic: 're (再) + im (進) + burse (錢包 purse) → 把墊付的錢「再放回你的錢包」！',
    article: '',
    plural: '',
    verbForms: 'reimbursed · reimbursed',
    synonyms: 'refund, repay, compensate',
    antonyms: 'charge, bill',
    example: 'The company will reimburse employees for all approved business travel expenses.',
    exampleZh: '公司會為員工報銷所有經核准的商務差旅費用。',
    exampleLevel: 'TOEIC 700',
    exampleByLevel: {
      'TOEIC 400': {
        example: 'The company will reimburse my bus ticket.',
        exampleZh: '公司會幫我報銷公車票錢。',
      },
      'TOEIC 550': {
        example: 'Keep your receipt so we can reimburse you.',
        exampleZh: '請保留收據，我們才能幫你報銷。',
      },
      'TOEIC 700': {
        example: 'The company will reimburse employees for all approved business travel expenses.',
        exampleZh: '公司會為員工報銷所有經核准的商務差旅費用。',
      },
      'TOEIC 850': {
        example: 'Expenses must be submitted within ten business days to be reimbursed in the current billing cycle.',
        exampleZh: '費用須於十個工作天內提交，才能在本期帳單週期內完成報銷。',
      },
      'TOEIC 950': {
        example: 'Under the revised corporate policy, ancillary lodging fees are reimbursed only upon submission of itemized invoices.',
        exampleZh: '依修訂後的公司政策，附加住宿費僅在提交明細發票後始予核銷。',
      },
    },
    tags: ['TOEIC高頻', '商務'],
  }),
  makeSeed({
    id: 'en-collaborate',
    lang: 'en',
    word: 'collaborate',
    meaning: '合作；協作',
    partOfSpeech: 'v.',
    phonetic: '/kəˈlæb.ə.reɪt/',
    emoji: '🤝',
    mnemonic: 'co (一起) + labor (勞動) + ate → 大家一起在實驗室 (lab) 努力合作！',
    article: '',
    plural: '',
    verbForms: 'collaborated · collaborated',
    synonyms: 'cooperate, team up, partner',
    antonyms: 'compete, oppose',
    example: 'Our design and engineering teams collaborate closely to launch the new app.',
    exampleZh: '我們的設計與工程團隊緊密合作，以推出這款新應用程式。',
    exampleLevel: 'TOEIC 700',
    exampleByLevel: {
      'TOEIC 400': {
        example: 'We collaborate on a school project.',
        exampleZh: '我們一起合作一個學校專題。',
      },
      'TOEIC 550': {
        example: 'The two teams will collaborate on the new product.',
        exampleZh: '這兩個團隊將合作開發新產品。',
      },
      'TOEIC 700': {
        example: 'Our design and engineering teams collaborate closely to launch the new app.',
        exampleZh: '我們的設計與工程團隊緊密合作，以推出這款新應用程式。',
      },
      'TOEIC 850': {
        example: 'By collaborating with regional suppliers, the firm significantly shortened its delivery lead time.',
        exampleZh: '透過與區域供應商合作，該公司大幅縮短了交貨前置時間。',
      },
      'TOEIC 950': {
        example: 'Cross-functional stakeholders collaborated seamlessly to reconcile competing regulatory requirements ahead of launch.',
        exampleZh: '跨部門利害關係人無縫協作，在上市前成功協調了彼此衝突的法規要求。',
      },
    },
    tags: ['TOEIC高頻', '商務'],
  }),
  makeSeed({
    id: 'en-resilient',
    lang: 'en',
    word: 'resilient',
    meaning: '有韌性的；能迅速恢復的',
    partOfSpeech: 'adj.',
    phonetic: '/rɪˈzɪl.jənt/',
    emoji: '🌱',
    mnemonic: 're (再次) + sil (跳躍) → 被壓扁了還能「再次彈跳起來」的小草，超有韌性！',
    article: '',
    plural: '',
    verbForms: '',
    synonyms: 'tough, adaptable, flexible',
    antonyms: 'fragile, vulnerable',
    example: 'Small businesses proved remarkably resilient during the rapid market changes.',
    exampleZh: '在快速的市場變動中，小型企業展現了驚人的韌性。',
    exampleLevel: 'TOEIC 700',
    exampleByLevel: {
      'TOEIC 400': {
        example: 'She is a very resilient person.',
        exampleZh: '她是一個很有韌性的人。',
      },
      'TOEIC 550': {
        example: 'Our team stayed resilient after the tough week.',
        exampleZh: '經歷艱難的一週後，我們團隊依然保持韌性。',
      },
      'TOEIC 700': {
        example: 'Small businesses proved remarkably resilient during the rapid market changes.',
        exampleZh: '在快速的市場變動中，小型企業展現了驚人的韌性。',
      },
      'TOEIC 850': {
        example: 'Building a resilient supply chain has become a top strategic priority for global manufacturers.',
        exampleZh: '建立具韌性的供應鏈已成為全球製造商的首要策略重點。',
      },
      'TOEIC 950': {
        example: 'The diversified portfolio remained strikingly resilient amid protracted macroeconomic volatility.',
        exampleZh: '在長期總體經濟波動下，該多元投資組合仍維持極為穩健的韌性。',
      },
    },
    tags: ['TOEIC高頻', '進階'],
  }),
  makeSeed({
    id: 'en-complimentary',
    lang: 'en',
    word: 'complimentary',
    meaning: '免費贈送的；讚美的',
    partOfSpeech: 'adj.',
    phonetic: '/ˌkɑːm.pləˈmen.tər.i/',
    emoji: '🎁',
    mnemonic: '注意中間是 i！飯店說「I (我) 免費送你早餐」= complimentary breakfast！',
    article: '',
    plural: '',
    verbForms: '',
    synonyms: 'free, gratis, on the house',
    antonyms: 'paid, chargeable',
    example: 'Hotel guests receive complimentary breakfast and high-speed Wi-Fi during their stay.',
    exampleZh: '飯店房客在入住期間享有免費早餐與高速無線網路。',
    exampleLevel: 'TOEIC 700',
    exampleByLevel: {
      'TOEIC 400': {
        example: 'The hotel gives us complimentary coffee.',
        exampleZh: '這間飯店提供免費咖啡。',
      },
      'TOEIC 550': {
        example: 'Every guest gets a complimentary breakfast at this hotel.',
        exampleZh: '這間飯店的每位房客都能享用免費早餐。',
      },
      'TOEIC 700': {
        example: 'Hotel guests receive complimentary breakfast and high-speed Wi-Fi during their stay.',
        exampleZh: '飯店房客在入住期間享有免費早餐與高速無線網路。',
      },
      'TOEIC 850': {
        example: 'Conference attendees who register before Friday are eligible for complimentary airport shuttle service.',
        exampleZh: '週五前完成報名的與會者皆可享有免費機場接駁服務。',
      },
      'TOEIC 950': {
        example: 'To foster client goodwill, the venue extended complimentary access to its private lounge and concierge amenities.',
        exampleZh: '為增進客戶好感，該場館免費提供私人貴賓室及禮賓設施的使用權限。',
      },
    },
    tags: ['TOEIC高頻', '旅遊'],
  }),
  makeSeed({
    id: 'en-streamline',
    lang: 'en',
    word: 'streamline',
    meaning: '簡化流程；使效率化',
    partOfSpeech: 'v.',
    phonetic: '/ˈstriːm.laɪn/',
    emoji: '⚡',
    mnemonic: 'stream (水流) + line (線) → 把工作流程修成「流線型」，阻力變小、速度變快！',
    article: '',
    plural: '',
    verbForms: 'streamlined · streamlined',
    synonyms: 'simplify, optimize, modernize',
    antonyms: 'complicate, hinder',
    example: 'The new software will streamline our weekly reporting process across all branches.',
    exampleZh: '這款新軟體將簡化所有分公司的每週報表流程。',
    exampleLevel: 'TOEIC 700',
    exampleByLevel: {
      'TOEIC 400': {
        example: 'This app helps streamline my work.',
        exampleZh: '這個 App 幫我簡化工作流程。',
      },
      'TOEIC 550': {
        example: 'We want to streamline our daily office tasks.',
        exampleZh: '我們想簡化每天的辦公室工作。',
      },
      'TOEIC 700': {
        example: 'The new software will streamline our weekly reporting process across all branches.',
        exampleZh: '這款新軟體將簡化所有分公司的每週報表流程。',
      },
      'TOEIC 850': {
        example: 'Management introduced automated approval workflows to streamline procurement and minimize bottlenecks.',
        exampleZh: '管理層導入自動化簽核流程，以精簡採購作業並降低瓶頸。',
      },
      'TOEIC 950': {
        example: 'Consolidating legacy databases enabled the enterprise to streamline compliance auditing without compromising data integrity.',
        exampleZh: '整合舊有資料庫使企業得以在無損資料完整性的前提下，大幅精簡合規稽核流程。',
      },
    },
    tags: ['TOEIC高頻', '商務'],
  }),

  // ==================== GERMAN (with der/die/das color coding, plurals, verbs!) ====================
  makeSeed({
    id: 'de-bahnhof',
    lang: 'de',
    word: 'Bahnhof',
    meaning: '火車站',
    partOfSpeech: 'n.',
    phonetic: '/ˈbaːnˌhoːf/',
    emoji: '🚉',
    mnemonic: 'Bahn (鐵路) + Hof (庭院) → 停滿火車的大庭院，所有 -hof 結尾都是陽性 der！',
    article: 'der',
    plural: 'die Bahnhöfe',
    verbForms: '',
    synonyms: 'Haltestelle, Station',
    antonyms: '',
    example: 'Wir treffen uns um acht Uhr direkt vor dem Bahnhof.',
    exampleZh: '我們八點整直接在火車站前面碰面。',
    exampleLevel: '德文 A2',
    exampleByLevel: {
      '德文 A1': {
        example: 'Der Bahnhof ist sehr groß.',
        exampleZh: '這個火車站非常大。',
      },
      '德文 A2': {
        example: 'Wir treffen uns um acht Uhr direkt vor dem Bahnhof.',
        exampleZh: '我們八點整直接在火車站前面碰面。',
      },
      '德文 B1': {
        example: 'Obwohl der Bahnhof ziemlich voll war, haben wir unseren Zug rechtzeitig erreicht.',
        exampleZh: '雖然火車站人潮擁擠，我們還是準時趕上了火車。',
      },
      '德文 B2': {
        example: 'Wegen umfangreicher Bauarbeiten am Hauptbahnhof kommt es derzeit zu erheblichen Verspätungen.',
        exampleZh: '由於中央車站進行大規模施工，目前列車出現嚴重誤點。',
      },
      '德文 C1': {
        example: 'Die Modernisierung des denkmalgeschützten Bahnhofs verbindet historische Architektur mit nachhaltiger Mobilität.',
        exampleZh: '這座受古蹟保護車站的現代化改造，將歷史建築與永續交通融為一體。',
      },
    },
    tags: ['A1-A2', '旅遊'],
  }),
  makeSeed({
    id: 'de-zeitung',
    lang: 'de',
    word: 'Zeitung',
    meaning: '報紙',
    partOfSpeech: 'n.',
    phonetic: '/ˈtsaɪ̯.tʊŋ/',
    emoji: '📰',
    mnemonic: 'Zeit (時間) + -ung → 記錄每天時事的東西！凡是 -ung 結尾名詞 100% 都是陰性 die！',
    article: 'die',
    plural: 'die Zeitungen',
    verbForms: '',
    synonyms: 'Tagesblatt, Presse',
    antonyms: '',
    example: 'Morgens trinke ich Kaffee und lese gern die Zeitung.',
    exampleZh: '我喜歡早上喝著咖啡看報紙。',
    exampleLevel: '德文 A2',
    exampleByLevel: {
      '德文 A1': {
        example: 'Ich lese heute die Zeitung.',
        exampleZh: '我今天看報紙。',
      },
      '德文 A2': {
        example: 'Morgens trinke ich Kaffee und lese gern die Zeitung.',
        exampleZh: '我喜歡早上喝著咖啡看報紙。',
      },
      '德文 B1': {
        example: 'In der Zeitung stand heute ein interessanter Artikel über das Wetter.',
        exampleZh: '今天報紙上有一篇關於天氣的有趣文章。',
      },
      '德文 B2': {
        example: 'Immer mehr Leser greifen statt zur gedruckten Zeitung auf digitale Nachrichtenportale zurück.',
        exampleZh: '越來越多讀者不再翻閱紙本報紙，轉而使用數位新聞平台。',
      },
      '德文 C1': {
        example: 'Eine unabhängige Tageszeitung leistet einen unverzichtbaren Beitrag zur demokratischen Meinungsbildung.',
        exampleZh: '獨立的日報對民主輿論的形成具有不可或缺的貢獻。',
      },
    },
    tags: ['A1-A2', '生活'],
  }),
  makeSeed({
    id: 'de-wetter',
    lang: 'de',
    word: 'Wetter',
    meaning: '天氣',
    partOfSpeech: 'n.',
    phonetic: '/ˈvɛtɐ/',
    emoji: '⛅',
    mnemonic: '長得像英文 weather，德文「天氣」是中性 das Wetter（想像大自然很中立）。',
    article: 'das',
    plural: '（無複數）',
    verbForms: '',
    synonyms: 'Witterung, Klima',
    antonyms: '',
    example: 'Bei diesem schönen Wetter sollten wir im Park spazieren gehen.',
    exampleZh: '這麼好的天氣，我們應該去公園散步。',
    exampleLevel: '德文 A2',
    exampleByLevel: {
      '德文 A1': {
        example: 'Das Wetter ist heute gut.',
        exampleZh: '今天天氣很好。',
      },
      '德文 A2': {
        example: 'Bei diesem schönen Wetter sollten wir im Park spazieren gehen.',
        exampleZh: '這麼好的天氣，我們應該去公園散步。',
      },
      '德文 B1': {
        example: 'Weil das Wetter plötzlich schlechter wurde, blieben wir lieber zu Hause.',
        exampleZh: '因為天氣突然變差，我們決定還是待在家裡。',
      },
      '德文 B2': {
        example: 'Das wechselhafte Wetter im April erschwert die Planung von Veranstaltungen im Freien.',
        exampleZh: '四月陰晴不定的天氣讓戶外活動的規劃變得困難。',
      },
      '德文 C1': {
        example: 'Aufgrund extremer Wetterbedingungen mussten sämtliche Bergbahnen vorübergehend außer Betrieb genommen werden.',
        exampleZh: '受極端天候影響，所有登山纜車不得不暫時停止營運。',
      },
    },
    tags: ['A1-A2', '生活'],
  }),
  makeSeed({
    id: 'de-schluessel',
    lang: 'de',
    word: 'Schlüssel',
    meaning: '鑰匙',
    partOfSpeech: 'n.',
    phonetic: '/ˈʃlʏsl̩/',
    emoji: '🔑',
    mnemonic: '來自 schließen (鎖上)，注意變母音 ü！陽性 der Schlüssel，單複數長一樣。',
    article: 'der',
    plural: 'die Schlüssel',
    verbForms: '',
    synonyms: 'Zugang, Lösung (比喻)',
    antonyms: '',
    example: 'Hast du meinen Schlüssel irgendwo auf dem Tisch gesehen?',
    exampleZh: '你有在桌上哪裡看到我的鑰匙嗎？',
    exampleLevel: '德文 A2',
    exampleByLevel: {
      '德文 A1': {
        example: 'Wo ist mein Schlüssel?',
        exampleZh: '我的鑰匙在哪裡？',
      },
      '德文 A2': {
        example: 'Hast du meinen Schlüssel irgendwo auf dem Tisch gesehen?',
        exampleZh: '你有在桌上哪裡看到我的鑰匙嗎？',
      },
      '德文 B1': {
        example: 'Bevor ich die Wohnung verlasse, prüfe ich immer, ob ich den Schlüssel dabei habe.',
        exampleZh: '離開公寓前，我一定會確認自己有沒有帶鑰匙。',
      },
      '德文 B2': {
        example: 'Offene Kommunikation gilt oft als der Schlüssel zu einer erfolgreichen Zusammenarbeit.',
        exampleZh: '坦誠的溝通往往被視為成功合作的關鍵。',
      },
      '德文 C1': {
        example: 'Nach dem Verlust des Generalschlüssels musste die gesamte Schließanlage aus Sicherheitsgründen ausgetauscht werden.',
        exampleZh: '萬能鑰匙遺失後，基於安全考量，整套門鎖系統不得不全面更換。',
      },
    },
    tags: ['A1-A2', '生活'],
  }),
  makeSeed({
    id: 'de-gespraech',
    lang: 'de',
    word: 'Gespräch',
    meaning: '對話；談話',
    partOfSpeech: 'n.',
    phonetic: '/ɡəˈʃpʁɛːç/',
    emoji: '💬',
    mnemonic: 'Ge- 開頭的集合名詞多數都是中性 das！來自 sprechen (說話) → das Gespräch。',
    article: 'das',
    plural: 'die Gespräche',
    verbForms: '',
    synonyms: 'Dialog, Unterhaltung',
    antonyms: 'Schweigen, Monolog',
    example: 'Vielen Dank für das freundliche und hilfreiche Gespräch heute.',
    exampleZh: '非常感謝今天這場友善又有幫助的談話。',
    exampleLevel: '德文 A2',
    exampleByLevel: {
      '德文 A1': {
        example: 'Das Gespräch war sehr nett.',
        exampleZh: '這次談話非常愉快。',
      },
      '德文 A2': {
        example: 'Vielen Dank für das freundliche und hilfreiche Gespräch heute.',
        exampleZh: '非常感謝今天這場友善又有幫助的談話。',
      },
      '德文 B1': {
        example: 'Nach dem Gespräch mit meiner Chefin fühle ich mich viel motivierter.',
        exampleZh: '和上司談過之後，我覺得更有動力了。',
      },
      '德文 B2': {
        example: 'Im Rahmen des Vorstellungsgesprächs wurden meine bisherigen Projekterfahrungen ausführlich besprochen.',
        exampleZh: '在面試談話過程中，我們深入討論了我過去的專案經驗。',
      },
      '德文 C1': {
        example: 'Nur durch ein konstruktives Gespräch auf Augenhöhe lassen sich langfristige Missverständnisse ausräumen.',
        exampleZh: '唯有透過平等且具建設性的對話，才能化解長期的誤解。',
      },
    },
    tags: ['B1', '商務'],
  }),
  makeSeed({
    id: 'de-fahren',
    lang: 'de',
    word: 'fahren',
    meaning: '搭乘（交通工具）；開車',
    partOfSpeech: 'v.',
    phonetic: '/ˈfaːʁən/',
    emoji: '🚗',
    mnemonic: '移動位置用 sein！現在式 du fährst / er fährt 會變音，完成式 ist gefahren。',
    article: '',
    plural: '',
    verbForms: 'fährt · fuhr · ist gefahren',
    synonyms: 'reisen, lenken',
    antonyms: 'gehen, halten, stoppen',
    example: 'Am Wochenende fahren wir mit dem Zug nach München.',
    exampleZh: '週末我們要搭火車去慕尼黑。',
    exampleLevel: '德文 A2',
    exampleByLevel: {
      '德文 A1': {
        example: 'Ich fahre mit dem Bus zur Arbeit.',
        exampleZh: '我搭公車去上班。',
      },
      '德文 A2': {
        example: 'Am Wochenende fahren wir mit dem Zug nach München.',
        exampleZh: '週末我們要搭火車去慕尼黑。',
      },
      '德文 B1': {
        example: 'Letzten Sommer sind wir mit dem Auto durch Süddeutschland gefahren.',
        exampleZh: '去年夏天我們開車遊覽了德國南部。',
      },
      '德文 B2': {
        example: 'Um die Umwelt zu schonen, fahren viele Pendler inzwischen lieber mit dem Fahrrad ins Büro.',
        exampleZh: '為了保護環境，許多通勤族如今更偏好騎腳踏車進辦公室。',
      },
      '德文 C1': {
        example: 'Angesichts der steigenden Treibstoffpreise fahren deutlich weniger Haushalte lange Strecken mit dem eigenen Pkw.',
        exampleZh: '面對持續上漲的油價，自行駕車長途移動的家庭數量明顯減少。',
      },
    },
    tags: ['A1-A2', '動詞'],
  }),
];
