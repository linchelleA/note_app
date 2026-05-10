import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { extractFirstSentence } from './lib/summary'
import { createMessage, fetchMessages } from './lib/messages'

function formatTime(iso) {
  try {
    const d = new Date(iso)
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d)
  } catch {
    return ''
  }
}

function SearchIcon({ className }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}

function BackIcon({ className }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  )
}

function SendIcon({ className }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
  )
}

export default function App() {
  const [messages, setMessages] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [draft, setDraft] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const searchInputRef = useRef(null)
  const composerRef = useRef(null)

  useEffect(() => {
    let isActive = true

    async function load() {
      try {
        const rows = await fetchMessages()
        if (!isActive) return
        setMessages(rows)
      } catch {
        if (!isActive) return
        setErrorMessage('Unable to load messages from Supabase.')
      } finally {
        if (isActive) {
          setIsLoading(false)
        }
      }
    }

    load()

    return () => {
      isActive = false
    }
  }, [])

  useEffect(() => {
    if (!searchOpen) return
    const t = requestAnimationFrame(() => searchInputRef.current?.focus())
    return () => cancelAnimationFrame(t)
  }, [searchOpen])

  const selected = useMemo(
    () => messages.find((m) => m.id === selectedId) ?? null,
    [messages, selectedId],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = [...messages].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    )
    if (!q) return list
    return list.filter((m) => m.content.toLowerCase().includes(q))
  }, [messages, query])

  const submit = useCallback(async () => {
    const content = draft.trim()
    if (!content) return
    const pendingMessage = {
      id: crypto.randomUUID(),
      content,
      summary: extractFirstSentence(content),
      createdAt: new Date().toISOString(),
    }
    try {
      const saved = await createMessage(pendingMessage)
      setMessages((prev) => [saved, ...prev])
      setDraft('')
      setErrorMessage('')
      composerRef.current?.focus()
    } catch {
      setErrorMessage('Unable to save message to Supabase.')
    }
  }, [draft])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (selectedId) setSelectedId(null)
        else if (searchOpen) {
          setSearchOpen(false)
          setQuery('')
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId, searchOpen])

  return (
    <div className="flex h-full min-h-dvh flex-col bg-[#e8e4dc] text-neutral-900">
      <header className="sticky top-0 z-10 grid shrink-0 grid-cols-[2.5rem_1fr_2.5rem] items-center border-b border-black/5 bg-[#f6f4ef] px-1 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] shadow-sm">
        <span className="inline-block w-10 shrink-0" aria-hidden />
        <h1 className="min-w-0 truncate text-center text-sm font-semibold tracking-tight text-neutral-800">
          Knowledge
        </h1>
        <button
          type="button"
          onClick={() => setSearchOpen((o) => !o)}
          className="flex h-10 w-10 items-center justify-center justify-self-end rounded-full text-neutral-600 transition-colors hover:bg-black/5"
          aria-label={searchOpen ? 'Close search' : 'Search messages'}
        >
          <SearchIcon className="h-5 w-5" />
        </button>
      </header>

      {searchOpen && (
        <div className="shrink-0 border-b border-black/5 bg-[#f6f4ef] px-3 pb-3">
          <label className="sr-only" htmlFor="feed-search">
            Search messages
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              id="feed-search"
              ref={searchInputRef}
              type="search"
              autoComplete="off"
              placeholder="Search…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-xl border border-black/10 bg-white py-2.5 pl-9 pr-3 text-sm text-neutral-900 shadow-inner outline-none ring-0 placeholder:text-neutral-400 focus:border-emerald-600/40 focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        </div>
      )}

      <main className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {errorMessage ? (
          <p className="mt-12 text-center text-sm text-red-600">{errorMessage}</p>
        ) : isLoading ? (
          <p className="mt-12 text-center text-sm text-neutral-500">
            Loading messages...
          </p>
        ) : filtered.length === 0 ? (
          <p className="mt-12 text-center text-sm text-neutral-500">
            {messages.length === 0
              ? 'Capture a thought below. It will show up here.'
              : 'No messages match your search.'}
          </p>
        ) : (
          <ul className="mx-auto flex max-w-lg flex-col gap-2">
            {filtered.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className="w-full rounded-2xl border border-black/5 bg-white px-4 py-3 text-left shadow-sm transition hover:bg-neutral-50 active:bg-neutral-100"
                >
                  <p className="line-clamp-2 text-[15px] font-medium leading-snug text-neutral-900">
                    {m.summary}
                  </p>
                  <p className="mt-1.5 text-xs text-neutral-500">
                    {formatTime(m.createdAt)}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>

      <div className="shrink-0 border-t border-black/5 bg-[#f0ede6] px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        <div className="mx-auto flex max-w-lg items-end gap-2">
          <div className="min-w-0 flex-1 rounded-3xl border border-black/10 bg-white shadow-sm">
            <textarea
              ref={composerRef}
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
              placeholder="Message"
              className="max-h-32 min-h-[44px] w-full resize-none rounded-3xl bg-transparent px-4 py-3 text-[15px] text-neutral-900 outline-none placeholder:text-neutral-400"
            />
          </div>
          <button
            type="button"
            onClick={submit}
            disabled={!draft.trim()}
            className="mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md transition enabled:hover:bg-emerald-700 enabled:active:scale-95 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:shadow-none"
            aria-label="Send"
          >
            <SendIcon className="ml-0.5 h-5 w-5" />
          </button>
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-20 flex flex-col bg-[#f6f4ef]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-title"
        >
          <div className="flex shrink-0 items-center gap-2 border-b border-black/5 bg-[#f6f4ef] px-2 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 hover:bg-black/5"
              aria-label="Back to feed"
            >
              <BackIcon className="h-6 w-6" />
            </button>
            <h2
              id="detail-title"
              className="min-w-0 flex-1 truncate text-sm font-semibold text-neutral-800"
            >
              Message
            </h2>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <p className="mb-3 text-xs text-neutral-500">
              {formatTime(selected.createdAt)}
            </p>
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-neutral-900">
              {selected.content}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
