// Keyword coverage is intentionally broad — Naver's per-place "업종" text is
// a specific leaf category (e.g. "해장국", "한식", "게스트하우스") rather
// than one of our 6 buckets, so guessCategory has to recognize the common
// leaf categories directly, not just their umbrella terms.
const KEYWORD_MAP = [
  {
    category: "카페",
    keywords: [
      "카페", "커피", "coffee", "cafe", "브런치", "brunch", "디저트", "dessert",
      "베이커리", "bakery", "빵집", "제과", "도넛", "donut", "아이스크림",
      "빙수", "케이크", "티하우스", "로스터리",
    ],
  },
  {
    category: "맛집",
    keywords: [
      "음식점", "맛집", "식당", "레스토랑", "restaurant", "food",
      "한식", "중식", "일식", "양식", "분식", "패스트푸드", "아시아음식",
      "해장국", "국밥", "국수", "냉면", "칼국수", "라면", "우동", "라멘",
      "고기", "구이", "삼겹살", "갈비", "곱창", "족발", "보쌈", "치킨",
      "피자", "버거", "햄버거", "초밥", "스시", "회", "해산물", "샤브샤브",
      "파스타", "스테이크", "뷔페", "술집", "포장마차", "호프", "요리주점",
      "분식집", "김밥",
    ],
  },
  {
    category: "숙소",
    keywords: [
      "호텔", "모텔", "펜션", "스테이", "게스트하우스", "리조트", "숙소",
      "숙박", "한옥", "캠핑", "글램핑", "민박", "콘도", "hotel", "motel",
      "resort", "stay", "guesthouse",
    ],
  },
  {
    category: "쇼핑",
    keywords: [
      "시장", "쇼핑", "마켓", "아울렛", "백화점", "쇼핑몰", "몰", "마트",
      "편의점", "기념품", "특산물", "면세점", "상점", "shop", "market",
      "mall", "department",
    ],
  },
  {
    category: "관광",
    keywords: [
      "해수욕장", "해변", "공원", "전망대", "관광", "명소", "박물관",
      "미술관", "전시", "전시관", "유적", "사찰", "성당", "교회", "랜드마크",
      "테마파크", "동물원", "수족관", "스카이워크", "폭포", "계곡", "축제",
      "beach", "park", "museum", "tourist", "attraction",
    ],
  },
];

/** Guesses a place category from free text (title + description). */
export function guessCategory(text) {
  const lower = (text || "").toLowerCase();
  for (const { category, keywords } of KEYWORD_MAP) {
    if (keywords.some((keyword) => lower.includes(keyword.toLowerCase()))) {
      return category;
    }
  }
  return "기타";
}
