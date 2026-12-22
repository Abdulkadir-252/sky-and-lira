import { useState } from 'react'
import { getRates } from './api.js'
import { CURRENCIES, MORE_CURRENCIES, RANGES, parseAmount } from './data.js'
import { useRemote } from './useRemote.js'
import { useStoredState } from './useStoredState.js'
import LineChart, { ChartTable } from './LineChart.jsx'
import Options from './Options.jsx'
import { Failed, Loading } from './Status.jsx'

const CODES = CURRENCIES.map((c) => c.code)
const ALL = [...CURRENCIES, ...MORE_CURRENCIES]
const lira = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol' })
const smallLira = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 4 })
// One yen is worth a fraction of a lira, so small rates get more decimals.
const formatExact = (value) => (value < 1 ? smallLira : lira).format(value)
const formatRate = (value, exact) => (exact ? formatExact(value) : `₺${value}`)
const formatChange = (value) => `${value < 0 ? 'down' : 'up'} ${Math.abs(value).toFixed(1)}%`

export default function Money() {
  const [code, setCode] = useState('USD')
  const [days, setDays] = useState(30)
  const [extra, setExtra] = useStoredState('sky.currency', 'CHF')
  const main = useRemote(String(days), (signal) => getRates(CODES, days, signal))
  const more = useRemote(`${days}-${extra}`, (signal) => getRates([extra], days, signal))
  const data = main.data && { ...main.data, ...more.data }
  const error = main.error ?? more.error
  const loading = main.loading || more.loading
  const reload = () => { main.reload(); more.reload() }
  const extraCurrency = ALL.find((c) => c.code === extra)
  const currency = ALL.find((c) => c.code === code)
  const range = RANGES.find((r) => r.days === days)
  const selected = data?.[code]

  return (
    <section className="money wrap">
      <div className="money-head">
        <h2>What the lira is worth</h2>
        <Options
          label="Time range"
          options={RANGES.map((r) => ({ value: r.days, label: r.label }))}
          value={days}
          onChange={setDays}
        />
      </div>
      {error && <Failed onRetry={reload}>Exchange rates could not be loaded.</Failed>}
      {!data && loading && <Loading>Loading exchange rates…</Loading>}
      {data && (
        <div className="money-body">
          <div className="rates" role="group" aria-label="Currency">
            {CURRENCIES.map((c) => (
              <button key={c.code} type="button" aria-pressed={c.code === code} onClick={() => setCode(c.code)}>
                <span>1 {c.name}</span>
                <b>{formatExact(data[c.code].latest)}</b>
                <span>{formatChange(data[c.code].change)} in {range.label}</span>
              </button>
            ))}
            <button type="button" aria-pressed={code === extra} onClick={() => setCode(extra)}>
              <span>1 {extraCurrency.name}</span>
              <b>{data[extra] ? formatExact(data[extra].latest) : '…'}</b>
              <span>{data[extra] ? `${formatChange(data[extra].change)} in ${range.label}` : 'Loading'}</span>
            </button>
            <label className="more-currencies">Compare another currency{' '}
              <select value={extra} onChange={(e) => { setExtra(e.target.value); setCode(e.target.value) }}>
                {MORE_CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}, {c.name}</option>)}
              </select>
            </label>
          </div>
          {!selected && <Loading>Loading {currency.name}…</Loading>}
          {selected && <div className="rate-chart">
            <h3>Lira per {currency.name}, last {range.label}</h3>
            <LineChart
              key={`${code}-${days}`}
              points={selected.points}
              label={`Lira per ${currency.name} over the last ${range.label}`}
              format={formatRate}
              tickLabel={(p) => p.label.replace(/ \d{4}$/, '')}
              height={260}
            />
            <ChartTable points={selected.points} format={formatRate} columns={['Date', `Lira per ${currency.name}`]} />
          </div>}
          {selected && <Converter currency={currency} rate={selected.latest} date={selected.date} />}
        </div>
      )}
    </section>
  )
}

function Converter({ currency, rate, date }) {
  const [amount, setAmount] = useState('100')
  const [toLira, setToLira] = useState(true)
  const parsed = parseAmount(amount)
  const foreign = new Intl.NumberFormat('en-GB', { style: 'currency', currency: currency.code, currencyDisplay: 'narrowSymbol' })
  const from = toLira ? foreign : lira
  const to = toLira ? lira : foreign

  return (
    <div className="converter">
      <h3>Convert</h3>
      <div className="converter-row">
        <label htmlFor="amount">Amount in {toLira ? currency.code : 'TRY'}</label>
        <input id="amount" inputMode="decimal" autoComplete="off" value={amount} aria-describedby="converted"
          aria-invalid={parsed === null} onChange={(event) => setAmount(event.target.value)} />
        <button type="button" onClick={() => setToLira(!toLira)}>
          Switch to {toLira ? `TRY to ${currency.code}` : `${currency.code} to TRY`}
        </button>
      </div>
      <p id="converted" aria-live="polite">
        {parsed === null
          ? 'Enter an amount using numbers only, for example 250 or 12.50.'
          : <><span>{from.format(parsed)} is</span> <b>{to.format(toLira ? parsed * rate : parsed / rate)}</b> <span>at the rate from {date}</span></>}
      </p>
    </div>
  )
}
