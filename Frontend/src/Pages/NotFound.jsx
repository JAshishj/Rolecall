import { Link } from 'react-router-dom'
import Wordmark from '../components/Wordmark.jsx'
import { buttonStyles } from '../data/styles.js'

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-[1128px] px-6 py-7 pb-8">
      <header className="border-b border-line pb-[18px]">
        <Link className="text-ink no-underline" to="/">
          <Wordmark />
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
