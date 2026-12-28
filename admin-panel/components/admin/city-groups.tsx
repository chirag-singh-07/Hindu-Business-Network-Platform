"use client";
import { useState, type FormEvent } from "react";
import { Heading, Results, usePages, useRequest, type Page, date } from "./data";
import { Decision } from "./decision";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";

type Group = { id: string; slug: string; title: string; city: string; state: string; status: string; description: string };
type Event = { id: string; title: string; venue: string; startsAt: string; endsAt: string; capacity: number; rsvpCount: number; status: string };
type Rsvp = { id: string; memberId: string; status: string; checkedInAt: string | null };

export function CityGroupsAdmin() {
  const request = useRequest();
  const [selectedGroup, setSelectedGroup] = useState<Group>();
  const [selectedEvent, setSelectedEvent] = useState<Event>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const groups = usePages<Page<Group>>("city-groups");
  const events = usePages<Page<Event>>(selectedGroup ? `city-groups/${selectedGroup.id}/events` : "city-groups");
  const rsvps = usePages<Page<Rsvp>>(selectedEvent ? `city-groups/events/${selectedEvent.id}/rsvps` : "city-groups");
  async function createGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form = event.currentTarget, data = new FormData(form);
    try { await request("city-groups", undefined, Object.fromEntries(["slug", "title", "city", "state", "description"].map(key => [key, String(data.get(key) ?? "").trim()])), "POST"); form.reset(); groups.refresh(); setMessage("City group created."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not create group."); }
    finally { setBusy(false); }
  }
  async function createEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selectedGroup) return; setBusy(true); setMessage("");
    const form = event.currentTarget, data = new FormData(form);
    try { await request(`city-groups/${selectedGroup.id}/events`, undefined, { title: String(data.get("title") ?? "").trim(), description: String(data.get("description") ?? "").trim(), venue: String(data.get("venue") ?? "").trim(), startsAt: new Date(String(data.get("startsAt"))).toISOString(), endsAt: new Date(String(data.get("endsAt"))).toISOString(), capacity: Number(data.get("capacity")) }, "POST"); form.reset(); events.refresh(); setMessage("Event draft created. Publish it when details are ready."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not create event."); }
    finally { setBusy(false); }
  }
  async function checkIn(memberId: string) {
    if (!selectedEvent) return; setBusy(true); setMessage("");
    try { await request(`city-groups/events/${selectedEvent.id}/check-in/${memberId}`, undefined, {}, "POST"); rsvps.refresh(); setMessage("Attendance recorded."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not check in member."); }
    finally { setBusy(false); }
  }
  return <div className="grid gap-5"><Heading title="City groups & events" subtitle="Create open city groups, publish events and check in registered members. These are not exclusive chapters." {...groups} />
    {message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}
    <Card><CardHeader><CardTitle>Create city group</CardTitle><CardDescription>Use a short public URL slug, such as jaipur-network.</CardDescription></CardHeader><CardContent><form onSubmit={event => void createGroup(event)}><FieldGroup><div className="grid gap-3 sm:grid-cols-2"><Field><FieldLabel htmlFor="group-title">Name</FieldLabel><Input id="group-title" name="title" minLength={3} maxLength={100} required placeholder="Jaipur business circle" /></Field><Field><FieldLabel htmlFor="group-slug">URL slug</FieldLabel><Input id="group-slug" name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} required placeholder="jaipur-network" /></Field><Field><FieldLabel htmlFor="group-city">City</FieldLabel><Input id="group-city" name="city" minLength={2} maxLength={80} required /></Field><Field><FieldLabel htmlFor="group-state">State</FieldLabel><Input id="group-state" name="state" minLength={2} maxLength={80} required /></Field></div><Field><FieldLabel htmlFor="group-description">Description</FieldLabel><textarea id="group-description" name="description" minLength={20} maxLength={1000} required className="min-h-24 rounded-lg border bg-background p-3" /></Field><Button disabled={busy}>Create group</Button></FieldGroup></form></CardContent></Card>
    <Results {...groups} empty={groups.data?.items.length === 0 ? "No city groups yet." : undefined}><div className="grid gap-3">{groups.data?.items.map(group => <Card key={group.id}><CardHeader><div className="flex justify-between gap-2"><CardTitle>{group.title}</CardTitle><Badge variant="secondary">{group.status}</Badge></div><CardDescription>{group.city}, {group.state} · /city-groups/{group.slug}</CardDescription></CardHeader><CardContent className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => { setSelectedGroup(group); setSelectedEvent(undefined); }}>Manage events</Button><Decision label={group.status === "active" ? "Pause group" : "Activate group"} description="Change public group visibility and event registration availability." path={`city-groups/${group.id}/status`} body={{ status: group.status === "active" ? "paused" : "active" }} requireReason={false} changed={groups.refresh} /></CardContent></Card>)}</div></Results>{groups.pager}
    {selectedGroup && <section className="grid gap-4"><h2 className="text-lg font-semibold">Events in {selectedGroup.title}</h2><Card><CardHeader><CardTitle>Create event draft</CardTitle><CardDescription>Visitors register through a free verified member account. An event lasts at most 12 hours.</CardDescription></CardHeader><CardContent><form onSubmit={event => void createEvent(event)}><FieldGroup><Field><FieldLabel htmlFor="event-title">Title</FieldLabel><Input id="event-title" name="title" minLength={8} maxLength={120} required /></Field><Field><FieldLabel htmlFor="event-description">Description</FieldLabel><textarea id="event-description" name="description" minLength={20} maxLength={2000} required className="min-h-24 rounded-lg border bg-background p-3" /></Field><Field><FieldLabel htmlFor="event-venue">Venue</FieldLabel><Input id="event-venue" name="venue" minLength={3} maxLength={160} required /></Field><div className="grid gap-3 sm:grid-cols-3"><Field><FieldLabel htmlFor="event-start">Starts</FieldLabel><Input id="event-start" name="startsAt" type="datetime-local" required /></Field><Field><FieldLabel htmlFor="event-end">Ends</FieldLabel><Input id="event-end" name="endsAt" type="datetime-local" required /></Field><Field><FieldLabel htmlFor="event-capacity">Places</FieldLabel><Input id="event-capacity" name="capacity" type="number" min={1} max={1000} required /></Field></div><Button disabled={busy}>Create draft</Button></FieldGroup></form></CardContent></Card><Results {...events} empty={events.data?.items.length === 0 ? "No events in this group." : undefined}><div className="grid gap-3">{events.data?.items.map(item => <Card key={item.id}><CardHeader><div className="flex justify-between gap-2"><CardTitle>{item.title}</CardTitle><Badge variant="secondary">{item.status}</Badge></div><CardDescription>{date(item.startsAt)} · {item.venue} · {item.rsvpCount}/{item.capacity} registered</CardDescription></CardHeader><CardContent className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setSelectedEvent(item)}>Registrations</Button>{item.status === "draft" && <Decision label="Publish" description="Make this event visible publicly and open registration." path={`city-groups/events/${item.id}/status`} body={{ status: "published" }} requireReason={false} changed={events.refresh} />}{item.status !== "cancelled" && <Decision label="Cancel event" description="Close registration and hide the public event page." path={`city-groups/events/${item.id}/status`} body={{ status: "cancelled" }} requireReason={false} changed={events.refresh} />}</CardContent></Card>)}</div></Results>{events.pager}</section>}
    {selectedEvent && <section className="grid gap-3"><h2 className="text-lg font-semibold">Registrations for {selectedEvent.title}</h2><Results {...rsvps} empty={rsvps.data?.items.length === 0 ? "No registrations yet." : undefined}><div className="grid gap-2">{rsvps.data?.items.map(row => <Card key={row.id}><CardContent className="flex flex-wrap items-center justify-between gap-2 p-4"><span className="text-sm">Member {row.memberId} · {row.status}</span>{row.status === "going" && <Button size="sm" disabled={busy} onClick={() => void checkIn(row.memberId)}>Check in</Button>}</CardContent></Card>)}</div></Results>{rsvps.pager}</section>}
  </div>;
}
