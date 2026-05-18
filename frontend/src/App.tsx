import { useMemo, useState } from 'react'
import type { ApiClient } from './api/httpClient'
import { createApiClient } from './api/httpClient'
import {
  formNumberFromId,
  MAX_FORMS,
  README_SAMPLE_LINES,
  STRING_FIELDS,
  STRING_FIELD_IDS,
  type StringFieldId,
} from './config/formFields'

const api: ApiClient = createApiClient()

const MS_BETWEEN_POST_STARTS = 15

function emptyResponses(): Record<StringFieldId, string> {
  return Object.fromEntries(STRING_FIELD_IDS.map((id) => [id, ''])) as Record<StringFieldId, string>
}

function emptyLines(): Record<StringFieldId, string> {
  return Object.fromEntries(STRING_FIELD_IDS.map((id) => [id, ''])) as Record<StringFieldId, string>
}

function activeFieldIds(count: number): StringFieldId[] {
  return STRING_FIELD_IDS.slice(0, count)
}

function parseFormCount(raw: string): number | string {
  const trimmed = raw.trim()
  if (!trimmed) return 'Enter how many request forms you need.'
  if (!/^\d+$/.test(trimmed)) return 'Use a whole number between 1 and 30.'
  const n = Number(trimmed)
  if (n < 1) return 'You need at least one request form.'
  if (n > MAX_FORMS) return `Maximum is ${MAX_FORMS} forms.`
  return n
}

function collectFieldErrors(
  lines: Record<StringFieldId, string>,
  ids: StringFieldId[],
): Partial<Record<StringFieldId, string>> {
  const problems: Partial<Record<StringFieldId, string>> = {}
  for (const id of ids) {
    const check = STRING_FIELDS[id].validate(lines[id])
    if (check !== true) {
      problems[id] = check
    }
  }
  return problems
}

