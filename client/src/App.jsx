import { useState } from 'react'
import { Link, Route, Routes, useNavigate } from 'react-router-dom'
import Board from './Board.jsx'

function Home() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    const clean = code.trim().toUpperCase()
    if (!clean) {
      setError('Type the code your organiser shared.')
      return
    }
    navigate(`/rooms/${encodeURIComponent(clean)}`)
  }

  return (
    <main className="home">
      <header className="site-header">
        <span className="wordmark">RoleCall</span>
        <span className="header-note">ISTE recruitment demo</span>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Club staffing, at a glance</p>
          <h1>See the job that still needs a person.</h1>
          <p className="lede">
            Workshop boards fill up fast. RoleCall keeps the empty seat in view, so an
            organiser can spot &ldquo;needs one explainer&rdquo; before the session starts.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/rooms/DEMO-1234">
              Open the demo board
            </Link>
            <span className="code-note">
              Demo code <code>DEMO-1234</code>
            </span>
          </div>
        </div>

        <div className="preview" aria-hidden="true">
          <div className="preview-top">
            <span>Figma workshop</span>
            <span className="preview-code">DEMO-1234</span>
          </div>
          <div className="preview-role preview-role-open">
            <div>
              <strong>Explainer</strong>
              <span className="seat-line">0 of 1 filled</span>
            </div>
            <span className="badge badge-open">1 seat open</span>
          </div>
          <div className="preview-role">
            <div>
              <strong>PPT Creator</strong>
              <span className="seat-line">1 of 2 filled</span>
            </div>
            <span className="badge">1 seat open</span>
          </div>
          <div className="preview-role preview-role-full">
            <div>
              <strong>Volunteer</strong>
              <span className="seat-line">3 of 3 filled</span>
            </div>
            <span className="badge">Full</span>
          </div>
        </div>
      </section>

      <section className="join-panel">
        <div>
          <h2>Joining a board?</h2>
          <p>Enter the code from your organiser. You can look around before adding your name.</p>
        </div>
        <form onSubmit={handleSubmit} className="code-form" noValidate>
          <label htmlFor="room-code">Room code</label>
          <div className="code-row">
            <input
              id="room-code"
              name="code"
              value={code}
              onChange={(event) => {
                setCode(event.target.value)
                setError('')
              }}
              placeholder="DEMO-1234"
              autoComplete="off"
              spellCheck="false"
            />
            <button className="button" type="submit">
              Open board
            </button>
          </div>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      </section>

      <footer className="site-footer">
        <span>Built for the ISTE recruitment task.</span>
        <span>One seeded room today. Organiser tools are future work.</span>
      </footer>
    </main>
  )
}

function NotFound() {
  return (
    <main className="home">
      <header className="site-header">
        <Link className="wordmark" to="/">
          RoleCall
        </Link>
      </header>
      <section className="missing-page">
        <p className="eyebrow">404</p>
        <h1>That page is not on the board.</h1>
        <p className="lede">Head back home and open the demo, or use the room code your organiser shared.</p>
        <Link className="button button-primary" to="/">
          Back to RoleCall
        </Link>
      </section>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/rooms/:code" element={<Board />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
