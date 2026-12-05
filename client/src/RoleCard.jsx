export default function RoleCard({ role, member, busy, onClaim, onRelease }) {
  const mine = member ? role.claimants.some((claimant) => claimant.id === member.memberId) : false
  const filled = role.claimants.length
  const open = Math.max(0, role.capacity - filled)
  const isOpen = open > 0

  return (
    <article className={`role-card ${isOpen ? 'is-open' : 'is-full'}`}>
      <div className="role-top">
        <h3>{role.name}</h3>
        <span className={`badge ${isOpen ? 'badge-open' : 'badge-full'}`}>
          {isOpen ? `${open} seat${open === 1 ? '' : 's'} open` : 'Full'}
        </span>
      </div>

      <p className="seat-meter">
        <strong>{filled}</strong> of {role.capacity} filled
      </p>

      <ul className="claimants">
        {role.claimants.length ? (
          role.claimants.map((claimant) => (
            <li key={claimant.id}>
              <span className="claimant-name">{claimant.name}</span>
              {member && claimant.id === member.memberId ? <span className="you-tag">you</span> : null}
            </li>
          ))
        ) : (
          <li className="empty-seat">No one yet &mdash; this is the gap.</li>
        )}
      </ul>

      {mine ? (
        <button className="button button-release" type="button" onClick={() => onRelease(role)} disabled={busy}>
          {busy ? 'Releasing\u2026' : 'Release my seat'}
        </button>
      ) : (
        <button
          className="button button-claim"
          type="button"
          onClick={() => onClaim(role)}
          disabled={busy || !isOpen}
        >
          {busy ? 'Claiming\u2026' : isOpen ? 'Claim this seat' : 'No seats left'}
        </button>
      )}
    </article>
  )
}
