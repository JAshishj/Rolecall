const buttonBase =
  "inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border px-[18px] py-2.5 text-[0.94rem] font-semibold no-underline transition duration-150 disabled:cursor-not-allowed disabled:opacity-[0.55] disabled:hover:translate-y-0 enabled:hover:-translate-y-px";

export const buttonStyles = {
  primary: `${buttonBase} border-accent bg-accent text-white enabled:hover:border-accent-strong enabled:hover:bg-accent-strong`,
  quiet: `${buttonBase} border-line-strong bg-transparent text-ink enabled:hover:border-ink enabled:hover:bg-paper-raised`,
  cream: `${buttonBase} border-[#f8f3e9] bg-[#f8f3e9] text-ink enabled:hover:border-open enabled:hover:bg-open enabled:hover:text-white`,
  claim: `${buttonBase} mt-auto w-full border-ink bg-ink text-paper-raised enabled:hover:border-open enabled:hover:bg-open`,
  release: `${buttonBase} mt-auto w-full border-line-strong bg-transparent text-ink-soft enabled:hover:border-danger enabled:hover:text-danger`,
};

export const badgeBase =
  "inline-flex flex-none items-center rounded-full px-[9px] py-1 text-[0.68rem] font-bold uppercase tracking-[0.06em] whitespace-nowrap";

export const fieldClass =
  "w-full min-w-0 rounded-[10px] border border-line-strong bg-[#fffdf8] px-3.5 py-3 text-base text-ink focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/15";
