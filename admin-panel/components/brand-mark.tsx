import Image from "next/image"
import { cn } from "cn"

type BrandMarkProps = {
  size?: "sm" | "md" | "lg"
  className?: string
  priority?: boolean
}

const sizeClasses = {
  sm: "size-9",
  md: "size-11",
  lg: "size-14",
} as const

const pixelSizes = {
  sm: 36,
  md: 44,
  lg: 56,
} as const

export function BrandMark({
  size = "md",
  className,
  priority = false,
}: BrandMarkProps) {
  const px = pixelSizes[size]
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full bg-card ring-2 ring-primary/30",
        sizeClasses[size],
        className
      )}
    >
      <Image
        src="/hbn-logo.jpg"
        alt="Hindu Business Network logo"
        width={px}
        height={px}
        priority={priority}
        className="size-full scale-105 object-cover"
      />
    </div>
  )
}
