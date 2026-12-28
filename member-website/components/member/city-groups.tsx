"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { api, State, Title, useData, type Page } from "./shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";

type Group = { id: string; slug: string; title: string; city: string; state: string; description: string };
type Event = { id: string; title: string; description: string; venue: string; startsAt: string; endsAt: string; capacity: number; rsvpCount: number; status: string };
type Membership = { group: Group | null };
type Rsvp = { eventId: string; status: string; event: Event | null };

function shareEvent(item: Event) {
  const url = new URL(`/events/${item.id}`, "https://hindubusinessnetwork.in");
  window.open(`https://wa.me/?text=${encodeURIComponent(`${item.title} — ${url}`)}`, "_blank", "noopener,noreferrer");
}

export function CityGroups() {
  const searchParams = useSearchParams();
  const sharedEventId = /^[a-fA-F0-9]{24}$/.test(searchParams.get("event") ?? "") ? searchParams.get("event")! : "";
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [filters, setFilters] = useState({ city: "", state: "" });
  const [before, setBefore] = useState("");
  const [selected, setSelected] = useState<Group>();
  const [eventBefore, setEventBefore] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const query = new URLSearchParams({ ...(filters.city ? { city: filters.city } : {}), ...(filters.state ? { state: filters.state } : {}), ...(before ? { before } : {}) });
  const groups = useData<Page<Group>>(`/city-groups/public?${query}`);
  const joined = useData<Page<Membership>>("/city-groups/me");
  const registrations = useData<Page<Rsvp>>("/city-groups/me/rsvps");
  const events = useData<Page<Event>>(selected ? `/city-groups/public/${selected.id}/events${eventBefore ? `?before=${eventBefore}` : ""}` : "/city-groups/public");
  const sharedEvent = useData<Event>(sharedEventId ? `/city-groups/public/events/${sharedEventId}` : "/city-groups/public");
  const joinedIds = new Set(joined.data?.items.map(item => item.group?.id).filter(Boolean));
  const going = new Set(registrations.data?.items.filter(item => item.status === "going" || item.status === "attended").map(item => item.eventId));
  async function act(path: string, method: "POST" | "DELETE", success: string) {
    setBusy(true); setMessage("");
    try { await api(path, method); joined.refresh(); registrations.refresh(); events.refresh(); setMessage(success); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not update registration."); }
    finally { setBusy(false); }
  }
  return <section className="grid gap-5">
    <Title title="City groups & events" description="Meet HBN members in open city groups. These are not exclusive chapters. Visitors can register with a free verified account." refresh={() => { groups.refresh(); joined.refresh(); registrations.refresh(); events.refresh(); }} />
    {message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}
    <section className="grid gap-3"><h2 className="text-lg font-semibold">My event registrations</h2><State {...registrations} empty={registrations.data?.items.length === 0 ? "You have not registered for an event yet." : undefined}><div className="grid gap-2 sm:grid-cols-2">{registrations.data?.items.map(item => <Card key={item.eventId}><CardHeader><CardTitle>{item.event?.title ?? "Event unavailable"}</CardTitle><CardDescription>{item.event ? new Date(item.event.startsAt).toLocaleString("en-IN") : ""} · {item.event?.venue ?? ""}</CardDescription></CardHeader><CardContent><Badge variant={item.event?.status === "cancelled" ? "destructive" : "secondary"}>{item.event?.status === "cancelled" ? "Event cancelled" : item.status === "attended" ? "Attended" : "Registered"}</Badge></CardContent></Card>)}</div></State></section>
    {sharedEventId && <State {...sharedEvent} empty={!sharedEvent.data ? "This event is unavailable." : undefined}>{sharedEvent.data && <Card><CardHeader><CardTitle>{sharedEvent.data.title}</CardTitle><CardDescription>{new Date(sharedEvent.data.startsAt).toLocaleString("en-IN")} · {sharedEvent.data.venue}</CardDescription></CardHeader><CardContent className="grid gap-3"><p>{sharedEvent.data.description}</p><p className="text-sm text-muted-foreground">{sharedEvent.data.rsvpCount} of {sharedEvent.data.capacity} places reserved</p><Button className="w-fit" disabled={busy || (!going.has(sharedEventId) && sharedEvent.data.rsvpCount >= sharedEvent.data.capacity)} variant={going.has(sharedEventId) ? "outline" : "default"} onClick={() => void act(`/city-groups/events/${sharedEventId}/rsvp`, going.has(sharedEventId) ? "DELETE" : "POST", going.has(sharedEventId) ? "Registration cancelled." : "You are registered.")}>{going.has(sharedEventId) ? "Cancel registration" : "Register for event"}</Button></CardContent></Card>}</State>}
    <form onSubmit={event => { event.preventDefault(); setFilters({ city: city.trim(), state: state.trim() }); setBefore(""); }} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><Input value={city} onChange={event => setCity(event.target.value)} placeholder="City" maxLength={80} aria-label="Filter city" /><Input value={state} onChange={event => setState(event.target.value)} placeholder="State" maxLength={80} aria-label="Filter state" /><Button>Find groups</Button></form>
    <State {...groups} empty={groups.data?.items.length === 0 ? "No city groups found." : undefined}><div className="grid gap-3 sm:grid-cols-2">{groups.data?.items.map(group => <Card key={group.id}><CardHeader><CardTitle>{group.title}</CardTitle><CardDescription>{group.city}, {group.state}</CardDescription></CardHeader><CardContent className="grid gap-3"><p className="text-sm leading-6">{group.description}</p><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => { setSelected(group); setEventBefore(""); }}>View events</Button><Button disabled={busy} variant={joinedIds.has(group.id) ? "outline" : "default"} onClick={() => void act(`/city-groups/${group.id}/join`, joinedIds.has(group.id) ? "DELETE" : "POST", joinedIds.has(group.id) ? "Left group." : "Joined group.")}>{joinedIds.has(group.id) ? "Leave group" : "Join group"}</Button></div></CardContent></Card>)}</div></State>
    {groups.data?.nextCursor && <Button variant="outline" onClick={() => setBefore(groups.data!.nextCursor!)}>More groups</Button>}
    {selected && <div className="grid gap-3"><div className="flex items-center justify-between gap-2"><h2 className="text-lg font-semibold">Events in {selected.title}</h2><Badge variant="secondary">{selected.city}</Badge></div><State {...events} empty={events.data?.items.length === 0 ? "No upcoming events yet." : undefined}>{events.data?.items.map(item => <Card key={item.id}><CardHeader><CardTitle>{item.title}</CardTitle><CardDescription>{new Date(item.startsAt).toLocaleString("en-IN")} · {item.venue}</CardDescription></CardHeader><CardContent className="grid gap-3"><p className="whitespace-pre-wrap break-words text-sm">{item.description}</p><p className="text-xs text-muted-foreground">{item.rsvpCount} of {item.capacity} places reserved</p><Button className="w-fit" disabled={busy || (!going.has(item.id) && item.rsvpCount >= item.capacity)} variant={going.has(item.id) ? "outline" : "default"} onClick={() => void act(`/city-groups/events/${item.id}/rsvp`, going.has(item.id) ? "DELETE" : "POST", going.has(item.id) ? "Registration cancelled." : "You are registered.")}>{going.has(item.id) ? "Cancel registration" : item.rsvpCount >= item.capacity ? "Event full" : "Register for event"}</Button><Button className="w-fit" variant="outline" onClick={() => shareEvent(item)}>Invite via WhatsApp</Button></CardContent></Card>)}</State>{events.data?.nextCursor && <Button variant="outline" onClick={() => setEventBefore(events.data!.nextCursor!)}>More events</Button>}</div>}
  </section>;
}
