# Sky and Lira

**Live: https://abdulkadir-252.github.io/sky-and-lira/**

[![Test and deploy](https://github.com/Abdulkadir-252/sky-and-lira/actions/workflows/deploy.yml/badge.svg)](https://github.com/Abdulkadir-252/sky-and-lira/actions/workflows/deploy.yml)

![Screenshot](public/preview.jpg)

Live weather for any city, and what the lira is worth against 13 currencies.

## What it does

- City search, saved cities and your own location. Each city has its own address, so a view can be shared. Your location is rounded to about a kilometre and is never put in the address.
- Current weather with air quality, UV and sun times, 24-hour temperature and rain charts, and a 7-day forecast in °C or °F. The page turns to night when it is night in the chosen city.
- Exchange rate history for 30 days, 90 days or a year, and a converter that accepts both `1.250,50` and `1,250.50`.
- Charts work with a mouse, touch or the arrow keys, and each has a table version.
- Loading, error and retry states. Changing city cancels the old request.

## Run it

```bash
npm install
npm run dev
npm test
```

No API keys are needed.

## How it is organised

| File | Role |
|---|---|
| `src/api.js` | Requests to both APIs |
| `src/data.js` | Turns responses into display data |
| `src/data.test.js` | Tests for that logic |
| `src/PlaceSearch.jsx` | City search and location |
| `src/useRemote.js` | Loading, errors, cancelling and retrying |
| `src/LineChart.jsx` | SVG line chart, no chart library |
| `src/Weather.jsx`, `src/Money.jsx` | The two halves of the page |

## Data

Weather by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0, free for non-commercial use), with air quality from CAMS and place names from GeoNames. Rates by [Frankfurter](https://frankfurter.dev/), based on European Central Bank reference rates, which are published on working days.

Built with help from an AI coding agent.
