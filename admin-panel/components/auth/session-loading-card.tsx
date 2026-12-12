import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

export function SessionLoadingCard() {
  return (
    <Card className="border-border/70 shadow-xl shadow-foreground/5 [--card-spacing:--spacing(6)] sm:[--card-spacing:--spacing(7)]">
      <CardHeader className="gap-2">
        <div className="flex items-center gap-2.5">
          <Spinner />
          <CardTitle>Checking your session</CardTitle>
        </div>
        <CardDescription>
          Verifying your admin credentials with the platform API.
        </CardDescription>
      </CardHeader>
      <Separator />
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-11 w-full" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-11 w-full" />
        </div>
        <Skeleton className="h-11 w-full" />
      </CardContent>
    </Card>
  )
}
