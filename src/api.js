import { daysAgo, parsePlaces, parseRates, parseWeather } from './data.js'

const TIMEOUT = 10_000

async function getJson(url, signal) {
  const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT)]) })
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`)
  return response.json()
}

export async function getWeather(city, signal) {
  const query = new URLSearchParams({
    latitude: city.latitude,
    longitude: city.longitude,
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
    hourly: 'temperature_2m,precipitation_probability',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max',
    timezone: 'auto',
    forecast_days: 7,
  })
  return parseWeather(await getJson(`https://api.open-meteo.com/v1/forecast?${query}`, signal))
}

export async function getAirQuality(place, signal) {
  const query = new URLSearchParams({ latitude: place.latitude, longitude: place.longitude, current: 'european_aqi' })
  const { current } = await getJson(`https://air-quality-api.open-meteo.com/v1/air-quality?${query}`, signal)
  return current.european_aqi
}

export async function findPlaces(name, signal) {
  if (name.length < 2) return []
  const query = new URLSearchParams({ name, count: 6, language: 'en' })
  return parsePlaces(await getJson(`https://geocoding-api.open-meteo.com/v1/search?${query}`, signal))
}

export async function getRates(codes, days, signal) {
  const series = await Promise.all(
    codes.map((code) =>
      getJson(`https://api.frankfurter.dev/v1/${daysAgo(days)}..?base=${code}&symbols=TRY`, signal).then(parseRates),
    ),
  )
  return Object.fromEntries(codes.map((code, i) => [code, series[i]]))
}
