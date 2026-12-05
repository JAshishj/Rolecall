import { useState } from "react";
import { Link } from "react-router-dom";
import { DEMO_ROOM_CODE } from "../data/constants.js";
import { buttonStyles, fieldClass } from "../data/styles.js";

export default function AdminKeyForm({ code, error, onSubmit, onCancel }) {
  const [value, setValue] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    if (!value.trim()) {
      return;
    }
    onSubmit(value.trim());
    setValue("");
  }

  return (
    <main className="min-h-screen py-6 pb-8">
      <div className="mx-auto w-full max-w-140 px-6">
        <Link
          className="mb-4.5 inline-block text-[0.82rem] font-semibold text-muted no-underline hover:text-ink"
          to="/"
        >
          &larr; RoleCall home
        </Link>
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-line bg-paper-raised p-6 shadow-card"
        >
          <p className="mb-2 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-open">
            Admin access
          </p>
          <h1 className="mb-2 text-[1.8rem] leading-tight">
            Open the dashboard for {code}
          </h1>
          <p className="mb-5 text-[0.92rem] leading-relaxed text-muted">
            Paste the admin key you saved when you created this room. It is kept
            in this browser afterwards.
          </p>
          <label className="flex flex-col gap-1.5">
            <span className="text-[0.71rem] font-bold uppercase tracking-widest text-muted">
              Admin key
            </span>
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
            <p
              className="mt-2 text-[0.85rem] font-semibold text-danger"
              role="alert"
            >
              {error}
            </p>
          ) : null}
          {code === DEMO_ROOM_CODE ? (
            <p className="mt-2 text-[0.8rem] text-muted">
              Demo room key: <code>demo-admin-key-2026</code>
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button className={buttonStyles.primary} type="submit">
              Open dashboard
            </button>
            {onCancel ? (
              <button
                className={buttonStyles.quiet}
                type="button"
                onClick={onCancel}
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </main>
  );
}
