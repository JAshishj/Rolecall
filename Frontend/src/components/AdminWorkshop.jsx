import { useState } from "react";

const inputClass =
  "w-full min-w-0 rounded-[10px] border border-line-strong bg-[#fffdf8] px-3.5 py-[11px] text-base text-ink focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/15";

export default function AdminWorkshop({
  workshop,
  busy,
  onAddRole,
  onDeleteRole,
  onDeleteWorkshop,
}) {
  const [roleName, setRoleName] = useState("");
  const [capacity, setCapacity] = useState("1");
  const [localError, setLocalError] = useState("");

  const openSeats = workshop.roles.reduce(
    (total, role) => total + Math.max(0, role.capacity - role.claimants.length),
    0,
  );
  const workshopHasClaims = workshop.roles.some(
    (role) => role.claimants.length > 0,
  );

  async function handleAddRole(event) {
    event.preventDefault();
    const cleanName = roleName.trim();
    const seats = Number(capacity);

    if (!cleanName) {
      setLocalError("Add a role name first.");
      return;
    }
    if (!Number.isInteger(seats) || seats < 1 || seats > 99) {
      setLocalError("Seats must be a whole number from 1 to 99.");
      return;
    }

    setLocalError("");
    try {
      await onAddRole(workshop.id, { name: cleanName, capacity: seats });
      setRoleName("");
      setCapacity("1");
    } catch {
      // The parent shows the server message.
    }
  }

  async function handleDeleteWorkshop() {
    if (!window.confirm(`Delete "${workshop.title}" and its roles?`)) {
      return;
    }
    try {
      await onDeleteWorkshop(workshop.id);
    } catch {
      // The parent shows the server message.
    }
  }

  async function handleDeleteRole(role) {
    if (!window.confirm(`Delete the ${role.name} role?`)) {
      return;
    }
    try {
      await onDeleteRole(workshop.id, role.id);
    } catch {
      // The parent shows the server message.
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-paper-raised p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="m-0 text-[1.28rem]">{workshop.title}</h3>
          <p className="mt-1 text-[0.8rem] text-muted">
            {workshop.roles.length} role{workshop.roles.length === 1 ? "" : "s"}{" "}
            ·{" "}
            {openSeats === 0
              ? "fully staffed"
              : `${openSeats} seat${openSeats === 1 ? "" : "s"} open`}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDeleteWorkshop}
          disabled={busy || workshopHasClaims}
          title={
            workshopHasClaims
              ? "Release all claims before deleting this workshop"
              : undefined
          }
          className="cursor-pointer text-[0.8rem] font-semibold text-danger underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Delete workshop
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {workshop.roles.length ? (
          workshop.roles.map((role) => (
            <div
              key={role.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-[#fffdf8] px-3.5 py-3"
            >
              <div>
                <p className="font-semibold">{role.name}</p>
                <p className="text-[0.76rem] text-muted">
                  {role.claimants.length} of {role.capacity} filled
                  {role.claimants.length
                    ? ` · ${role.claimants.map((person) => person.name).join(", ")}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteRole(role)}
                disabled={busy || role.claimants.length > 0}
                title={
                  role.claimants.length
                    ? "Release the claims before deleting this role"
                    : undefined
                }
                className="cursor-pointer text-[0.78rem] font-semibold text-danger underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Delete role
              </button>
            </div>
          ))
        ) : (
          <p className="text-[0.86rem] text-muted">
            No roles yet. Add the first seat below.
          </p>
        )}
      </div>

      <form
        onSubmit={handleAddRole}
        className="mt-4 grid gap-2 border-t border-line pt-4 min-[560px]:grid-cols-[1fr_110px_auto]"
      >
        <input
          value={roleName}
          onChange={(event) => {
            setRoleName(event.target.value);
            setLocalError("");
          }}
          placeholder="Role name, e.g. Explainer"
          maxLength={40}
          aria-label="Role name"
          className={inputClass}
        />
        <input
          type="number"
          min="1"
          max="99"
          value={capacity}
          onChange={(event) => {
            setCapacity(event.target.value);
            setLocalError("");
          }}
          aria-label="Seats"
          className={inputClass}
        />
        <button
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[10px] border border-ink bg-ink px-4 py-2.5 text-[0.9rem] font-semibold text-paper-raised transition duration-150 enabled:hover:bg-open disabled:cursor-not-allowed disabled:opacity-55"
          type="submit"
          disabled={busy}
        >
          Add role
        </button>
      </form>

      {localError ? (
        <p
          className="mt-2 text-[0.82rem] font-semibold text-danger"
          role="alert"
        >
          {localError}
        </p>
      ) : null}
    </section>
  );
}
