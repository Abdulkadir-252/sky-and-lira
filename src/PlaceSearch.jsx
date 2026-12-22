import { useEffect, useState } from 'react'
import { findPlaces } from './api.js'
import { useRemote } from './useRemote.js'

export default function PlaceSearch({ onChoose }) {
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [locating, setLocating] = useState(false)
  const [problem, setProblem] = useState('')
  const { data: places, error, loading } = useRemote(query, (signal) => findPlaces(query, signal))

  // Waits for a pause in typing before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 300)
    return () => clearTimeout(timer)
  }, [text])

  function choose(place) {
    setText('')
    setQuery('')
    setProblem('')
    onChoose(place)
  }

  function locate() {
    if (!navigator.geolocation) return setProblem('This browser cannot share a location. Search for your city instead.')
    setLocating(true)
    setProblem('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false)
        // About one kilometre is precise enough for weather.
        choose({
          id: 'here', name: 'Your location', region: '',
          latitude: Number(coords.latitude.toFixed(2)), longitude: Number(coords.longitude.toFixed(2)),
        })
      },
      () => {
        setLocating(false)
        setProblem('Your location is not available. Allow it in your browser, or search for your city.')
      },
      { timeout: 10_000, maximumAge: 600_000 },
    )
  }

  const searching = query.length >= 2 && text.trim().length >= 2

  return (
    <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); if (places?.length && query === text.trim()) choose(places[0]) }}>
      <label className="sr-only" htmlFor="place">Search for a city</label>
      <input id="place" type="search" autoComplete="off" placeholder="Search for a city" value={text}
        onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setText('') }} />
      <button type="button" onClick={locate} disabled={locating}>{locating ? 'Finding you…' : 'Use my location'}</button>
      <div className="search-results" aria-live="polite">
        {problem && <p>{problem}</p>}
        {searching && error && <p>The search did not work. Check your connection and try again.</p>}
        {searching && loading && <p>Searching…</p>}
        {searching && places?.length === 0 && <p>No city found. Check the spelling.</p>}
        {searching && places?.length > 0 && (
          <ul>
            {places.map((place) => (
              <li key={place.id}><button type="button" onClick={() => choose(place)}><b>{place.name}</b> {place.region}</button></li>
            ))}
          </ul>
        )}
      </div>
    </form>
  )
}
