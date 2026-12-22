const CLOUD = 'M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 11.1 3.5 3.5 0 0 0 7 18z'
const SMALL_CLOUD = 'M7 15h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 8.1 3.5 3.5 0 0 0 7 15z'

const SHAPES = {
  clear: <><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3 19 19M5 19l1.7-1.7M17.3 6.7 19 5" /></>,
  'clear-night': <path d="M20 14.5A8.5 8.5 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" />,
  partly: <><path d="M8 7.5a4 4 0 0 1 7-2M11 1v1.500M4.500 4l1 1M18 3l-1 1" /><path d="M7 21h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.200 14.100 3.500 3.500 0 0 0 7 21z" /></>,
  cloud: <path d={CLOUD} />,
  fog: <path d="M4 7h16M6 11h14M4 15h13M7 19h12" />,
  rain: <><path d={SMALL_CLOUD} /><path d="M8 18l-1 3M12.500 18l-1 3M17 18l-1 3" /></>,
  snow: <><path d={SMALL_CLOUD} /><path d="M8 19v.01M12 21.500v.01M16 19v.01M12 18v.01" strokeWidth="2.500" /></>,
  storm: <><path d={SMALL_CLOUD} /><path d="M13 16l-3 3.500h4l-3 3.500" /></>,
}

export default function WeatherIcon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {SHAPES[name]}
    </svg>
  )
}
