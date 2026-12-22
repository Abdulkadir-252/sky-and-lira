import { useEffect, useState } from 'react'
import { getAirQuality, getWeather } from './api.js'
import { CITIES, describeAir, describeUv, formatDate, placeFromQuery, placeToQuery, toUnit } from './data.js'
import { useRemote } from './useRemote.js'
import { useStoredState } from './useStoredState.js'
import LineChart, { ChartTable } from './LineChart.jsx'
import Options from './Options.jsx'
import PlaceSearch from './PlaceSearch.jsx'
import WeatherIcon from './WeatherIcon.jsx'
import { Failed, Loading } from './Status.jsx'

const formatNumber = (value) => String(Math.round(value * 10) / 10).replace('-', '−')
const percent = (value) => `${value}%`

export default function Weather({ themeControl }) {
  const [saved, setSaved] = useStoredState('sky.places', CITIES)
  const [unit, setUnit] = useStoredState('sky.unit', 'C')
  const [place, setPlace] = useState(() => placeFromQuery(window.location.search) ?? saved[0] ?? CITIES[0])
  const [chart, setChart] = useState('temperature')
  const { data, error, loading, reload } = useRemote(place.id, (signal) => getWeather(place, signal))
  const air = useRemote(place.id, (signal) => getAirQuality(place, signal))

  const isSaved = saved.some((p) => p.id === place.id)
  const isHere = place.id === 'here'
  const places = isSaved ? saved : [...saved, place]
  const degrees = (celsius) => `${formatNumber(Math.round(toUnit(celsius, unit)))}°`

  useEffect(() => {
    // The visitor's own position never goes into the address, so it cannot be shared by accident.
    window.history.replaceState(null, '', isHere ? window.location.pathname : placeToQuery(place))
  }, [place, isHere])

  const charts = data && {
    temperature: {
      points: data.hours.map((h) => ({ ...h, value: toUnit(h.value, unit), note: `${h.rain}% chance of rain or snow` })),
      format: (value) => `${formatNumber(value)}°`,
      name: 'Temperature',
    },
    rain: {
      points: data.hours.map((h) => ({ ...h, value: h.rain, note: `${degrees(h.value)}` })),
      format: percent,
      name: 'Chance of rain or snow',
      domain: [0, 100],
    },
  }[chart]

  return (
    // The band is a day or night sky, following the time in the chosen city.
    <section className="sky" data-night={data && !data.isDay ? '' : undefined}>
      <div className="wrap">
        <div className="toolbar">
          <PlaceSearch onChoose={setPlace} />
          <Options label="Temperature unit" options={[{ value: 'C', label: '°C' }, { value: 'F', label: '°F' }]} value={unit} onChange={setUnit} />
          {themeControl}
        </div>
        <Options
          label="City"
          options={places.map((p) => ({ value: p.id, label: p.name }))}
          value={place.id}
          onChange={(id) => setPlace(places.find((p) => p.id === id))}
        />
        {error && <Failed onRetry={reload}>The weather for {place.name} could not be loaded.</Failed>}
        {!data && loading && <Loading>Loading the weather for {place.name}…</Loading>}
        {data && (
          <div className="weather">
            <div className="current">
              <h1>{place.name}</h1>
              {place.region && <p className="region">{place.region}</p>}
              <p className="temperature">{degrees(data.temperature)}</p>
              <p className="condition"><WeatherIcon name={data.icon === 'clear' && !data.isDay ? 'clear-night' : data.icon} /> {data.label}</p>
              <dl>
                <div><dt>Feels like</dt><dd>{degrees(data.feelsLike)}</dd></div>
                <div><dt>Wind</dt><dd>{data.wind} km/h</dd></div>
                <div><dt>Humidity</dt><dd>{data.humidity}%</dd></div>
                <div><dt>Sunrise</dt><dd>{data.sunrise}</dd></div>
                <div><dt>Sunset</dt><dd>{data.sunset}</dd></div>
                <div><dt>Highest UV today</dt><dd>{data.uv}, {describeUv(data.uv)}</dd></div>
                {typeof air.data === 'number' && <div><dt>Air quality</dt><dd>{air.data}, {describeAir(air.data)}</dd></div>}
              </dl>
              <p className="updated">
                Updated {data.updated} local time.{' '}
                <button type="button" className="text-button" onClick={() => { reload(); air.reload() }} disabled={loading}>
                  {loading ? 'Refreshing…' : 'Refresh'}
                </button>
                {!isHere && (
                  <>
                    {' '}
                    <button type="button" className="text-button"
                      onClick={() => setSaved(isSaved ? saved.filter((p) => p.id !== place.id) : [...saved, place])}>
                      {isSaved ? 'Remove from my cities' : 'Save to my cities'}
                    </button>
                  </>
                )}
              </p>
            </div>
            <div className="hours">
              <div className="hours-head">
                <h2>Next 24 hours</h2>
                <Options label="Chart" options={[{ value: 'temperature', label: 'Temperature' }, { value: 'rain', label: 'Rain or snow' }]}
                  value={chart} onChange={setChart} />
              </div>
              <LineChart
                key={`${place.id}-${chart}`}
                points={charts.points}
                label={`${charts.name} in ${place.name} over the next 24 hours`}
                format={charts.format}
                domain={charts.domain}
                tickLabel={(p) => p.label}
                height={300}
              />
              <ChartTable points={charts.points} format={charts.format} columns={['Hour', charts.name]} />
            </div>
            <Week days={data.days} degrees={degrees} />
          </div>
        )}
      </div>
    </section>
  )
}

function Week({ days, degrees }) {
  const low = Math.min(...days.map((d) => d.min))
  const span = Math.max(...days.map((d) => d.max)) - low || 1
  return (
    <table className="week">
      <caption>This week</caption>
      <thead>
        <tr><th scope="col">Day</th><th scope="col">Sky</th><th scope="col">Rain or snow</th><th scope="col">Low to high</th></tr>
      </thead>
      <tbody>
        {days.map((day, i) => (
          <tr key={day.date}>
            <th scope="row">{i === 0 ? 'Today' : formatDate(day.date, { weekday: 'short' })}</th>
            <td><span className="with-icon"><WeatherIcon name={day.icon} /> <span>{day.label}</span></span></td>
            <td>{day.rain}%</td>
            <td>
              <span className="range">
                <span>{degrees(day.min)}</span>
                <span className="range-track">
                  <span
                    className="range-bar"
                    style={{ left: `${((day.min - low) / span) * 100}%`, right: `${100 - ((day.max - low) / span) * 100}%` }}
                  />
                </span>
                <span>{degrees(day.max)}</span>
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
