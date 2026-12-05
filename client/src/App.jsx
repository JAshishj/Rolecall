import { useState } from 'react'
import { Link, Route, Routes, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import Admin from './Admin.jsx'
import Board from './Board.jsx'
import { createRoom } from './api.js'
import { saveAdminToken } from './adminToken.js'
import { badgeBase, buttonStyles } from './styles.js'

function Wordmark() {
  return (
    <span className="font-display text-[1.6rem] font-bold tracking-[-0.03em]">
      RoleCall<span className="text-open">.</span>
    </span>
  )
}

function Home() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState('')
  const [roomName, setRoomName] = useState('')
  const [createError, setCreateError] = useState('')

  const createRoomMutation = useMutation({
    mutationFn: (name) => createRoom(name),
    onSuccess: (data) => {
      saveAdminToken(data.room.code, data.adminToken)
      navigate(`/admin/${data.room.code}`)
    },
    onError: (error) => setCreateError(error.message),
  })

  function handleOpen(event) {
    event.preventDefault()
    const clean = code.trim().toUpperCase()
    if (!clean) {
      setCodeError('Type the code your organiser shared.')
      return
    }
    navigate(`/rooms/${encodeURIComponent(clean)}`)
  }

  function handleCreate(event) {
    event.preventDefault()
    const clean = roomName.trim()
    if (!clean) {
      setCreateError('Give the room a name first.')
      return
    }
    setCreateError('')
    createRoomMutation.mutate(clean)
  }

  return (
    <main className="mx-auto w-full max-w-[1128px] px-6 py-7 pb-8">
      <header className="flex flex-col items-start gap-1 border-b border-line pb-[18px] sm:flex-row sm:items-baseline sm:justify-between">
        <Wordmark />
        <span className="text-[0.78rem] uppercase tracking-[0.09em] text-muted">ISTE recruitment demo</span>
      </header>

      <section className="grid items-center gap-9 py-10 pb-8 min-[820px]:grid-cols-[1.15fr_0.85fr] min-[820px]:gap-[clamp(32px,6vw,72px)] min-[820px]:py-[clamp(40px,8vw,76px)] min-[820px]:pb-[clamp(32px,5vw,52px)]">
        <div>
          <p className="mb-2 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-open">
            Club staffing, at a glance
          </p>
          <h1 className="m-0 max-w-[12ch] text-[clamp(2.5rem,5.4vw,4.3rem)] leading-[1.02] tracking-[-0.035em]">
            See the job that still needs a person.
          </h1>
          <p className="mt-[22px] max-w-[54ch] text-[1.08rem] leading-[1.62] text-ink-soft">
            Workshop boards fill up fast. RoleCall keeps the empty seat in view, so an organiser can spot
            &ldquo;needs one explainer&rdquo; before the session starts.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4 max-sm:flex-col max-sm:items-start">
            <Link className={buttonStyles.primary} to="/rooms/DEMO-1234">
              Open the demo board
            </Link>
            <span className="text-[0.86rem] text-muted">
              Demo code <code className="font-semibold text-ink">DEMO-1234</code>
            </span>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="relative max-w-[460px] rounded-[18px] border border-line bg-paper-raised p-[18px] shadow-[0_28px_50px_-40px_rgba(32,29,25,0.9)] min-[820px]:max-w-none min-[820px]:rotate-[-1.5deg]"
        >
          <span className="pointer-events-none absolute inset-2 rounded-xl border border-dashed border-line" />
          <div className="relative flex justify-between gap-3 px-1 pb-3.5 pt-0.5 text-[0.78rem] font-bold uppercase tracking-[0.08em] text-muted">
            <span>Figma workshop</span>
            <span className="font-mono tracking-[0.02em]">DEMO-1234</span>
          </div>
          <div className="relative mt-2 flex items-center justify-between gap-3 rounded-[11px] border border-open-line bg-open-soft px-3.5 py-3 shadow-[inset_4px_0_0_var(--color-open)]">
            <div>
              <strong className="block font-display text-[1.08rem]">Explainer</strong>
              <span className="mt-0.5 block text-[0.76rem] text-muted">0 of 1 filled</span>
            </div>
            <span className={`${badgeBase} bg-open text-[#fff7f1]`}>1 seat open</span>
          </div>
          <div className="relative mt-2 flex items-center justify-between gap-3 rounded-[11px] border border-line bg-[#f1ece1] px-3.5 py-3">
            <div>
              <strong className="block font-display text-[1.08rem]">PPT Creator</strong>
              <span className="mt-0.5 block text-[0.76rem] text-muted">1 of 2 filled</span>
            </div>
            <span className={`${badgeBase} bg-[#e8e1d4] text-ink-soft`}>1 seat open</span>
          </div>
          <div className="relative mt-2 flex items-center justify-between gap-3 rounded-[11px] border border-line bg-[#ece7dc] px-3.5 py-3 text-muted">
            <div>
              <strong className="block font-display text-[1.08rem]">Volunteer</strong>
              <span className="mt-0.5 block text-[0.76rem] text-muted">3 of 3 filled</span>
            </div>
            <span className={`${badgeBase} bg-full-soft text-full`}>Full</span>
          </div>
        </div>
      </section>

      <section className="grid gap-4 min-[880px]:grid-cols-2">
        <div className="rounded-[20px] bg-ink p-[clamp(26px,4vw,40px)] text-[#f8f3e9]">
          <h2 className="mb-2 text-[1.65rem]">Joining a board?</h2>
          <p className="text-[0.96rem] text-[#c8bfb0]">
            Enter the code from your organiser. You can look around before adding your name.
          </p>
          <form onSubmit={handleOpen} className="mt-5 flex flex-col gap-[7px] border-t border-white/10 pt-5" noValidate>
            <label htmlFor="room-code" className="text-[0.71rem] font-bold uppercase tracking-[0.1em] text-[#bdb3a3]">
              Room code
            </label>
            <div className="flex flex-col gap-2.5 min-[560px]:flex-row">
              <input
                id="room-code"
                name="code"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value)
                  setCodeError('')
                }}
                placeholder="DEMO-1234"
                autoComplete="off"
                spellCheck="false"
                className="min-w-0 flex-1 rounded-[10px] border border-[#4b453c] bg-[#f8f3e9] px-3.5 py-3 text-base uppercase tracking-[0.06em] text-ink"
              />
              <button className={`${buttonStyles.cream} max-[559px]:w-full`} type="submit">
                Open board
              </button>
            </div>
            {codeError ? (
              <p className="mt-0.5 text-[0.85rem] font-semibold text-[#ffb9a7]" role="alert">
                {codeError}
              </p>
            ) : null}
          </form>
        </div>

        <div className="rounded-[20px] border border-line bg-paper-raised p-[clamp(26px,4vw,40px)]">
          <h2 className="mb-2 text-[1.65rem]">Running a workshop?</h2>
          <p className="text-[0.96rem] text-muted">
            Create a room, then add workshops and seats from a private admin dashboard.
          </p>
          <form onSubmit={handleCreate} className="mt-5 flex flex-col gap-[7px] border-t border-line pt-5" noValidate>
            <label
              htmlFor="room-name"
              className="text-[0.71rem] font-bold uppercase tracking-[0.1em] text-muted"
            >
              Room name
            </label>
            <div className="flex flex-col gap-2.5 min-[560px]:flex-row">
              <input
                id="room-name"
                name="roomName"
                value={roomName}
                onChange={(event) => {
                  setRoomName(event.target.value)
                  setCreateError('')
                }}
                placeholder="Robotics Club Spring"
                maxLength={80}
                className="min-w-0 flex-1 rounded-[10px] border border-line-strong bg-[#fffdf8] px-3.5 py-3 text-base text-ink focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/15"
              />
              <button
                className={`${buttonStyles.primary} max-[559px]:w-full`}
                type="submit"
                disabled={createRoomMutation.isPending}
              >
                {createRoomMutation.isPending ? 'Creating\u2026' : 'Create room'}
              </button>
            </div>
            {createError ? (
              <p className="mt-0.5 text-[0.85rem] font-semibold text-danger" role="alert">
                {createError}
              </p>
            ) : null}
            <p className="mt-1 text-[0.78rem] text-muted">
              You become the admin. The private key is saved in this browser.
            </p>
          </form>
        </div>
      </section>

      <footer className="mt-9 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-line pt-[18px] text-[0.8rem] text-muted">
        <span>Built for the ISTE recruitment task.</span>
        <span>Create a room, add workshops, then share the board code.</span>
      </footer>
    </main>
  )
}

function NotFound() {
  return (
    <main className="mx-auto w-full max-w-[1128px] px-6 py-7 pb-8">
      <header className="border-b border-line pb-[18px]">
        <Link className="font-display text-[1.6rem] font-bold tracking-[-0.03em] text-ink no-underline" to="/">
          RoleCall<span className="text-open">.</span>
        </Link>
      </header>
      <section className="max-w-[640px] py-[clamp(48px,10vw,96px)]">
        <p className="mb-2 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-open">404</p>
        <h1 className="mb-3.5 text-[clamp(2rem,4.5vw,3rem)] leading-[1.05]">That page is not on the board.</h1>
        <p className="max-w-[54ch] text-[1.08rem] leading-[1.62] text-ink-soft">
          Head back home and open the demo, or use the room code your organiser shared.
        </p>
        <Link className={`${buttonStyles.primary} mt-6`} to="/">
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
      <Route path="/admin/:code" element={<Admin />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
