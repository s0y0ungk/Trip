const GENERIC_ERROR_MESSAGE = "장소 정보를 불러오지 못했어요. 잠시 후 다시 시도해주세요.";

export class PlaceImportError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

/** Calls the server-side import API (POST /api/places/import) and returns
 * a normalized { name, image, address, category, description, url,
 * latitude, longitude } — latitude/longitude may be null when the source
 * page didn't expose coordinates (usePlaceGeocoding fills them in later). */
export async function importPlaceFromUrl(url) {
  let response;
  try {
    response = await fetch("/api/places/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
  } catch {
    throw new PlaceImportError(GENERIC_ERROR_MESSAGE, "NETWORK");
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new PlaceImportError(GENERIC_ERROR_MESSAGE, "PARSE");
  }

  if (!response.ok || data?.error) {
    throw new PlaceImportError(data?.message || GENERIC_ERROR_MESSAGE, data?.code);
  }

  return data;
}
