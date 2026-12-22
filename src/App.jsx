import { useEffect } from 'react'
import { useStoredState } from './useStoredState.js'
import Weather from './Weather.jsx'
import Money from './Money.jsx'
import Options from './Options.jsx'

const THEMES = [{ value: 'auto', label: 'Auto' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]

export default function App() {
  const [theme, setTheme] = useStoredState('sky.theme', 'auto')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  return (
    <main>
      <Weather themeControl={<Options label="Page theme" options={THEMES} value={theme} onChange={setTheme} />} />
      <Money />
      <footer>
        <p>Weather, air quality and city search by <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0), with air quality from CAMS and place names from GeoNames. Exchange rates by <a href="https://frankfurter.dev/">Frankfurter</a>, from European Central Bank reference rates published on working days. Banks and exchange offices charge different rates.</p>
      </footer>
    </main>
  )
}
