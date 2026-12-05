import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import RoleCard from './RoleCard.jsx'
import { claimRole, getBoard, joinRoom, releaseRole } from './api.js'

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
  const [board, setBoard] = useState(null)
  const [member, setMember] = useState(() => readMember(roomCode))
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyRoleId, setBusyRoleId] = useState(null)
  const [name, setName] = useState('')
  const [joinError, setJoinError] = useState('')
  const [joining, setJoining] = useState(false)
  const nameInput = useRef(null)

  const loadBoard = useCallback(
    async (options = {}) => {
      try {
        const data = await getBoard(roomCode)
        setBoard(data)
        setLoadError('')
      } catch (error) {
        if (!options.silent) {
          setLoadError(error.message)
        }
      } finally {
        if (!options.silent) {
          setLoading(false)
        }
      }
    },
    [roomCode],
  )

  useEffect(() => {
    setLoading(true)
    setBoard(null)
    setNotice('')
    setMember(readMember(roomCode))
    loadBoard()
  }, [roomCode, loadBoard])

  useEffect(() => {
    if (!board) {
      return undefined
    }
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !busyRoleId && !joining) {
        loadBoard({ silent: true })
      }
    }, POLL_MS)
    return () => window.clearInterval(timer)
  }, [board, busyRoleId, joining, loadBoard])

  async function handleJoin(event) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setJoinError('Add your name first.')
      nameInput.current?.focus()
      return
    }
    if (trimmed.length > 40) {
      setJoinError('Keep your name to 40 characters or fewer.')
      return
    }

    setJoining(true)
    setJoinError('')
    setNotice('')
    try {
      const data = await joinRoom(roomCode, trimmed)
      const nextMember = { memberId: data.memberId, token: data.token, name: trimmed }
      localStorage.setItem(storageKey(roomCode), JSON.stringify(nextMember))
      setMember(nextMember)
      setName('')
      setNotice(`You are in as ${trimmed}. Pick a role below.`)
    } catch (error) {
      setJoinError(error.message)
    } finally {
      setJoining(false)
    }
  }

  function forgetMember(message) {
    localStorage.removeItem(storageKey(roomCode))
    setMember(null)
    setNotice(message)
  }

  async function handleClaim(role) {
    if (!member) {
      setNotice('Add your name above, then claim a seat.')
      nameInput.current?.focus()
      return
    }

    setBusyRoleId(role.id)
    setNotice('')
    try {
      await claimRole(role.id, member.token)
      setNotice(`Seat claimed. You are on ${role.name}.`)
      await loadBoard({ silent: true })
    } catch (error) {
      if (error.status === 401) {
        forgetMember('Your saved session expired. Add your name again to claim a seat.')
      } else {
        setNotice(error.message)
      }
      await loadBoard({ silent: true })
    } finally {
      setBusyRoleId(null)
    }
  }

  async function handleRelease(role) {
    if (!member) {
      return
    }

    setBusyRoleId(role.id)
    setNotice('')
    try {
      await releaseRole(role.id, member.token)
      setNotice(`Released your ${role.name} seat. Someone else can take it now.`)
      await loadBoard({ silent: true })
    } catch (error) {
      if (error.status === 401) {
        forgetMember('Your saved session expired. Add your name again to claim a seat.')
      } else {
        setNotice(error.message)
      }
      await loadBoard({ silent: true })
    } finally {
      setBusyRoleId(null)
    }
  }

  if (loading) {
    return (
      <main className="board-page">
        <div className="board-shell">
          <p className="eyebrow">RoleCall</p>
          <p className="loading-note">Loading the board&hellip;</p>
        </div>
      </main>
    )
  }

  if (!board) {
    return (
      <main className="board-page">
        <div className="board-shell">
          <Link className="back-link" to="/">
            &larr; RoleCall home
          </Link>
          <section className="missing-board">
            <p className="eyebrow">Board not found</p>
            <h1>We could not open &ldquo;{roomCode}&rdquo;.</h1>
            <p className="lede">{loadError || 'That room code does not match a board.'}</p>
            <p className="muted">
              Check the code with your organiser, or open the seeded demo with{' '}
              <Link to="/rooms/DEMO-1234">DEMO-1234</Link>.
            </p>
          </section>
        </div>
      </main>
    )
  }

  const totalOpen = board.workshops.reduce((total, workshop) => total + openSeatsIn(workshop), 0)

  return (
    <main className="board-page">
      <div className="board-shell">
        <header className="board-header">
          <div>
            <Link className="back-link" to="/">
              &larr; RoleCall
            </Link>
            <p className="eyebrow">Workshop board</p>
            <h1>{board.name}</h1>
            <p className="board-code">
              Code <code>{board.code}</code>
              <span className="dot" aria-hidden="true" />
              {totalOpen === 0 ? 'Every seat is filled' : `${totalOpen} seat${totalOpen === 1 ? '' : 's'} still open`}
            </p>
          </div>
          <div className="board-tools">
            <button
              className="button button-quiet"
              type="button"
              onClick={() => loadBoard()}
              disabled={busyRoleId !== null || joining}
            >
              Refresh
            </button>
            <span className="auto-note">Auto-refreshes every 5 seconds</span>
          </div>
        </header>

        {member ? (
          <div className="identity">
            <span>
              Playing as <strong>{member.name}</strong>
            </span>
            <span className="identity-note">Your seat is saved in this browser.</span>
          </div>
        ) : (
          <form className="join-form" onSubmit={handleJoin}>
            <div className="join-copy">
              <h2>Add your name to claim a seat</h2>
              <p>No password. We keep a private token in this browser so you can release your own seat later.</p>
            </div>
            <div className="join-controls">
              <label htmlFor="display-name">Your name</label>
              <div className="join-row">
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
                />
                <button className="button button-primary" type="submit" disabled={joining}>
                  {joining ? 'Joining\u2026' : 'Join board'}
                </button>
              </div>
              {joinError ? (
                <p className="form-error" role="alert">
                  {joinError}
                </p>
              ) : null}
            </div>
          </form>
        )}

        {notice ? (
          <p className="notice" role="status" aria-live="polite">
            {notice}
          </p>
        ) : null}

        {board.workshops.length ? (
          board.workshops.map((workshop) => {
            const open = openSeatsIn(workshop)
            return (
              <section className="workshop" key={workshop.id}>
                <div className="workshop-heading">
                  <div>
                    <p className="eyebrow">Workshop</p>
                    <h2>{workshop.title}</h2>
                  </div>
                  <span className={`workshop-count ${open === 0 ? 'is-full' : ''}`}>
                    {open === 0 ? 'Fully staffed' : `${open} seat${open === 1 ? '' : 's'} open`}
                  </span>
                </div>

                {workshop.roles.length ? (
                  <div className="role-grid">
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
                  <p className="muted">This workshop has no roles yet.</p>
                )}
              </section>
            )
          })
        ) : (
          <p className="muted">This room has no workshops yet.</p>
        )}

        <footer className="board-footer">
          <span>Seats are counted live from saved claims.</span>
          <span>
            Demo code <code>DEMO-1234</code>
          </span>
        </footer>
      </div>
    </main>
  )
}
