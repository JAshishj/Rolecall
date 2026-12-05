import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import AdminWorkshop from './AdminWorkshop.jsx'
import {
  addRole,
  createWorkshop,
  deleteRole,
  deleteWorkshop,
  getAdminRoom,
} from './api.js'
import { clearAdminToken, readAdminToken, saveAdminToken } from './adminToken.js'
import { buttonStyles } from './styles.js'

const fieldClass =
  'w-full min-w-0 rounded-[10px] border border-line-strong bg-[#fffdf8] px-3.5 py-3 text-base text-ink focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/15'

function AdminKeyForm({ code, error, onSubmit, onCancel }) {
  const [value, setValue] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    if (!value.trim()) {
      return
    }
    onSubmit(value.trim())
    setValue('')
  }

  return (
    <main className="min-h-screen py-6 pb-8">
      <div className="mx-auto w-full max-w-[560px] px-6">
        <Link
          className="mb-[18px] inline-block text-[0.82rem] font-semibold text-muted no-underline hover:text-ink"
          to="/"
        >
          &larr; RoleCall home
        </Link>
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-line bg-paper-raised p-6 shadow-card"
        >
          <p className="mb-2 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-open">Admin access</p>
          <h1 className="mb-2 text-[1.8rem] leading-tight">Open the dashboard for {code}</h1>
          <p className="mb-5 text-[0.92rem] leading-relaxed text-muted">
            Paste the admin key you saved when you created this room. It is kept in this browser afterwards.
          </p>
          <label className="flex flex-col gap-1.5">
            <span className="text-[0.71rem] font-bold uppercase tracking-[0.1em] text-muted">Admin key</span>
            <input
              type="password"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="Paste admin key"
              autoComplete="off"
              className={fieldClass}
            />
          </label>
          {error ? (
            <p className="mt-2 text-[0.85rem] font-semibold text-danger" role="alert">
              {error}
            </p>
          ) : null}
          {code === 'DEMO-1234' ? (
            <p className="mt-2 text-[0.8rem] text-muted">
              Demo room key: <code>demo-admin-key-2026</code>
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button className={buttonStyles.primary} type="submit">
              Open dashboard
            </button>
            {onCancel ? (
              <button className={buttonStyles.quiet} type="button" onClick={onCancel}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </main>
  )
}

export default function Admin() {
  const { code = '' } = useParams()
  const roomCode = code.toUpperCase()
  const queryClient = useQueryClient()
  const adminKey = ['admin-room', roomCode]

  const [token, setToken] = useState(() => readAdminToken(roomCode))
  const [showKeyForm, setShowKeyForm] = useState(false)
  const [showToken, setShowToken] = useState(false)
  const [title, setTitle] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  const roomQuery = useQuery({
    queryKey: [...adminKey, token],
    queryFn: () => getAdminRoom(roomCode, token),
    enabled: Boolean(roomCode && token),
    retry: false,
  })

  const room = roomQuery.data
  const unauthorized = roomQuery.error?.status === 401 || roomQuery.error?.status === 404

  const createWorkshopMutation = useMutation({
    mutationFn: (nextTitle) => createWorkshop(roomCode, token, nextTitle),
    onSuccess: (_, nextTitle) => {
      setTitle('')
      setActionError('')
      setNotice(`Added workshop “${nextTitle}”. Now add its roles.`)
      queryClient.invalidateQueries({ queryKey: adminKey })
    },
    onError: (error) => setActionError(error.message),
  })

  const addRoleMutation = useMutation({
    mutationFn: ({ workshopId, role }) => addRole(roomCode, token, workshopId, role),
    onSuccess: () => {
      setActionError('')
      setNotice('Role added. Members can claim it on the public board.')
      queryClient.invalidateQueries({ queryKey: adminKey })
    },
    onError: (error) => {
      setActionError(error.message)
      throw error
    },
  })

  const deleteRoleMutation = useMutation({
    mutationFn: ({ workshopId, roleId }) => deleteRole(roomCode, token, workshopId, roleId),
    onSuccess: () => {
      setActionError('')
      setNotice('Role deleted.')
      queryClient.invalidateQueries({ queryKey: adminKey })
    },
    onError: (error) => {
      setActionError(error.message)
      throw error
    },
  })

  const deleteWorkshopMutation = useMutation({
    mutationFn: (workshopId) => deleteWorkshop(roomCode, token, workshopId),
    onSuccess: () => {
      setActionError('')
      setNotice('Workshop deleted.')
      queryClient.invalidateQueries({ queryKey: adminKey })
    },
    onError: (error) => {
      setActionError(error.message)
      throw error
    },
  })

  const busy =
    createWorkshopMutation.isPending ||
    addRoleMutation.isPending ||
    deleteRoleMutation.isPending ||
    deleteWorkshopMutation.isPending

  function handleKeySubmit(value) {
    saveAdminToken(roomCode, value)
    setToken(value)
    setShowKeyForm(false)
  }

  function handleForgetKey() {
    clearAdminToken(roomCode)
    setToken('')
    queryClient.removeQueries({ queryKey: adminKey })
    setShowKeyForm(false)
  }

  function handleCreateWorkshop(event) {
    event.preventDefault()
    const clean = title.trim()
    if (!clean) {
      setActionError('Add a workshop title first.')
      return
    }
    if (clean.length > 80) {
      setActionError('Keep the workshop title to 80 characters or fewer.')
      return
    }
    setActionError('')
    createWorkshopMutation.mutate(clean)
  }

  async function handleCopyLink() {
    const url = `${window.location.origin}/rooms/${roomCode}`
    try {
      await navigator.clipboard.writeText(url)
      setNotice('Public board link copied.')
    } catch {
      setNotice(`Public board link: ${url}`)
    }
  }

  async function handleCopyKey() {
    try {
      await navigator.clipboard.writeText(token)
      setNotice('Admin key copied. Keep it private.')
    } catch {
      setShowToken(true)
      setNotice('Copy the admin key shown below.')
    }
  }

  if (!token || showKeyForm) {
    return (
      <AdminKeyForm
        code={roomCode}
        error={showKeyForm ? '' : roomQuery.error?.message || ''}
        onSubmit={handleKeySubmit}
        onCancel={token ? () => setShowKeyForm(false) : undefined}
      />
    )
  }

  if (unauthorized) {
    return (
      <AdminKeyForm
        code={roomCode}
        error={roomQuery.error?.message || 'That admin key was not accepted.'}
        onSubmit={handleKeySubmit}
      />
    )
  }

  if (roomQuery.isPending) {
    return (
      <main className="min-h-screen py-6 pb-8">
        <div className="mx-auto w-full max-w-[1108px] px-6">
          <p className="mb-2 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-open">Admin dashboard</p>
          <p className="text-[1.05rem] text-muted">Loading the dashboard&hellip;</p>
        </div>
      </main>
    )
  }

  if (!room) {
    return (
      <main className="min-h-screen py-6 pb-8">
        <div className="mx-auto w-full max-w-[1108px] px-6">
          <p className="mb-2 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-open">Admin dashboard</p>
          <h1 className="mb-3 text-[2rem]">Could not load this room.</h1>
          <p className="text-[0.95rem] text-muted">{roomQuery.error?.message || 'Try again in a moment.'}</p>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen py-6 pb-8">
      <div className="mx-auto w-full max-w-[1108px] px-6">
        <header className="flex flex-col items-start justify-between gap-5 border-b border-line pb-5 min-[820px]:flex-row min-[820px]:items-end">
          <div>
            <Link
              className="mb-[18px] inline-block text-[0.82rem] font-semibold text-muted no-underline hover:text-ink"
              to="/"
            >
              &larr; RoleCall
            </Link>
            <p className="mb-2 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-open">Admin dashboard</p>
            <h1 className="m-0 text-[clamp(2rem,4.4vw,3rem)] leading-[1.05]">{room.name}</h1>
            <p className="mt-2.5 flex flex-wrap items-center gap-2.5 text-[0.85rem] text-muted">
              Room code <code className="font-semibold text-ink-soft">{room.code}</code>
              <span aria-hidden="true" className="size-1 rounded-full bg-line-strong" />
              {room.members.length} member{room.members.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button className={buttonStyles.quiet} type="button" onClick={handleCopyLink}>
              Copy board link
            </button>
            <Link className={buttonStyles.primary} to={`/rooms/${room.code}`}>
              Open public board
            </Link>
            <button className={buttonStyles.quiet} type="button" onClick={handleForgetKey}>
              Forget key
            </button>
          </div>
        </header>

        <div className="mt-5 grid gap-3 rounded-2xl border border-dashed border-line-strong bg-paper-raised/55 px-4 py-3.5 text-[0.88rem] text-muted min-[820px]:grid-cols-[1fr_auto] min-[820px]:items-center">
          <span>
            Share the room code <strong className="text-ink">{room.code}</strong> with your club. Members join from the
            public board; only you see their email and phone.
          </span>
          <span className="text-[0.8rem]">Admin key stays in this browser.</span>
        </div>

        <details className="mt-3 rounded-xl border border-line bg-paper-raised/40 px-4 py-3 text-[0.85rem] text-muted">
          <summary className="cursor-pointer font-semibold text-ink-soft">
            Opening this dashboard in another browser?
          </summary>
          <p className="mb-2 mt-2">
            The admin key is your only way back in. Copy it somewhere safe and paste it into the admin screen on the
            other device.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="cursor-pointer rounded-lg border border-line-strong bg-transparent px-3 py-1.5 text-[0.8rem] font-semibold text-ink hover:border-ink"
              type="button"
              onClick={() => setShowToken((value) => !value)}
            >
              {showToken ? 'Hide key' : 'Show key'}
            </button>
            <button
              className="cursor-pointer rounded-lg border border-line-strong bg-transparent px-3 py-1.5 text-[0.8rem] font-semibold text-ink hover:border-ink"
              type="button"
              onClick={handleCopyKey}
            >
              Copy key
            </button>
            {showToken ? <code className="break-all text-[0.78rem]">{token}</code> : null}
          </div>
        </details>

        {notice ? (
          <p className="mt-4 rounded-lg border-l-[3px] border-accent bg-[#eaf0ea] px-4 py-3 text-[0.9rem] text-ink-soft" role="status">
            {notice}
          </p>
        ) : null}

        {actionError ? (
          <p className="mt-4 rounded-lg border-l-[3px] border-danger bg-[#f8e9e4] px-4 py-3 text-[0.9rem] text-ink-soft" role="alert">
            {actionError}
          </p>
        ) : null}

        <form
          onSubmit={handleCreateWorkshop}
          className="mt-7 grid gap-3 rounded-2xl border border-line bg-paper-raised p-5 shadow-card min-[720px]:grid-cols-[1fr_auto] min-[720px]:items-end"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-[0.71rem] font-bold uppercase tracking-[0.1em] text-muted">New workshop</span>
            <input
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                setActionError('')
              }}
              placeholder="e.g. Arduino Basics"
              maxLength={80}
              className={fieldClass}
            />
          </label>
          <button className={buttonStyles.primary} type="submit" disabled={busy}>
            {createWorkshopMutation.isPending ? 'Adding\u2026' : 'Add workshop'}
          </button>
        </form>

        <section className="mt-8">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="m-0 text-[1.5rem]">Workshops and roles</h2>
            <span className="text-[0.8rem] text-muted">Add seats, then share the board.</span>
          </div>

          {room.workshops.length ? (
            <div className="grid gap-4">
              {room.workshops.map((workshop) => (
                <AdminWorkshop
                  key={workshop.id}
                  workshop={workshop}
                  busy={busy}
                  onAddRole={(workshopId, role) => addRoleMutation.mutateAsync({ workshopId, role })}
                  onDeleteRole={(workshopId, roleId) =>
                    deleteRoleMutation.mutateAsync({ workshopId, roleId })
                  }
                  onDeleteWorkshop={(workshopId) => deleteWorkshopMutation.mutateAsync(workshopId)}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-line-strong px-4 py-5 text-[0.9rem] text-muted">
              No workshops yet. Add one above, then add the roles you need.
            </p>
          )}
        </section>

        <section className="mt-9">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="m-0 text-[1.5rem]">Members</h2>
            <span className="text-[0.8rem] text-muted">Contact details are visible only here.</span>
          </div>

          {room.members.length ? (
            <div className="overflow-x-auto rounded-2xl border border-line bg-paper-raised shadow-card">
              <table className="w-full min-w-[640px] border-collapse text-left text-[0.9rem]">
                <thead>
                  <tr className="border-b border-line text-[0.7rem] uppercase tracking-[0.08em] text-muted">
                    <th className="px-4 py-3 font-bold">Name</th>
                    <th className="px-4 py-3 font-bold">Email</th>
                    <th className="px-4 py-3 font-bold">Phone</th>
                    <th className="px-4 py-3 font-bold">Seats</th>
                  </tr>
                </thead>
                <tbody>
                  {room.members.map((member) => (
                    <tr key={member.id} className="border-b border-line/60 last:border-0">
                      <td className="px-4 py-3 font-semibold">{member.name}</td>
                      <td className="px-4 py-3 text-ink-soft">
                        <a className="underline underline-offset-2" href={`mailto:${member.email}`}>
                          {member.email}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">
                        <a className="underline underline-offset-2" href={`tel:${member.phone}`}>
                          {member.phone}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">
                        {member.roles.length
                          ? member.roles
                              .map((role) => `${role.name} — ${role.workshopTitle}`)
                              .join(', ')
                          : 'No seat yet'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-line-strong px-4 py-5 text-[0.9rem] text-muted">
              Nobody has joined yet. Share the room code when the board is ready.
            </p>
          )}
        </section>

        <footer className="mt-10 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-line pt-[18px] text-[0.78rem] text-muted">
          <span>RoleCall admin: demo room and organiser tools.</span>
          <span>Keep the admin key private.</span>
        </footer>
      </div>
    </main>
  )
}
