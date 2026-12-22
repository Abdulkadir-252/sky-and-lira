// Turns raw API responses into what the screen needs. Pure functions, unit tested.

export const CITIES = [
  { id: 'ankara', name: 'Ankara', latitude: 39.93, longitude: 32.86 },
  { id: 'istanbul', name: 'İstanbul', latitude: 41.01, longitude: 28.98 },
  { id: 'izmir', name: 'İzmir', latitude: 38.42, longitude: 27.14 },
  { id: 'antalya', name: 'Antalya', latitude: 36.9, longitude: 30.7 },
  { id: 'trabzon', name: 'Trabzon', latitude: 41.0, longitude: 39.72 },
]

export const CURRENCIES = [
  { code: 'USD', name: 'US dollar' },
  { code: 'EUR', name: 'euro' },
  { code: 'GBP', name: 'British pound' },
]

export const MORE_CURRENCIES = [
  { code: 'CHF', name: 'Swiss franc' },
  { code: 'CAD', name: 'Canadian dollar' },
  { code: 'AUD', name: 'Australian dollar' },
  { code: 'SEK', name: 'Swedish krona' },
  { code: 'NOK', name: 'Norwegian krone' },
  { code: 'DKK', name: 'Danish krone' },
  { code: 'PLN', name: 'Polish złoty' },
  { code: 'CNY', name: 'Chinese yuan' },
  { code: 'JPY', name: 'Japanese yen' },
  { code: 'INR', name: 'Indian rupee' },
]

export const RANGES = [
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: 365, label: '1 year' },
]

export function toUnit(celsius, unit) {
  return unit === 'F' ? celsius * 1.8 + 32 : celsius
}

export function describeUv(index) {
  if (index < 3) return 'low'
  if (index < 6) return 'moderate'
  if (index < 8) return 'high'
  return index < 11 ? 'very high' : 'extreme'
}

// Bands of the European Air Quality Index.
export function describeAir(index) {
  if (index <= 20) return 'good'
  if (index <= 40) return 'fair'
  if (index <= 60) return 'moderate'
  if (index <= 80) return 'poor'
  return index <= 100 ? 'very poor' : 'extremely poor'
}

export function parsePlaces({ results = [] }) {
  return results.map(({ id, name, admin1, country, latitude, longitude }) => ({
    id: String(id),
    name,
    region: [admin1, country].filter((part) => part && part !== name).join(', '),
    latitude: Number(latitude.toFixed(2)),
    longitude: Number(longitude.toFixed(2)),
  }))
}

// The address holds the city, so a view can be shared or bookmarked.
export function placeToQuery(place) {
  if (CITIES.some((city) => city.id === place.id)) return `?city=${place.id}`
  return `?${new URLSearchParams({ name: place.name, lat: place.latitude, lon: place.longitude, id: place.id })}`
}

export function placeFromQuery(search) {
  const query = new URLSearchParams(search)
  const known = CITIES.find((city) => city.id === query.get('city'))
  if (known) return known
  const [name, id] = [query.get('name')?.trim().slice(0, 80), query.get('id')]
  const [latitude, longitude] = [Number(query.get('lat')), Number(query.get('lon'))]
  const valid = name && /^\d+$/.test(id) && query.get('lat') && query.get('lon') && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
  return valid ? { id, name, region: '', latitude, longitude } : null
}

// WMO weather codes, as documented by Open-Meteo.
export function describeWeather(code) {
  if (code === 0) return { label: 'Clear', icon: 'clear' }
  if (code === 1) return { label: 'Mostly clear', icon: 'partly' }
  if (code === 2) return { label: 'Partly cloudy', icon: 'partly' }
  if (code === 3) return { label: 'Overcast', icon: 'cloud' }
  if (code === 45 || code === 48) return { label: 'Fog', icon: 'fog' }
  if (code >= 51 && code <= 57) return { label: 'Drizzle', icon: 'rain' }
  if (code >= 61 && code <= 67) return { label: 'Rain', icon: 'rain' }
  if (code >= 71 && code <= 77) return { label: 'Snow', icon: 'snow' }
  if (code >= 80 && code <= 82) return { label: 'Showers', icon: 'rain' }
  if (code === 85 || code === 86) return { label: 'Snow showers', icon: 'snow' }
  if (code >= 95) return { label: 'Thunderstorm', icon: 'storm' }
  return { label: 'Unknown', icon: 'cloud' }
}

export function parseWeather({ current, hourly, daily }) {
  // Times arrive as local "YYYY-MM-DDTHH:MM", so they compare correctly as text.
  const thisHour = `${current.time.slice(0, 13)}:00`
  const first = Math.max(0, hourly.time.findIndex((time) => time >= thisHour))
  return {
    updated: current.time.slice(11),
    temperature: Math.round(current.temperature_2m),
    feelsLike: Math.round(current.apparent_temperature),
    humidity: current.relative_humidity_2m,
    wind: Math.round(current.wind_speed_10m),
    isDay: current.is_day === 1,
    sunrise: daily.sunrise[0].slice(11),
    sunset: daily.sunset[0].slice(11),
    uv: Math.round(daily.uv_index_max[0] ?? 0),
    ...describeWeather(current.weather_code),
    hours: hourly.time.slice(first, first + 25).map((time, i) => ({
      x: i,
      label: time.slice(11),
      value: hourly.temperature_2m[first + i],
      rain: hourly.precipitation_probability[first + i] ?? 0,
    })),
    days: daily.time.map((date, i) => ({
      date,
      min: Math.round(daily.temperature_2m_min[i]),
      max: Math.round(daily.temperature_2m_max[i]),
      rain: daily.precipitation_probability_max[i] ?? 0,
      ...describeWeather(daily.weather_code[i]),
    })),
  }
}

export function formatDate(date, options = { day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(new Date(`${date}T00:00:00Z`))
}

export function parseRates({ rates }) {
  const points = Object.entries(rates)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, { TRY }]) => ({
      x: Date.parse(date),
      label: formatDate(date, { day: 'numeric', month: 'short', year: 'numeric' }),
      value: TRY,
    }))
  if (points.length === 0) throw new Error('No rates in the response')
  const first = points[0].value
  const latest = points.at(-1).value
  return { points, latest, date: points.at(-1).label, change: ((latest - first) / first) * 100 }
}

export function daysAgo(days, now = new Date()) {
  return new Date(now.getTime() - days * 86_400_000).toISOString().slice(0, 10)
}

// Accepts "1.250,50", "1,250.50", "1250.5" and "12,5". The last separator is the decimal one,
// unless it is followed by exactly three digits, which makes it a thousands separator.
export function parseAmount(input) {
  const text = input.trim().replace(/\s/g, '')
  if (!/^\d[\d.,]*$/.test(text)) return null
  const last = Math.max(text.lastIndexOf('.'), text.lastIndexOf(','))
  if (last === -1) return Number(text)
  const whole = text.slice(0, last).replace(/[.,]/g, '')
  const fraction = text.slice(last + 1)
  const separators = new Set(text.replace(/\d/g, ''))
  const isThousands = fraction.length === 3 && separators.size === 1 && whole !== '0'
  return Number(isThousands ? whole + fraction : `${whole}.${fraction}`)
}

// Round axis values that cover the data, at most count + 1 steps.
export function niceTicks(min, max, count = 4) {
  const span = max - min || Math.abs(max) * 0.02 || 1
  const rough = span / count
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough)
  const start = Math.floor(min / step)
  const end = Math.max(Math.ceil(max / step), start + 1)
  return Array.from({ length: end - start + 1 }, (_, i) => Number(((start + i) * step).toFixed(10)))
}
