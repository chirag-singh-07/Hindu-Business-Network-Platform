"use client";
import { useState, type FormEvent } from "react";
import { api, State, Title, useData, type Page } from "./shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";

type Entry = { id: string; title: string; courseDate: string; hours: number; status: "pending" | "approved" | "rejected"; reviewReason: string | null; proofUrl: string | null };
type Progress = { credits: number; pending: number; approved: number; rejected: number; label: string };

export function Education() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [before, setBefore] = useState("");
  const todayInIndia = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const progress = useData<Progress>("/education/progress");
  const entries = useData<Page<Entry>>(`/education/me${before ? `?before=${before}` : ""}`);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form = event.currentTarget, data = new FormData(form);
    const proofUrl = String(data.get("proofUrl") ?? "").trim();
    try {
      await api("/education", "POST", {
        clientId: crypto.randomUUID().replaceAll("-", ""),
        title: String(data.get("title") ?? "").trim(),
        courseDate: String(data.get("courseDate") ?? ""),
        hours: Number(data.get("hours")),
        ...(proofUrl ? { proofUrl } : {}),
      });
      form.reset(); setBefore(""); entries.refresh(); progress.refresh();
      setMessage("Course submitted for staff review. Credits appear after approval.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not submit this course."); }
    finally { setBusy(false); }
  }
  return <section className="grid gap-5">
    <Title title="Learning & credits" description="Record completed courses. HBN staff review attendance before awarding one internal credit per approved hour, up to ten per course." refresh={() => { progress.refresh(); entries.refresh(); }} />
    {message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}
    <State {...progress}>{progress.data && <div className="grid gap-3 sm:grid-cols-3"><Card><CardHeader><CardDescription>Approved credits</CardDescription><CardTitle className="text-3xl">{progress.data.credits}</CardTitle></CardHeader></Card><Card><CardHeader><CardDescription>Awaiting review</CardDescription><CardTitle className="text-3xl">{progress.data.pending}</CardTitle></CardHeader></Card><Card><CardHeader><CardDescription>Approved courses</CardDescription><CardTitle className="text-3xl">{progress.data.approved}</CardTitle></CardHeader></Card></div>}</State>
    <p className="text-sm text-muted-foreground">HBN learning credits are an internal activity measure, not an external certification.</p>
    <Card><CardHeader><CardTitle>Submit course attendance</CardTitle><CardDescription>Use the date you completed the course. A proof link is optional and visible only to you and staff.</CardDescription></CardHeader><CardContent><form onSubmit={event => void submit(event)}><FieldGroup><Field><FieldLabel htmlFor="course-title">Course title</FieldLabel><Input id="course-title" name="title" required minLength={8} maxLength={160} placeholder="Business leadership workshop" /></Field><div className="grid gap-4 sm:grid-cols-2"><Field><FieldLabel htmlFor="course-date">Completion date</FieldLabel><Input id="course-date" name="courseDate" type="date" required max={todayInIndia} /></Field><Field><FieldLabel htmlFor="course-hours">Completed hours</FieldLabel><Input id="course-hours" name="hours" type="number" required min={1} max={10} step={1} placeholder="1 to 10" /></Field></div><Field><FieldLabel htmlFor="course-proof">Proof link (optional)</FieldLabel><Input id="course-proof" name="proofUrl" type="url" maxLength={2048} pattern="https://.*" placeholder="https://example.org/certificate" /></Field><Button disabled={busy} className="w-fit">{busy ? "Submitting…" : "Submit for review"}</Button></FieldGroup></form></CardContent></Card>
    <h2 className="text-lg font-semibold">My courses</h2>
    <State {...entries} empty={entries.data?.items.length === 0 ? "No courses submitted yet." : undefined}><div className="grid gap-3">{entries.data?.items.map(item => <Card key={item.id}><CardHeader><div className="flex flex-wrap items-center justify-between gap-2"><CardTitle>{item.title}</CardTitle><Badge variant={item.status === "rejected" ? "destructive" : "secondary"}>{item.status}</Badge></div><CardDescription>{new Date(item.courseDate).toLocaleDateString("en-IN")} · {item.hours} hour{item.hours === 1 ? "" : "s"}</CardDescription></CardHeader>{item.reviewReason && <CardContent className="text-sm text-muted-foreground">Staff note: {item.reviewReason}</CardContent>}</Card>)}</div></State>
    {entries.data?.nextCursor && <Button variant="outline" className="w-fit" onClick={() => setBefore(entries.data!.nextCursor!)}>Older courses</Button>}
  </section>;
}
