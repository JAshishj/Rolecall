import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getAdminRoom } from "../api/admin.js";
import Wordmark from "../components/Wordmark.jsx";
import { DEMO_ROOM_CODE } from "../data/constants.js";
import { badgeBase, buttonStyles } from "../data/styles.js";
import {
  readAdminToken,
  saveAdminToken,
} from "../hooks/useAdminToken.js";
import { useCreateRoom } from "../hooks/useCreateRoom.js";

export default function Home() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [roomName, setRoomName] = useState("");
  const [createError, setCreateError] = useState("");
  const [adminCode, setAdminCode] = useState("");
  const [adminError, setAdminError] = useState("");
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  const createRoomMutation = useCreateRoom({
    onSuccess: (data) => {
      saveAdminToken(data.room.code, data.adminToken);
      navigate(`/admin/${data.room.code}`);
    },
    onError: (error) => setCreateError(error.message),
  });

  function handleOpen(event) {
    event.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!clean) {
      setCodeError("Type the code your organiser shared.");
      return;
    }
    navigate(`/rooms/${encodeURIComponent(clean)}`);
  }

  function handleCreate(event) {
    event.preventDefault();
    const clean = roomName.trim();
    if (!clean) {
      setCreateError("Give the room a name first.");
      return;
    }
    setCreateError("");
    createRoomMutation.mutate(clean);
  }

  async function handleAdminLogin(event) {
    event.preventDefault();
    const clean = adminCode.trim().toUpperCase();
    if (!clean) {
      setAdminError("Enter the room code first.");
      return;
    }

    const savedKey = readAdminToken(clean);
    if (!savedKey) {
      setAdminError(
        `No admin key is saved in this browser for ${clean}. Open the admin page to paste it.`,
      );
      return;
    }

    setAdminError("");
    setCheckingAdmin(true);
    try {
      await getAdminRoom(clean, savedKey);
      navigate(`/admin/${encodeURIComponent(clean)}`);
    } catch (error) {
      if (error.status === 401) {
        setAdminError(
          "The admin key saved for this room was not accepted. Open the admin page to paste a new one.",
        );
      } else if (error.status === 404) {
        setAdminError("No room exists with that code.");
      } else {
        setAdminError(error.message);
      }
    } finally {
      setCheckingAdmin(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-282 px-6 py-7 pb-8">
      <header className="flex items-center border-b border-line pb-4.5">
        <Wordmark />
      </header>

      <section className="grid items-center gap-9 py-10 pb-8 min-[820px]:grid-cols-[1.15fr_0.85fr] min-[820px]:gap-[clamp(32px,6vw,72px)] min-[820px]:py-[clamp(40px,8vw,76px)] min-[820px]:pb-[clamp(32px,5vw,52px)]">
        <div>
          <p className="mb-2 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-open">
            Club staffing, at a glance
          </p>
          <h1 className="m-0 max-w-[12ch] text-[clamp(2.5rem,5.4vw,4.3rem)] leading-[1.02] tracking-[-0.035em]">
            See the job that still needs a person.
          </h1>
          <p className="mt-5.5 max-w-[54ch] text-[1.08rem] leading-[1.62] text-ink-soft">
            Workshop boards fill up fast. RoleCall keeps the empty seat in view,
            so an organiser can spot &ldquo;needs one explainer&rdquo; before
            the session starts.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4 max-sm:flex-col max-sm:items-start">
            <Link
              className={buttonStyles.primary}
              to={`/rooms/${DEMO_ROOM_CODE}`}
            >
              Open the demo board
            </Link>
            <span className="text-[0.86rem] text-muted">
              Demo code{" "}
              <code className="font-semibold text-ink">{DEMO_ROOM_CODE}</code>
            </span>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="relative max-w-115 rounded-[18px] border border-line bg-paper-raised p-4.5 shadow-[0_28px_50px_-40px_rgba(32,29,25,0.9)] min-[820px]:max-w-none min-[820px]:rotate-[-1.5deg]"
        >
          <span className="pointer-events-none absolute inset-2 rounded-xl border border-dashed border-line" />
          <div className="relative flex justify-between gap-3 px-1 pb-3.5 pt-0.5 text-[0.78rem] font-bold uppercase tracking-[0.08em] text-muted">
            <span>Figma workshop</span>
            <span className="font-mono tracking-[0.02em]">
              {DEMO_ROOM_CODE}
            </span>
          </div>
          <div className="relative mt-2 flex items-center justify-between gap-3 rounded-[11px] border border-open-line bg-open-soft px-3.5 py-3 shadow-[inset_4px_0_0_var(--color-open)]">
            <div>
              <strong className="block font-display text-[1.08rem]">
                Explainer
              </strong>
              <span className="mt-0.5 block text-[0.76rem] text-muted">
                0 of 1 filled
              </span>
            </div>
            <span className={`${badgeBase} bg-open text-[#fff7f1]`}>
              1 seat open
            </span>
          </div>
          <div className="relative mt-2 flex items-center justify-between gap-3 rounded-[11px] border border-line bg-[#f1ece1] px-3.5 py-3">
            <div>
              <strong className="block font-display text-[1.08rem]">
                PPT Creator
              </strong>
              <span className="mt-0.5 block text-[0.76rem] text-muted">
                1 of 2 filled
              </span>
            </div>
            <span className={`${badgeBase} bg-[#e8e1d4] text-ink-soft`}>
              1 seat open
            </span>
          </div>
          <div className="relative mt-2 flex items-center justify-between gap-3 rounded-[11px] border border-line bg-[#ece7dc] px-3.5 py-3 text-muted">
            <div>
              <strong className="block font-display text-[1.08rem]">
                Volunteer
              </strong>
              <span className="mt-0.5 block text-[0.76rem] text-muted">
                3 of 3 filled
              </span>
            </div>
            <span className={`${badgeBase} bg-full-soft text-full`}>Full</span>
          </div>
        </div>
      </section>

      <section className="grid gap-4 min-[880px]:grid-cols-2">
        <div className="rounded-[20px] bg-ink p-[clamp(26px,4vw,40px)] text-[#f8f3e9]">
          <h2 className="mb-2 text-[1.65rem]">Joining a board?</h2>
          <p className="text-[0.96rem] text-[#c8bfb0]">
            Enter the code from your organiser. You can look around before
            adding your name.
          </p>
          <form
            onSubmit={handleOpen}
            className="mt-5 flex flex-col gap-1.75 border-t border-white/10 pt-5"
            noValidate
          >
            <label
              htmlFor="room-code"
              className="text-[0.71rem] font-bold uppercase tracking-widest text-[#bdb3a3]"
            >
              Room code
            </label>
            <div className="flex flex-col gap-2.5 min-[560px]:flex-row">
              <input
                id="room-code"
                name="code"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setCodeError("");
                }}
                placeholder={DEMO_ROOM_CODE}
                autoComplete="off"
                spellCheck="false"
                className="min-w-0 flex-1 rounded-[10px] border border-[#4b453c] bg-[#f8f3e9] px-3.5 py-3 text-base uppercase tracking-[0.06em] text-ink"
              />
              <button
                className={`${buttonStyles.cream} max-[559px]:w-full`}
                type="submit"
              >
                Open board
              </button>
            </div>
            {codeError ? (
              <p
                className="mt-0.5 text-[0.85rem] font-semibold text-[#ffb9a7]"
                role="alert"
              >
                {codeError}
              </p>
            ) : null}
          </form>
        </div>

        <div className="rounded-[20px] border border-line bg-paper-raised p-[clamp(26px,4vw,40px)]">
          <h2 className="mb-2 text-[1.65rem]">Running a workshop?</h2>
          <p className="text-[0.96rem] text-muted">
            Create a room, then add workshops and seats from a private admin
            dashboard.
          </p>
          <form
            onSubmit={handleCreate}
            className="mt-5 flex flex-col gap-1.75 border-t border-line pt-5"
            noValidate
          >
            <label
              htmlFor="room-name"
              className="text-[0.71rem] font-bold uppercase tracking-widest text-muted"
            >
              Room name
            </label>
            <div className="flex flex-col gap-2.5 min-[560px]:flex-row">
              <input
                id="room-name"
                name="roomName"
                value={roomName}
                onChange={(event) => {
                  setRoomName(event.target.value);
                  setCreateError("");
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
                {createRoomMutation.isPending
                  ? "Creating\u2026"
                  : "Create room"}
              </button>
            </div>
            {createError ? (
              <p
                className="mt-0.5 text-[0.85rem] font-semibold text-danger"
                role="alert"
              >
                {createError}
              </p>
            ) : null}
            <p className="mt-1 text-[0.78rem] text-muted">
              You become the admin. The private key is saved in this browser.
            </p>
          </form>
        </div>
      </section>

      <section className="mt-4 grid gap-5 rounded-[20px] border border-dashed border-line-strong bg-paper-raised/55 p-[clamp(22px,4vw,34px)] min-[880px]:grid-cols-[1fr_420px] min-[880px]:items-center">
        <div>
          <p className="mb-1 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-open">
            Organiser sign-in
          </p>
          <h2 className="text-[1.4rem]">Already have a room?</h2>
          <p className="mt-1 max-w-[58ch] text-[0.9rem] leading-relaxed text-muted">
            Enter its code. If this browser saved the admin key, the dashboard
            opens without asking you to type it again.
          </p>
        </div>
        <form
          onSubmit={handleAdminLogin}
          className="flex flex-col gap-1.75"
          noValidate
        >
          <label
            htmlFor="admin-room-code"
            className="text-[0.71rem] font-bold uppercase tracking-widest text-muted"
          >
            Room code
          </label>
          <div className="flex flex-col gap-2.5 min-[560px]:flex-row">
            <input
              id="admin-room-code"
              name="adminCode"
              value={adminCode}
              onChange={(event) => {
                setAdminCode(event.target.value);
                setAdminError("");
              }}
              placeholder={DEMO_ROOM_CODE}
              autoComplete="off"
              spellCheck="false"
              className="min-w-0 flex-1 rounded-[10px] border border-line-strong bg-[#fffdf8] px-3.5 py-3 text-base uppercase tracking-[0.06em] text-ink focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/15"
            />
            <button
              className={`${buttonStyles.primary} whitespace-nowrap max-[559px]:w-full`}
              type="submit"
              disabled={checkingAdmin}
            >
              {checkingAdmin ? "Checking\u2026" : "Login as admin"}
            </button>
          </div>
          {adminError ? (
            <p
              className="mt-0.5 text-[0.85rem] font-semibold text-danger"
              role="alert"
            >
              {adminError}{" "}
              {adminCode.trim() ? (
                <Link
                  className="underline underline-offset-2"
                  to={`/admin/${encodeURIComponent(adminCode.trim().toUpperCase())}`}
                >
                  Open the admin page
                </Link>
              ) : null}
            </p>
          ) : null}
        </form>
      </section>

      <footer className="mt-9 border-t border-line pt-4.5 text-[0.8rem] text-muted">
        <span>Create a room, add workshops, then share the board code.</span>
      </footer>
    </main>
  );
}
