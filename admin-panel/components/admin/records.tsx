"use client"
import { useState } from "react"
import { Eye, Star, UsersRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { CreateRecord, DeleteRecord } from "./controls"
import { date, Results, useData, usePages, type Page } from "./data"

type Review = {
  id: string
  subjectId: string
  rating: number
  createdAt: string
  staffAuthored: boolean
}
type Draft = {
  id: string
  title: string
  copy: string
  url: string
  updatedAt: string
}
function ReviewText({ path, changed }: { path: string; changed: () => void }) {
  const result = useData<{ text: string }>(path)
  return (
    <Results {...result}>
      <div className="grid gap-4 border-t pt-4">
        <p className="wrap-anywhere whitespace-pre-wrap">{result.data?.text}</p>
        <DeleteRecord kind="review" path={path} changed={changed} />
      </div>
    </Results>
  )
}
export function ReviewRecords({ changed }: { changed: () => void }) {
  const result = usePages<Page<Review>>("reviews/records?limit=10")
  const [open, toggle] = useState("")
  return (
    <section className="grid min-w-0 grid-cols-1 gap-4 border-t pt-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Review records
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            All dates. Opening review text is logged. To add a review, open an
            active member.
          </p>
        </div>
        <Button nativeButton={false} render={<a href="#members" />}>
          <UsersRound data-icon="inline-start" />
          Choose member
        </Button>
      </div>
      <Results
        {...result}
        empty={result.data?.items.length ? undefined : "No reviews yet."}
      >
        {result.data?.items.map((r) => (
          <Card key={r.id}>
            <CardContent className="grid grid-cols-1 gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="grid gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>
                      <Star data-icon="inline-start" />
                      {r.rating} / 5
                    </Badge>
                    <Badge variant="secondary">
                      {r.staffAuthored ? "HBN staff" : "Peer review"}
                    </Badge>
                    <time className="text-xs text-muted-foreground">
                      {date(r.createdAt)}
                    </time>
                  </div>
                  <p className="text-xs wrap-anywhere text-muted-foreground">
                    Member ID {r.subjectId}
                  </p>
                </div>
                <Button
                  variant="outline"
                  aria-expanded={open === r.id}
                  onClick={() => toggle(open === r.id ? "" : r.id)}
                >
                  <Eye data-icon="inline-start" />
                  {open === r.id ? "Hide review" : "View review"}
                </Button>
              </div>
              {open === r.id && (
                <ReviewText
                  path={"reviews/records/" + r.id}
                  changed={() => {
                    toggle("")
                    result.refresh()
                    changed()
                  }}
                />
              )}
            </CardContent>
          </Card>
        ))}
      </Results>
      {result.pager}
    </section>
  )
}

export function DraftRecords({ changed }: { changed: () => void }) {
  const path = "ad-drafts/mine"
  const result = usePages<Page<Draft>>(path + "?limit=10")
  function reload() {
    result.refresh()
    changed()
  }
  return (
    <section className="grid grid-cols-1 gap-4 border-t pt-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          My advertisement drafts
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your saved drafts across all dates. Other accounts&rsquo; drafts stay
          private.
        </p>
      </div>
      <CreateRecord
        kind="draft"
        path={path}
        changed={() => {
          result.first()
          reload()
        }}
      />
      <Results
        {...result}
        empty={
          result.data?.items.length ? undefined : "You have no saved drafts."
        }
      >
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {result.data?.items.map((d) => (
            <Card key={d.id} className="min-w-0">
              <CardHeader>
                <CardTitle className="wrap-anywhere">{d.title}</CardTitle>
                <CardDescription>Saved {date(d.updatedAt)}</CardDescription>
              </CardHeader>
              <CardContent className="grid min-w-0 grid-cols-1 gap-4">
                <p className="wrap-anywhere whitespace-pre-wrap">{d.copy}</p>
                <p className="text-sm wrap-anywhere text-muted-foreground">
                  {d.url}
                </p>
                <DeleteRecord
                  kind="draft"
                  path={path + "/" + d.id}
                  changed={reload}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      </Results>
      {result.pager}
    </section>
  )
}
