import { ShieldCheck } from "lucide-react"
import { BrandMark } from "@/components/brand-mark"

export function SessionLoadingCard() {
  return (
    <div className="relative isolate grid min-h-svh place-items-center overflow-hidden bg-background px-5 py-12 text-foreground">
      <div
        aria-hidden="true"
        className="absolute -z-10 size-[min(110vw,38rem)] rounded-full border border-primary/10 bg-primary/[0.025] ring-[5rem] ring-primary/[0.025]"
      />
      <div
        className="grid justify-items-center text-center"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <div className="relative grid size-24 place-items-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-primary/15 border-t-primary border-r-primary motion-safe:animate-spin motion-safe:[animation-duration:1.5s]"
          />
          <BrandMark
            size="lg"
            priority
            className="size-[4.5rem] shadow-lg shadow-primary/15"
          />
        </div>
        <p className="mt-7 text-sm font-medium text-muted-foreground">
          Hindu Business Network
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          Checking your session
        </h1>
        <p className="mt-3 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <ShieldCheck
            aria-hidden="true"
            className="size-4 shrink-0 text-primary"
          />
          Verifying admin access
        </p>
      </div>
    </div>
  )
}
