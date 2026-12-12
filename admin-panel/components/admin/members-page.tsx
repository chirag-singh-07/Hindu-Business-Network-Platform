"use client"

import {
  ArrowDownToLineIcon,
  CircleHelpIcon,
  Clock3Icon,
  LockKeyholeIcon,
  SearchIcon,
  ShieldCheckIcon,
  UsersRoundIcon,
} from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const summaries = [
  {
    label: "Total members",
    note: "Awaiting the admin directory API",
    icon: UsersRoundIcon,
  },
  {
    label: "Active accounts",
    note: "Account status is not available here",
    icon: ShieldCheckIcon,
  },
  {
    label: "Recently joined",
    note: "Created-date reporting is not connected",
    icon: Clock3Icon,
  },
]

export function MembersPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Community
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
            Members<span className="text-primary">.</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            A secure workspace for finding accounts and understanding the shape
            of the HBN community.
          </p>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5 font-normal">
          <CircleHelpIcon />
          Directory preview
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {summaries.map(({ label, note, icon: Icon }) => (
          <Card key={label} className="shadow-none">
            <CardContent className="flex items-start gap-3 p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground">
                  {label}
                </p>
                <p className="mt-1 text-2xl font-semibold tracking-tight text-muted-foreground/60">
                  —
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                  {note}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Alert>
        <LockKeyholeIcon />
        <div>
          <AlertTitle>Member records are not connected</AlertTitle>
          <AlertDescription>
            The existing profile routes require a member session and apply
            member-to-member visibility rules. This staff page needs a dedicated
            admin endpoint with an approved data projection and access policy
            before it can show account details or actions.
          </AlertDescription>
        </div>
      </Alert>

      <Card className="shadow-none">
        <CardHeader className="gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <CardTitle className="text-sm">Member directory</CardTitle>
            <CardDescription className="mt-1 text-xs">
              Search, status filters, and exports will be enabled when the
              authorized directory service is available.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" disabled className="w-fit">
            <ArrowDownToLineIcon data-icon="inline-start" />
            Export
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-3 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <InputGroup className="h-10 w-full sm:max-w-sm">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                aria-label="Search members"
                placeholder="Search members…"
                disabled
                className="h-10"
              />
            </InputGroup>
            <Badge variant="secondary" className="w-fit font-normal">
              Filters unavailable
            </Badge>
          </div>

          <div className="overflow-hidden rounded-xl border">
            <div className="overflow-x-auto">
              <Table className="min-w-[620px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Account status</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Membership</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell colSpan={4} className="h-56 text-center">
                      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-8">
                        <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                          <UsersRoundIcon className="size-[18px]" />
                        </span>
                        <p className="text-sm font-medium">
                          No directory data loaded
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                          This is an empty preview, not a count of platform
                          members. Records will appear when the admin API and
                          its staff permissions are implemented.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="flex flex-col gap-2 text-[11px] leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <span>
              Member names, account email, and contact details are not exposed
              in this preview.
            </span>
            <span className="shrink-0">No records loaded</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
