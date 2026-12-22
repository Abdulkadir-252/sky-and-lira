import { describe, expect, it } from 'vitest'
import {
  CITIES, daysAgo, describeAir, describeUv, describeWeather, niceTicks, parseAmount, parsePlaces,
  parseRates, parseWeather, placeFromQuery, placeToQuery, toUnit,
} from './data.js'

const hours = Array.from({ length: 48 }, (_, i) =>
  `2026-12-${22 + Math.floor(i / 24)}T${String(i % 24).padStart(2, '0')}:00`)

const response = {
  current: { time: '2026-12-22T21:15', temperature_2m: -0.4, apparent_temperature: -3.6, relative_humidity_2m: 80, wind_speed_10m: 7.7, weather_code: 71, is_day: 0 },
  hourly: { time: hours, temperature_2m: hours.map((_, i) => i), precipitation_probability: hours.map(() => null) },
  daily: { time: ['2026-12-22'], temperature_2m_min: [-4.2], temperature_2m_max: [3.8], precipitation_probability_max: [null], weather_code: [3], sunrise: ['2026-12-22T08:07'], sunset: ['2026-12-22T17:27'], uv_index_max: [2.2] },
}

describe('parseWeather', () => {
  const weather = parseWeather(response)
  it('starts the chart at the current hour', () => {
    expect(weather.hours).toHaveLength(25)
    expect(weather.hours[0]).toMatchObject({ label: '21:00', value: 21 })
  })
  it('reads current conditions', () => {
    expect(weather).toMatchObject({ label: 'Snow', isDay: false, feelsLike: -4, updated: '21:15' })
  })
  it('reads sun times and UV', () => {
    expect(weather).toMatchObject({ sunrise: '08:07', sunset: '17:27', uv: 2 })
  })
  it('treats missing rain data as zero', () => {
    expect(weather.days[0]).toMatchObject({ min: -4, max: 4, rain: 0 })
  })
})

describe('places', () => {
  const berlin = { id: '2950159', name: 'Berlin', region: 'State of Berlin, Germany', latitude: 52.52, longitude: 13.41 }

  it('reads search results', () => {
    const results = [{ id: 2950159, name: 'Berlin', admin1: 'State of Berlin', country: 'Germany', latitude: 52.52437, longitude: 13.41053 }]
    expect(parsePlaces({ results })).toEqual([berlin])
    expect(parsePlaces({})).toEqual([])
  })
  it('survives a round trip through the address', () => {
    expect(placeFromQuery(placeToQuery(berlin))).toEqual({ ...berlin, region: '' })
    expect(placeFromQuery(placeToQuery(CITIES[2]))).toBe(CITIES[2])
  })
  it.each(['', '?city=nowhere', '?name=X&id=1&lat=95&lon=0', '?name=X&id=1&lat=&lon=', '?name=X&id=a&lat=1&lon=1'])(
    'ignores a bad address "%s"', (search) => expect(placeFromQuery(search)).toBeNull())
})

it('converts and describes readings', () => {
  expect([toUnit(-40, 'F'), toUnit(100, 'F'), toUnit(21, 'C')]).toEqual([-40, 212, 21])
  expect([2, 3, 7, 10, 11].map(describeUv)).toEqual(['low', 'moderate', 'high', 'very high', 'extreme'])
  expect([20, 21, 51, 80, 100, 101].map(describeAir)).toEqual(['good', 'fair', 'moderate', 'poor', 'very poor', 'extremely poor'])
})

it('names every documented weather code', () => {
  const codes = [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99]
  codes.forEach((code) => expect(describeWeather(code).label).not.toBe('Unknown'))
})

describe('parseRates', () => {
  it('sorts days and works out the change', () => {
    const result = parseRates({ rates: { '2026-12-02': { TRY: 55 }, '2026-12-01': { TRY: 50 } } })
    expect(result.latest).toBe(55)
    expect(result.change).toBeCloseTo(10)
  })
  it('rejects an empty response', () => {
    expect(() => parseRates({ rates: {} })).toThrow()
  })
})

describe('parseAmount', () => {
  it.each([
    ['100', 100], ['12,5', 12.5], ['12.5', 12.5], ['1.250,50', 1250.5], ['1,250.50', 1250.5],
    ['1.250', 1250], ['0,125', 0.125], ['1 000', 1000], ['1.250.000', 1250000], ['5,', 5],
  ])('reads %s', (input, expected) => expect(parseAmount(input)).toBe(expected))
  it.each(['', 'abc', '-5', '1e5'])('rejects "%s"', (input) => expect(parseAmount(input)).toBeNull())
})

describe('niceTicks', () => {
  it.each([[-3.2, 4.1], [50.9, 51.5], [7, 7], [0, 0]])('covers %s to %s', (min, max) => {
    const ticks = niceTicks(min, max)
    expect(ticks[0]).toBeLessThanOrEqual(min)
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(max)
    expect(ticks.length).toBeGreaterThan(1)
    expect(ticks.length).toBeLessThan(8)
  })
})

it('counts days back across a month', () => {
  expect(daysAgo(30, new Date('2026-12-22T10:00:00Z'))).toBe('2026-11-22')
})