export default function App() {
  const [formCountInput, setFormCountInput] = useState('5')
  const [formCountError, setFormCountError] = useState('')
  const [confirmedCount, setConfirmedCount] = useState<number | null>(null)

  const [lines, setLines] = useState<Record<StringFieldId, string>>(emptyLines)
  const [responses, setResponses] = useState<Record<StringFieldId, string>>(emptyResponses)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<StringFieldId, string>>>({})
  const [sending, setSending] = useState(false)
  const [banner, setBanner] = useState('')

  const activeIds = useMemo(
    () => (confirmedCount === null ? [] : activeFieldIds(confirmedCount)),
    [confirmedCount],
  )

  function confirmFormCount() {
    const parsed = parseFormCount(formCountInput)
    if (typeof parsed === 'string') {
      setFormCountError(parsed)
      return
    }

    setFormCountError('')
    setConfirmedCount(parsed)
    setFieldErrors({})
    setResponses(emptyResponses())
    setBanner('')

    setLines((before) => {
      const next = emptyLines()
      for (const id of activeFieldIds(parsed)) {
        next[id] = README_SAMPLE_LINES[id] ?? before[id] ?? ''
      }
      return next
    })
  }

  function changeFormCount() {
    setConfirmedCount(null)
    setFieldErrors({})
    setSending(false)
    setBanner('')
  }

  function updateLine(id: StringFieldId, next: string) {
    setLines((before) => ({ ...before, [id]: next }))
    setFieldErrors((before) => {
      if (!before[id]) return before
      const { [id]: _, ...rest } = before
      return rest
    })
  }

  function updateResponse(id: StringFieldId, next: string) {
    setResponses((before) => ({ ...before, [id]: next }))
  }

  async function sendRequests() {
    const problems = collectFieldErrors(lines, activeIds)
    setFieldErrors(problems)
    if (Object.keys(problems).length > 0) {
      setBanner('Fill every request field before sending.')
      return
    }

    setSending(true)
    setBanner(
      `Sending ${activeIds.length} POST(s) in order (15ms between each start so arrival order matches the UI).`,
    )

    const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

    async function askServerInOrder(id: StringFieldId, index: number) {
      await pause(index * MS_BETWEEN_POST_STARTS)
      const { result } = await api.call('transpose', { text: lines[id] })
      return [id, result] as const
    }

    try {
      const pairs = await Promise.all(activeIds.map(askServerInOrder))
      setResponses((before) => ({ ...before, ...Object.fromEntries(pairs) }))
      setBanner(`Done — ${pairs.length} response(s) filled.`)
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400/90">
            Social Sweethearts · take-home
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-white">Transpose batch tester</h1>
          <p className="text-sm leading-relaxed text-slate-400">
            First confirm how many requests you need (1–{MAX_FORMS}). Then fill each request and response pair and
            use the single Send button when ready.
          </p>
        </header>

        {confirmedCount === null ? (
          <section className="rounded-2xl border border-emerald-500/30 bg-slate-900/60 p-6 shadow-xl shadow-emerald-950/30">
            <label className="block space-y-3">
              <span className="text-sm font-medium text-slate-200">How many request forms?</span>
              <p className="text-xs text-slate-500">
                Enter a number from 1 to {MAX_FORMS}, then confirm. The UI will show that many request and response
                fields.
              </p>
              <input
                type="number"
                min={1}
                max={MAX_FORMS}
                value={formCountInput}
                onChange={(e) => {
                  setFormCountInput(e.target.value)
                  setFormCountError('')
                }}
                className="w-full max-w-xs rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-lg font-semibold text-slate-100 outline-none ring-emerald-500/40 transition focus:border-emerald-500/60 focus:ring-2"
              />
              {formCountError && <p className="text-xs text-rose-400">{formCountError}</p>}
            </label>
            <button
              type="button"
              onClick={confirmFormCount}
              className="mt-6 inline-flex items-center justify-center rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-emerald-950 shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400"
            >
              Confirm
            </button>
          </section>
        ) : (
          <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl shadow-emerald-950/30">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <p className="text-sm text-slate-300">
                <span className="font-medium text-white">{confirmedCount}</span> request
                {confirmedCount === 1 ? '' : 's'} · fill request and response fields below
              </p>
              <button
                type="button"
                onClick={changeFormCount}
                disabled={sending}
                className="text-sm text-slate-400 underline-offset-4 hover:text-slate-200 hover:underline disabled:opacity-50"
              >
                Change form count
              </button>
            </div>

            <div className="hidden gap-4 border-b border-slate-800 pb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 sm:grid sm:grid-cols-[2.5rem_1fr_1fr]">
              <span>#</span>
              <span>Request</span>
              <span>Response</span>
            </div>

            <div className="max-h-[min(70vh,52rem)] space-y-4 overflow-y-auto pr-1">
              {activeIds.map((id) => {
                const meta = STRING_FIELDS[id]
                const num = formNumberFromId(id)

                return (
                  <article
                    key={id}
                    className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/30 p-4 sm:grid-cols-[2.5rem_1fr_1fr]"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-sm font-bold text-slate-400">
                      {num}
                    </div>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-slate-400 sm:sr-only">Request {num}</span>
                      <textarea
                        value={lines[id]}
                        onChange={(e) => updateLine(id, e.target.value)}
                        placeholder={meta.placeholder}
                        rows={2}
                        className="w-full resize-y rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-sm text-slate-100 outline-none ring-emerald-500/40 transition focus:border-emerald-500/60 focus:ring-2"
                      />
                      {fieldErrors[id] && <p className="text-xs text-rose-400">{fieldErrors[id]}</p>}
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-slate-400 sm:sr-only">Response {num}</span>
                      <textarea
                        value={responses[id]}
                        onChange={(e) => updateResponse(id, e.target.value)}
                        placeholder={`Response for request ${num}`}
                        rows={2}
                        className="w-full resize-y rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 font-mono text-sm text-emerald-100 outline-none ring-sky-500/30 transition focus:border-sky-500/50 focus:ring-2"
                      />
                    </label>
                  </article>
                )
              })}
            </div>

            <div className="border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={sendRequests}
                disabled={sending}
                className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-emerald-950 shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sending ? 'Sending…' : 'Send'}
              </button>
            </div>
          </section>
        )}

        {banner && confirmedCount !== null && (
          <p className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm text-slate-300">
            {banner}
          </p>
        )}
      </div>
    </div>
  )
}
