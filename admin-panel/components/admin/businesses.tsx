"use client"
import { useState } from "react"
import { Building2, CheckCircle2, Search, ChevronDown } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { date, Heading, Results, usePages, type Page } from "./data"
const labels = {
  pending: "Pending",
  verified: "Verified",
  rejected: "Rejected",
  not_submitted: "Not submitted",
}
type Status = keyof typeof labels
type Company = {
  id: string
  name: string
  industry: string
  category: string
  type: string
  status: Status
  updatedAt: string
  createdAt: string
}
type Directory = Page<Company> & { counts: Record<Status, number> }
export function Businesses({
  verification = false,
}: {
  verification?: boolean
}) {
  const [filter, setFilter] = useState<Status | "all">("all")
  const [input, setInput] = useState("")
  const [q, search] = useState("")
  const result = usePages<Directory>(
    "businesses?" + new URLSearchParams({ q, status: filter })
  )
  const counts = result.data?.counts
  const filters = ["all", ...Object.keys(labels)] as const
  return (
    <div className="grid min-w-0 gap-6">
      <Heading
        title={verification ? "Verification" : "Businesses"}
        subtitle={
          verification
            ? "Track the verification status of registered businesses."
            : "Browse company profiles by business name or industry."
        }
        {...result}
      />
      <form
        className="flex gap-2 sm:max-w-lg"
        onSubmit={(e) => {
          e.preventDefault()
          result.first()
          search(input.trim())
        }}
      >
        <InputGroup className="h-10 bg-card">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Business name or industry"
            value={input}
            maxLength={100}
            placeholder="Business name or industry"
            onChange={(e) => setInput(e.target.value)}
          />
        </InputGroup>
        <Button className="h-10" type="submit">
          Search
        </Button>
      </form>
      {q && (
        <Button
          className="w-fit"
          size="sm"
          variant="secondary"
          onClick={() => {
            result.first()
            setInput("")
            search("")
          }}
        >
          Clear search
        </Button>
      )}
      <div
        role="group"
        aria-label="Verification status"
        className="flex flex-wrap gap-2"
      >
        {filters.map((value) => {
          const key = value as Status | "all"
          return (
            <Button
              key={key}
              aria-pressed={key === filter}
              variant={key === filter ? "default" : "outline"}
              onClick={() => {
                result.first()
                setFilter(key)
              }}
            >
              {key === "all" ? "All" : labels[key]}
              <span className="tabular-nums opacity-80">
                {counts
                  ? key === "all"
                    ? Object.values(counts).reduce((a, b) => a + b, 0)
                    : counts[key]
                  : "–"}
              </span>
            </Button>
          )
        })}
      </div>
      <Results
        {...result}
        empty={
          result.data?.items.length
            ? undefined
            : q || filter !== "all"
              ? "No businesses match these filters."
              : "No business profiles yet."
        }
      >
        <div
          className={
            verification
              ? "grid gap-3"
              : "grid gap-4 md:grid-cols-2 2xl:grid-cols-3"
          }
        >
          {result.data?.items.map((b) => (
            <Card key={b.id}>
              <CardContent>
                <details className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 rounded-lg focus-visible:outline-ring">
                    <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Building2 className="size-5" />
                    </span>
                    <div className="min-w-32 flex-1">
                      <h2 className="font-semibold wrap-anywhere">{b.name}</h2>
                      <p className="text-xs wrap-anywhere text-muted-foreground">
                        {b.industry}
                      </p>
                    </div>
                    <Badge
                      variant={
                        b.status === "verified"
                          ? "default"
                          : b.status === "rejected"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {b.status === "verified" && <CheckCircle2 />}
                      {labels[b.status]}
                    </Badge>
                    <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
                  </summary>
                  <dl className="mt-4 grid gap-3 border-t pt-4 text-xs sm:grid-cols-2">
                    {[
                      ["Business type", b.type.replaceAll("_", " ")],
                      ["Category", b.category || "Unspecified"],
                      ["Registered", date(b.createdAt)],
                      ["Profile updated", date(b.updatedAt)],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="mt-1 font-medium wrap-anywhere capitalize">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </details>
              </CardContent>
            </Card>
          ))}
        </div>
      </Results>
      {result.pager}
    </div>
  )
}
