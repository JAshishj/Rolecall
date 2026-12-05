import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import RoleCard from './RoleCard.jsx'
import { claimRole, getBoard, joinRoom, releaseRole } from './api.js'
import { buttonStyles } from './styles.js'

const POLL_MS = 5000

function storageKey(code) {
  return `rolecall:${code.toUpperCase()}`
}

function readMember(code) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(code))) || null
  } catch {
    return null
  }
}

function openSeatsIn(workshop) {
  return workshop.roles.reduce((total, role) => total + Math.max(0, role.capacity - role.claimants.length), 0)
}

export default function Board() {
  const { code = '' } = useParams()
  const roomCode = code.toUpperCase()
  const queryClient = useQueryClient()
  const roomKey = ['room', roomCode]

  const [member, setMember] = useState(() => readMember(roomCode))
  const [notice, setNotice] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [joinError, setJoinError] = useState('')
  const nameInput = useRef(null)

  useEffect(() => {
    setMember(readMember(roomCode))
    setNotice('')
    setName('')
    setEmail('')
    setPhone('')
    setJoinError('')
  }, [roomCode])

  const boardQuery = useQuery({
    queryKey: roomKey,
    queryFn: () => getBoard(roomCode),
    refetchInterval: (query) => (query.state.data ? POLL_MS : false),
    retry: (failureCount, error) => error.status !== 404 && failureCount < 1,
  })

  const board = boardQuery.data

  function forgetMember(message) {
    localStorage.removeItem(storageKey(roomCode))
    setMember(null)
    setNotice(message)
  }

  const joinMutation = useMutation({
    mutationFn: (details) => joinRoom(roomCode, details),
    onSuccess: (data, details) => {
      const nextMember = { memberId: data.memberId, token: data.token, name: details.name }
      localStorage.setItem(storageKey(roomCode), JSON.stringify(nextMember))
      setMember(nextMember)
      setName('')
      setEmail('')
      setPhone('')
      setJoinError('')
      setNotice(`You are in as ${details.name}. Pick a role below.`)
      queryClient.invalidateQueries({ queryKey: roomKey })
    },
    onError: (error) => setJoinError(error.message),
  })

  const claimMutation = useMutation({
    mutationFn: (role) => claimRole(role.id, member.token),
    onSuccess: (_, role) => {
      setNotice(`Seat claimed. You are on ${role.name}.`)
      queryClient.invalidateQueries({ queryKey: roomKey })
    },
    onError: (error) => {
      if (error.status === 401) {
        forgetMember('Your saved session expired. Add your name again to claim a seat.')
      } else {
        setNotice(error.message)
      }
      queryClient.invalidateQueries({ queryKey: roomKey })
    },
  })

  const releaseMutation = useMutation({
    mutationFn: (role) => releaseRole(role.id, member.token),
    onSuccess: (_, role) => {
      setNotice(`Released your ${role.name} seat. Someone else can take it now.`)
      queryClient.invalidateQueries({ queryKey: roomKey })
    },
    onError: (error) => {
      if (error.status === 401) {
        forgetMember('Your saved session expired. Add your name again to claim a seat.')
      } else {
        setNotice(error.message)
      }
      queryClient.invalidateQueries({ queryKey: roomKey })
    },
  })

  const busyRoleId = claimMutation.isPending
    ? claimMutation.variables?.id
    : releaseMutation.isPending
      ? releaseMutation.variables?.id
      : null

  function handleJoin(event) {
    event.preventDefault()
    const cleanName = name.trim()
    const cleanEmail = email.trim().toLowerCase()
    const cleanPhone = phone.trim()

    if (!cleanName) {
      setJoinError('Add your name first.')
      nameInput.current?.focus()
      return
    }
    if (cleanName.length > 40) {
      setJoinError('Keep your name to 40 characters or fewer.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setJoinError('Enter a valid email address.')
      return
    }
    const digits = cleanPhone.replace(/\D/g, '')
    if (!/^[+()\d\s-]+$/.test(cleanPhone) || digits.length < 7 || digits.length > 15) {
      setJoinError('Enter a valid phone number with 7–15 digits.')
      return
    }

    setJoinError('')
    setNotice('')
    joinMutation.mutate({ name: cleanName, email: cleanEmail, phone: cleanPhone })
  }

  function handleClaim(role) {
    if (!member) {
      setNotice('Add your name above, then claim a seat.')
      nameInput.current?.focus()
      return
    }
    setNotice('')
    claimMutation.mutate(role)
  }

  function handleRelease(role) {
    if (!member) {
      return
    }
    setNotice('')
    releaseMutation.mutate(role)
  }

  if (boardQuery.isPending) {
    return (
      <main className="min-h-screen py-6 pb-8">
        <div className="mx-auto w-full max-w-277 px-6">
          <p className="mb-2 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-open">RoleCall</p>
          <p className="text-[1.05rem] text-muted">Loading the board&hellip;</p>
        </div>
      </main>
    )
  }

  if (!board) {
    return (
      <main className="min-h-screen py-6 pb-8">
        <div className="mx-auto w-full max-w-277 px-6">
          <Link
            className="mb-4.5 inline-block text-[0.82rem] font-semibold text-muted no-underline hover:text-ink"
            to="/"
          >
            &larr; RoleCall home
          </Link>
          <section className="max-w-160 py-[clamp(48px,10vw,96px)]">
            <p className="mb-2 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-open">Board not found</p>
            <h1 className="mb-3.5 text-[clamp(2rem,4.5vw,3rem)] leading-[1.05]">
              We could not open &ldquo;{roomCode}&rdquo;.
            </h1>
            <p className="max-w-[54ch] text-[1.08rem] leading-[1.62] text-ink-soft">
              {boardQuery.error?.message || 'That room code does not match a board.'}
            </p>
            <p className="mt-5.5 text-[0.92rem] text-muted">
              Check the code with your organiser, or open the seeded demo with{' '}
              <Link to="/rooms/DEMO-1234">DEMO-1234</Link>.
            </p>
          </section>
        </div>
      </main>
    )
  }

  const totalOpen = board.workshops.reduce((total, workshop) => total + openSeatsIn(workshop), 0)
  const joining = joinMutation.isPending
  const fieldClass =
    'w-full min-w-0 rounded-[10px] border border-line-strong bg-[#fffdf8] px-3.5 py-[11px] text-base text-ink focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/15'
  const fieldLabelClass = 'text-[0.71rem] font-bold uppercase tracking-[0.1em] text-muted'

  return (
    <main className="min-h-screen py-6 pb-8">
      <div className="mx-auto w-full max-w-277 px-6">
        <header className="flex flex-col items-start justify-between gap-6 border-b border-line pb-5 min-[820px]:flex-row min-[820px]:items-end">
          <div>
            <Link
              className="mb-4.5 inline-block text-[0.82rem] font-semibold text-muted no-underline hover:text-ink"
              to="/"
            >
              &larr; RoleCall
            </Link>
            <p className="mb-2 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-open">Workshop board</p>
            <h1 className="m-0 text-[clamp(2rem,4.4vw,3.1rem)] leading-[1.05]">{board.name}</h1>
            <p className="mt-2.5 flex flex-wrap items-center gap-2.5 text-[0.85rem] text-muted">
              Code <code className="font-semibold text-ink-soft">{board.code}</code>
              <span aria-hidden="true" className="size-1 rounded-full bg-line-strong" />
              {totalOpen === 0 ? 'Every seat is filled' : `${totalOpen} seat${totalOpen === 1 ? '' : 's'} still open`}
            </p>
          </div>
          <div className="flex flex-none flex-col items-start gap-1.5 min-[820px]:items-end">
            <button
              className={buttonStyles.quiet}
              type="button"
              onClick={() => boardQuery.refetch()}
              disabled={busyRoleId !== null || joining}
            >
              Refresh
            </button>
            <span className="text-[0.72rem] text-muted">Auto-refreshes every 5 seconds</span>
          </div>
        </header>

        {member ? (
          <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2 rounded-[11px] border border-dashed border-line-strong bg-paper-raised/55 px-4 py-3.25 text-[0.92rem]">
            <span>
              Playing as <strong>{member.name}</strong>
            </span>
            <span className="text-[0.78rem] text-muted">Your seat is saved in this browser.</span>
          </div>
        ) : (
          <form
            className="mt-5.5 grid gap-6 rounded-2xl border border-line bg-paper-raised p-5 shadow-card min-[820px]:grid-cols-[0.85fr_1.15fr] min-[820px]:items-end"
            onSubmit={handleJoin}
            noValidate
          >
            <div>
              <h2 className="mb-1.5 text-[1.32rem]">Add your details to claim a seat</h2>
              <p className="max-w-[44ch] text-[0.86rem] text-muted">
                The organiser can use your email or phone if plans change. No password; we keep a private token in
                this browser so you can release your own seat.
              </p>
            </div>
            <div className="flex flex-col gap-1.75">
              <div className="grid gap-3 min-[560px]:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className={fieldLabelClass}>Your name</span>
                  <input
                    id="display-name"
                    ref={nameInput}
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value)
                      setJoinError('')
                    }}
                    placeholder="Asha"
                    maxLength={40}
                    autoComplete="name"
                    disabled={joining}
                    className={fieldClass}
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className={fieldLabelClass}>Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value)
                      setJoinError('')
                    }}
                    placeholder="asha@example.com"
                    maxLength={120}
                    autoComplete="email"
                    disabled={joining}
                    className={fieldClass}
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className={fieldLabelClass}>Phone</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value)
                      setJoinError('')
                    }}
                    placeholder="+91 98765 43210"
                    maxLength={25}
                    autoComplete="tel"
                    disabled={joining}
                    className={fieldClass}
                  />
                </label>
                <div className="flex items-end">
                  <button className={`${buttonStyles.primary} w-full`} type="submit" disabled={joining}>
                    {joining ? 'Joining\u2026' : 'Join board'}
                  </button>
                </div>
              </div>
              {joinError ? (
                <p className="mt-0.5 text-[0.85rem] font-semibold text-danger" role="alert">
                  {joinError}
                </p>
              ) : null}
            </div>
          </form>
        )}

        {notice ? (
          <p
            className="mt-4.5 rounded-lg border-l-[3px] border-accent bg-[#eaf0ea] px-4 py-3 text-[0.9rem] text-ink-soft"
            role="status"
            aria-live="polite"
          >
            {notice}
          </p>
        ) : null}

        {boardQuery.isError ? (
          <p className="mt-4 rounded-lg border-l-[3px] border-danger bg-[#f8e9e4] px-4 py-3 text-[0.9rem] text-ink-soft">
            Could not refresh. Showing the last loaded board.{' '}
            <button
              type="button"
              className="font-semibold text-danger underline underline-offset-2"
              onClick={() => boardQuery.refetch()}
            >
              Try again
            </button>
          </p>
        ) : null}

        {board.workshops.length ? (
          board.workshops.map((workshop) => {
            const open = openSeatsIn(workshop)
            return (
              <section className="mt-9" key={workshop.id}>
                <div className="flex flex-col items-start justify-between gap-5 border-b border-line pb-3 min-[560px]:flex-row min-[560px]:items-end">
                  <div>
                    <p className="mb-1 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-muted">
                      Workshop
                    </p>
                    <h2 className="m-0 text-[clamp(1.45rem,2.6vw,1.95rem)]">{workshop.title}</h2>
                  </div>
                  <span
                    className={`flex-none rounded-full border px-2.5 py-1 text-[0.75rem] font-bold whitespace-nowrap ${
                      open === 0
                        ? 'border-line bg-full-soft text-full'
                        : 'border-open-line bg-open-soft text-open'
                    }`}
                  >
                    {open === 0 ? 'Fully staffed' : `${open} seat${open === 1 ? '' : 's'} open`}
                  </span>
                </div>

                {workshop.roles.length ? (
                  <div className="mt-4.5 grid grid-cols-[repeat(auto-fit,minmax(238px,1fr))] gap-4">
                    {workshop.roles.map((role) => (
                      <RoleCard
                        key={role.id}
                        role={role}
                        member={member}
                        busy={busyRoleId === role.id}
                        onClaim={handleClaim}
                        onRelease={handleRelease}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-[0.92rem] text-muted">This workshop has no roles yet.</p>
                )}
              </section>
            )
          })
        ) : (
          <p className="text-[0.92rem] text-muted">This room has no workshops yet.</p>
        )}

        <footer className="mt-12 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-line pt-4.5 text-[0.78rem] text-muted">
          <span>Seats are counted live from saved claims.</span>
          <span>
            Room code <code>{board.code}</code>
          </span>
        </footer>
      </div>
    </main>
  )
}
