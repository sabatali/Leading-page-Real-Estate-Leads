import { useEffect, useMemo, useRef, useState } from 'react'

const INITIAL_FORM = {
  fullName: '',
  email: '',
  phone: '',
  location: '',
  budget: '',
}

const GOOGLE_SHEET_ENDPOINT =
  import.meta.env.VITE_GOOGLE_APPS_SCRIPT_URL?.trim() ?? ''

function App() {
  const formSectionRef = useRef(null)
  const [formValues, setFormValues] = useState(INITIAL_FORM)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [status, setStatus] = useState({ type: 'idle', message: '' })
  const [submissions, setSubmissions] = useState(() => {
    if (typeof window === 'undefined') {
      return []
    }

    try {
      const stored = window.localStorage.getItem('realEstateLeads')
      return stored ? JSON.parse(stored) : []
    } catch (error) {
      console.warn('Unable to read stored leads', error)
      return []
    }
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    window.localStorage.setItem('realEstateLeads', JSON.stringify(submissions))
  }, [submissions])

  const csvContent = useMemo(() => {
    if (!submissions.length) return ''
    const headers = [
      'Submitted At',
      'Full Name',
      'Email',
      'Phone Number',
      'Preferred Location',
      'Budget Range',
    ]

    const rows = submissions.map((submission) =>
      [
        submission.submittedAt,
        submission.fullName,
        submission.email,
        submission.phone,
        submission.location,
        submission.budget,
      ]
        .map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`)
        .join(',')
    )

    return [headers.join(','), ...rows].join('\n')
  }, [submissions])

  const smoothScrollToForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const sendToGoogleSheet = async (payload) => {
    if (!GOOGLE_SHEET_ENDPOINT) return

    const response = await fetch(GOOGLE_SHEET_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      throw new Error('Failed to save lead to Google Sheets')
    }

    return response.json().catch(() => null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setStatus({ type: 'loading', message: 'Submitting your inquiry...' })

    const payload = {
      ...formValues,
      submittedAt: new Date().toISOString(),
    }

    try {
      await sendToGoogleSheet(payload)
      setSubmissions((prev) => [...prev, payload])
      setFormValues(INITIAL_FORM)
      setStatus({
        type: 'success',
        message: 'Thank you! We will be in touch shortly.',
      })
    } catch (error) {
      console.error(error)
      setStatus({
        type: 'error',
        message:
          'We could not submit your details right now. Please try again or reach out directly.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDownloadCsv = () => {
    if (!csvContent) return

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute(
      'download',
      `real-estate-leads-${new Date().toISOString().slice(0, 10)}.csv`
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-sky-100 via-white to-slate-100" />
        <div className="mx-auto flex max-w-6xl flex-col gap-12 px-6 pb-20 pt-16 md:flex-row md:items-center md:pb-24 md:pt-24">
          <div className="max-w-xl space-y-6">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-1 text-sm font-medium text-sky-700 shadow-sm ring-1 ring-sky-100 backdrop-blur">
              Premium Real Estate Services
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-slate-900 md:text-5xl">
              Find Your Dream Home Today
            </h1>
            <p className="text-lg text-slate-600 md:text-xl">
              Discover curated properties, tailored guidance, and trusted
              advisors who understand your goals. We combine data-driven
              insights with local expertise to help you move confidently.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={smoothScrollToForm}
                className="inline-flex items-center justify-center rounded-lg bg-sky-600 px-6 py-3 text-base font-semibold text-white shadow-lg shadow-sky-600/30 transition hover:bg-sky-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                Get Started
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                disabled={!csvContent}
                className="inline-flex items-center justify-center rounded-lg border border-sky-200 px-6 py-3 text-base font-semibold text-sky-700 transition hover:border-sky-300 hover:bg-white disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
              >
                Download Leads CSV
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-4 text-sm text-slate-600 sm:grid-cols-3">
              <div className="rounded-xl border border-white/70 bg-white/80 p-4 shadow-sm backdrop-blur">
                <dt className="font-semibold text-slate-900">3,500+</dt>
                <dd>Homes Sold</dd>
              </div>
              <div className="rounded-xl border border-white/70 bg-white/80 p-4 shadow-sm backdrop-blur">
                <dt className="font-semibold text-slate-900">98%</dt>
                <dd>Client Satisfaction</dd>
              </div>
              <div className="rounded-xl border border-white/70 bg-white/80 p-4 shadow-sm backdrop-blur">
                <dt className="font-semibold text-slate-900">20+</dt>
                <dd>Years Experience</dd>
              </div>
            </dl>
          </div>
          <div className="flex-1">
            <div className="relative mx-auto max-w-md">
              <div className="absolute -inset-4 rounded-3xl bg-sky-200/20 blur-3xl" />
              <div className="relative overflow-hidden rounded-3xl border border-white/60 bg-white p-6 shadow-xl ring-1 ring-sky-100/50">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-sky-600">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="h-6 w-6"
                    >
                      <path d="M3 9.5L12 3l9 6.5V21a1 1 0 01-1 1h-5a1 1 0 01-1-1v-4h-4v4a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      One-on-One Guidance
                    </p>
                    <p className="text-sm text-slate-500">
                      Dedicated advisors for every step
                    </p>
                  </div>
                </div>
                <div className="mt-6 space-y-4 text-sm text-slate-600">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="font-medium text-slate-900">
                      Market Insights
                    </p>
                    <p>Stay ahead with in-depth neighborhood analytics.</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="font-medium text-slate-900">
                      Tailored Recommendations
                    </p>
                    <p>Receive listings that match your lifestyle and budget.</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="font-medium text-slate-900">
                      Seamless Closings
                    </p>
                    <p>Our team handles the paperwork while you plan the move.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-24 px-6 pb-16">
        <section className="rounded-3xl bg-white p-8 shadow-lg ring-1 ring-slate-100 md:p-12">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr] md:items-center">
            <div className="space-y-6">
              <h2 className="text-3xl font-semibold text-slate-900 md:text-4xl">
                About Our Real Estate Services
              </h2>
              <p className="text-lg text-slate-600">
                Skyline Realty Partners connects buyers and sellers with
                standout opportunities across residential, investment, and
                luxury markets. Our consultants pair hyperlocal knowledge with
                modern technology to guide you from discovery to closing.
              </p>
              <ul className="grid gap-4 text-base text-slate-600 sm:grid-cols-2">
                <li className="flex items-start gap-3 rounded-xl bg-slate-50/70 p-4">
                  <span className="mt-1 text-sky-600">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="h-5 w-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4.5 12.75l6 6 9-13.5"
                      />
                    </svg>
                  </span>
                  <span>
                    <strong className="font-semibold text-slate-900">
                      Tailored search strategy
                    </strong>
                    <br />
                    Personalized property matching to fit your needs.
                  </span>
                </li>
                <li className="flex items-start gap-3 rounded-xl bg-slate-50/70 p-4">
                  <span className="mt-1 text-sky-600">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="h-5 w-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4.5 17.25l6 6L21 7.5"
                      />
                    </svg>
                  </span>
                  <span>
                    <strong className="font-semibold text-slate-900">
                      Negotiation expertise
                    </strong>
                    <br />
                    Secure favorable terms with seasoned negotiators.
                  </span>
                </li>
                <li className="flex items-start gap-3 rounded-xl bg-slate-50/70 p-4">
                  <span className="mt-1 text-sky-600">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="h-5 w-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4.5 12l6 6 9-13.5"
                      />
                    </svg>
                  </span>
                  <span>
                    <strong className="font-semibold text-slate-900">
                      Transparent process
                    </strong>
                    <br />
                    Receive milestone updates and clear communication.
                  </span>
                </li>
                <li className="flex items-start gap-3 rounded-xl bg-slate-50/70 p-4">
                  <span className="mt-1 text-sky-600">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      className="h-5 w-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4.5 12.75l6 6 9-13.5"
                      />
                    </svg>
                  </span>
                  <span>
                    <strong className="font-semibold text-slate-900">
                      End-to-end support
                    </strong>
                    <br />
                    From financing to closing, we streamline every step.
                  </span>
                </li>
              </ul>
            </div>
            <div className="relative rounded-3xl bg-gradient-to-br from-sky-200/40 via-white to-slate-100 p-8 shadow-inner ring-1 ring-slate-100">
              <div className="space-y-6 text-base text-slate-600">
                <p className="text-lg font-semibold text-slate-900">
                  “Skyline Realty met us where we were, presented us with
                  possibilities we had not considered, and ultimately found the
                  ideal neighborhood. The process was smooth, transparent, and
                  genuinely enjoyable.”
                </p>
                <div>
                  <p className="font-semibold text-slate-900">
                    Natalie & Jordan Carter
                  </p>
                  <p className="text-sm text-slate-500">Recent Buyers</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section ref={formSectionRef} className="scroll-mt-24" id="lead-form">
          <div className="mx-auto max-w-3xl space-y-6 rounded-3xl bg-white p-8 shadow-lg ring-1 ring-slate-100 md:p-12">
            <div className="space-y-3 text-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-sky-600">
                Tell Us About Your Goals
              </p>
              <h2 className="text-3xl font-semibold text-slate-900 md:text-4xl">
                Request a Personalized Property Plan
              </h2>
              <p className="text-base text-slate-600 md:text-lg">
                Share a few details and our advisor will contact you within one
                business day with curated listings and neighborhood insights.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="grid gap-6">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-slate-700">
                    Full Name
                  </span>
                  <input
                    type="text"
                    name="fullName"
                    value={formValues.fullName}
                    onChange={(event) =>
                      setFormValues((prev) => ({
                        ...prev,
                        fullName: event.target.value,
                      }))
                    }
                    required
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base text-slate-900 shadow-sm transition focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200"
                    placeholder="Enter your name"
                    autoComplete="name"
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-slate-700">
                    Email
                  </span>
                  <input
                    type="email"
                    name="email"
                    value={formValues.email}
                    onChange={(event) =>
                      setFormValues((prev) => ({
                        ...prev,
                        email: event.target.value,
                      }))
                    }
                    required
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base text-slate-900 shadow-sm transition focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200"
                    placeholder="name@email.com"
                    autoComplete="email"
                  />
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-slate-700">
                    Phone Number
                  </span>
                  <input
                    type="tel"
                    name="phone"
                    value={formValues.phone}
                    onChange={(event) =>
                      setFormValues((prev) => ({
                        ...prev,
                        phone: event.target.value,
                      }))
                    }
                    required
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base text-slate-900 shadow-sm transition focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200"
                    placeholder="+1 (555) 555-1234"
                    autoComplete="tel"
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-slate-700">
                    Preferred Location
                  </span>
                  <input
                    type="text"
                    name="location"
                    value={formValues.location}
                    onChange={(event) =>
                      setFormValues((prev) => ({
                        ...prev,
                        location: event.target.value,
                      }))
                    }
                    required
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base text-slate-900 shadow-sm transition focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200"
                    placeholder="Neighborhood or city"
                    autoComplete="off"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-2">
                <span className="text-sm font-medium text-slate-700">
                  Budget Range
                </span>
                <input
                  type="text"
                  name="budget"
                  value={formValues.budget}
                  onChange={(event) =>
                    setFormValues((prev) => ({
                      ...prev,
                      budget: event.target.value,
                    }))
                  }
                  required
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base text-slate-900 shadow-sm transition focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-200"
                  placeholder="$400k - $550k"
                />
              </label>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500">
                  Your information is secure. We respond within one business day.
                </p>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center rounded-xl bg-sky-600 px-6 py-3 text-base font-semibold text-white shadow-lg shadow-sky-600/30 transition hover:bg-sky-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:cursor-not-allowed disabled:bg-sky-400"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Inquiry'}
                </button>
              </div>
            </form>

            {status.type !== 'idle' && (
              <div
                role="status"
                className={`rounded-2xl border px-4 py-3 text-sm md:text-base ${status.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : status.type === 'error'
                      ? 'border-rose-200 bg-rose-50 text-rose-600'
                      : 'border-sky-200 bg-sky-50 text-sky-700'
                  }`}
              >
                {status.message}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <p className="text-lg font-semibold text-slate-900">
              Skyline Realty Partners
            </p>
            <p className="text-sm text-slate-600">
              1200 Market Street, Suite 220, San Francisco, CA 94105
            </p>
            <p className="text-sm text-slate-600">
              Call us at{' '}
              <a
                className="font-semibold text-sky-700"
                href="tel:+14155551234"
              >
                (415) 555-1234
              </a>{' '}
              or email{' '}
              <a
                className="font-semibold text-sky-700"
                href="mailto:hello@skylinerealty.com"
              >
                hello@skylinerealty.com
              </a>
            </p>
          </div>
          <div className="flex gap-4 text-sky-600">
            <a
              href="https://www.facebook.com"
              target="_blank"
              rel="noreferrer"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-sky-200 transition hover:bg-sky-600 hover:text-white"
              aria-label="Visit our Facebook page"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-5 w-5"
              >
                <path d="M13 21v-7h2.5l.5-3H13V8.5a1 1 0 011-1h2V5h-2.5A3.5 3.5 0 0010 8.5V11H8v3h2v7h3z" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com"
              target="_blank"
              rel="noreferrer"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-sky-200 transition hover:bg-sky-600 hover:text-white"
              aria-label="Visit our Instagram profile"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-5 w-5"
              >
                <path d="M7 3h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V7a4 4 0 014-4zm10 2H7a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2zm-5 3.5A3.5 3.5 0 1112 17a3.5 3.5 0 010-7zm0 2A1.5 1.5 0 1013.5 12 1.5 1.5 0 0012 10.5zm4.75-3a.75.75 0 11-.75.75.75.75 0 01.75-.75z" />
              </svg>
            </a>
            <a
              href="https://www.linkedin.com"
              target="_blank"
              rel="noreferrer"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-sky-200 transition hover:bg-sky-600 hover:text-white"
              aria-label="Visit our LinkedIn page"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-5 w-5"
              >
                <path d="M6.94 7.5A1.47 1.47 0 115.47 6a1.47 1.47 0 011.47 1.5zM6 9h2v9H6zm4 0h1.92v1.24h.03a2.11 2.11 0 011.9-1.05c2 0 2.38 1.32 2.38 3v4.81h-2v-4.27c0-1 0-2.34-1.43-2.34s-1.65 1.11-1.65 2.26V18H10z" />
              </svg>
            </a>
          </div>
        </div>
        <div className="border-t border-slate-200 bg-slate-50 py-4">
          <p className="text-center text-xs text-slate-500">
            © {new Date().getFullYear()} Skyline Realty Partners. All rights
            reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
