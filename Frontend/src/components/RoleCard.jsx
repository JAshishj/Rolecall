import { badgeBase, buttonStyles } from "../data/styles.js";

export default function RoleCard({ role, member, busy, onClaim, onRelease }) {
  const mine = member
    ? role.claimants.some((claimant) => claimant.id === member.memberId)
    : false;
  const filled = role.claimants.length;
  const open = Math.max(0, role.capacity - filled);
  const isOpen = open > 0;

  const tone = isOpen
    ? "border-open-line bg-[linear-gradient(180deg,var(--color-open-soft),var(--color-paper-raised)_72%)] shadow-[inset_4px_0_0_var(--color-open),0_12px_26px_-24px_rgba(32,29,25,0.8)]"
    : "border-[#ded5c4] bg-[#ede8dd] shadow-card";

  return (
    <article
      className={`flex flex-col gap-2.75 rounded-[14px] border p-4.75 ${tone}`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <h3 className="m-0 text-[1.28rem] leading-[1.15]">{role.name}</h3>
        <span
          className={`${badgeBase} ${isOpen ? "bg-open text-[#fff7f1]" : "bg-full-soft text-full"}`}
        >
          {isOpen ? `${open} seat${open === 1 ? "" : "s"} open` : "Full"}
        </span>
      </div>

      <p className="-mt-1.25 text-[0.78rem] text-muted">
        <strong className="text-ink">{filled}</strong> of {role.capacity} filled
      </p>

      <ul className="m-0 flex min-h-13 list-none flex-col gap-1.5 p-0 text-[0.91rem]">
        {role.claimants.length ? (
          role.claimants.map((claimant) => (
            <li key={claimant.id} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-1.75 flex-none rounded-full bg-line-strong"
              />
              <span className="wrap-break-word">{claimant.name}</span>
              {member && claimant.id === member.memberId ? (
                <span className="rounded-full bg-ink px-1.75 py-px text-[0.65rem] font-bold uppercase tracking-wider text-paper">
                  you
                </span>
              ) : null}
            </li>
          ))
        ) : (
          <li className="italic text-open">
            No one yet &mdash; this is the gap.
          </li>
        )}
      </ul>

      {mine ? (
        <button
          className={buttonStyles.release}
          type="button"
          onClick={() => onRelease(role)}
          disabled={busy}
        >
          {busy ? "Releasing\u2026" : "Release my seat"}
        </button>
      ) : (
        <button
          className={buttonStyles.claim}
          type="button"
          onClick={() => onClaim(role)}
          disabled={busy || !isOpen}
        >
          {busy
            ? "Claiming\u2026"
            : isOpen
              ? "Claim this seat"
              : "No seats left"}
        </button>
      )}
    </article>
  );
}
