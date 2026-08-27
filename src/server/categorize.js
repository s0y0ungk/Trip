const KEYWORD_MAP = [
  { category: "카페", keywords: ["카페", "커피", "coffee", "cafe", "브런치"] },
  { category: "맛집", keywords: ["맛집", "식당", "레스토랑", "국수", "고기", "음식", "맛집거리", "restaurant", "food"] },
  { category: "숙소", keywords: ["호텔", "펜션", "스테이", "게스트하우스", "리조트", "숙소", "hotel", "resort", "stay"] },
  { category: "쇼핑", keywords: ["시장", "쇼핑", "마켓", "아울렛", "shop", "market", "mall"] },
  { category: "관광", keywords: ["해수욕장", "공원", "전망대", "관광", "명소", "박물관", "축제", "beach", "park", "museum"] },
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
