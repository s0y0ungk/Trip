// Open-Meteo's forecast API — free, keyless, CORS-enabled for the browser.
// Optional VITE_WEATHER_API_KEY (see .env.example) is left as an extension
// point for swapping in a keyed provider later; it isn't required here.
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

// WMO weather codes (the standard Open-Meteo's `daily=weathercode` returns)
// mapped to a short Korean label + emoji for display — presentational only,
// the codes themselves always come from the live API response.
const WEATHER_CODE_MAP = [
  { codes: [0], label: "맑음", icon: "☀️" },
  { codes: [1, 2], label: "구름 조금", icon: "🌤️" },
  { codes: [3], label: "흐림", icon: "☁️" },
  { codes: [45, 48], label: "안개", icon: "🌫️" },
  { codes: [51, 53, 55, 56, 57], label: "이슬비", icon: "🌦️" },
  { codes: [61, 63, 65, 66, 67, 80, 81, 82], label: "비", icon: "🌧️" },
  { codes: [71, 73, 75, 77, 85, 86], label: "눈", icon: "❄️" },
  { codes: [95, 96, 99], label: "뇌우", icon: "⛈️" },
];

function describeWeatherCode(code) {
  const match = WEATHER_CODE_MAP.find((entry) => entry.codes.includes(code));
  return match || { label: "알 수 없음", icon: "🌡️" };
}

const cache = new Map();

/**
 * Fetches the whole trip's daily forecast in one request and returns
 * { status: 'success', byDate: { 'YYYY-MM-DD': {label, icon, tempMax, tempMin} } }.
 * Dates outside Open-Meteo's supported forecast window simply come back
 * without an entry in byDate (handled as "no forecast yet" by callers) —
 * that's a normal, expected outcome, not an error. A genuine network/API
 * failure resolves to { status: 'error' }.
 */
export async function fetchTripWeather(latitude, longitude, startDate, endDate) {
  const cacheKey = `${latitude},${longitude},${startDate},${endDate}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  const result = await (async () => {
    try {
      const url =
        `${FORECAST_URL}?latitude=${latitude}&longitude=${longitude}` +
        `&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto` +
        `&start_date=${startDate}&end_date=${endDate}`;
      const response = await fetch(url);

      if (!response.ok) {
        // Open-Meteo returns 400 with a clear "out of allowed range" reason
        // when the trip is too far in the future/past for a forecast —
        // that's an empty result, not an error.
        const body = await response.json().catch(() => null);
        if (body?.reason?.toLowerCase().includes("out of allowed range")) {
          return { status: "empty", byDate: {} };
        }
        return { status: "error" };
      }

      const data = await response.json();
      const dates = data?.daily?.time || [];
      if (dates.length === 0) return { status: "empty", byDate: {} };

      const byDate = {};
      dates.forEach((date, index) => {
        const { label, icon } = describeWeatherCode(data.daily.weathercode[index]);
        byDate[date] = {
          label,
          icon,
          tempMax: Math.round(data.daily.temperature_2m_max[index]),
          tempMin: Math.round(data.daily.temperature_2m_min[index]),
        };
      });
      return { status: "success", byDate };
    } catch {
      return { status: "error" };
    }
  })();

  cache.set(cacheKey, result);
  return result;
}
