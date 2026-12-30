"use client";
import {
  CheckedForm,
  CheckedField,
  CheckedTextarea,
  CheckedSelect,
  formData,
} from "@/components/checked-form";
import Link from "next/link";
import {
  useEffect,
  useState,
  useCallback,
  useId,
  type ReactNode,
  type FormEvent,
} from "react";
import { useToast } from "@/components/ui/toast-provider";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { example } from "@/lib/field-rules";
import { FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  LoaderCircle,
  Inbox,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  Flag,
} from "lucide-react";
import { memberApiFetch } from "@/lib/member-session";

export type Page<T> = { items: T[]; nextCursor: string | null };
export type Profile = {
  displayName: string;
  membershipBadge?: "premium" | null;
  headline?: string;
  bio?: string;
  city?: string;
  state?: string;
  countryCode?: string;
  fullName?: string;
  visibility?: string;
  locationVisibility?: string;
};
export type Plan = {
  tier: string;
  planCode: string;
  subscriptionStatus: string;
  currentPeriodEnd?: string;
  entitlements: string[];
};
export type User = { id: string; email: string; role: string };
export async function api<T = unknown>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await memberApiFetch(path, {
    method,
    signal,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      Array.isArray(data?.message)
        ? data.message.join(" ")
        : (data?.message ?? "Request failed. Please try again."),
    );
  return data as T;
}
export function useData<T>(path: string, interval = 0) {
  const [state, set] = useState<{ path: string; data?: T; error?: string }>();
  const [version, bump] = useState(0);
  const refresh = useCallback(() => bump((n) => n + 1), []);
  useEffect(() => {
    const abort = new AbortController();
    let running = false;
    async function load() {
      if (running) return;
      running = true;
      try {
        const data = await api<T>(path, "GET", undefined, abort.signal);
        if (!abort.signal.aborted) set({ path, data });
      } catch (e) {
        if (!abort.signal.aborted)
          set({
            path,
            error: e instanceof Error ? e.message : "Unable to load data.",
          });
      } finally {
        running = false;
      }
    }
    void load();
    const timer = interval
      ? window.setInterval(() => {
          if (!document.hidden) void load();
        }, interval)
      : undefined;
    return () => {
      abort.abort();
      window.clearInterval(timer);
    };
  }, [path, version, interval]);
  const current = state?.path === path ? state : undefined;
  return {
    loading: !current,
    error: current?.error,
    data: current?.data,
    refresh,
  };
}
export function useList<T, R extends Page<T> = Page<T>>(
  path: string,
  cursor = "before",
  interval = 0,
) {
  const [history, set] = useState<string[]>([]);
  const last = history.at(-1);
  const result = useData<R>(
    path +
      (path.includes("?") ? "&" : "?") +
      "limit=8" +
      (last ? "&" + cursor + "=" + encodeURIComponent(last) : ""),
    last ? 0 : interval,
  );
  const next = result.data?.nextCursor;
  return {
    ...result,
    first: () => {
      set([]);
      result.refresh();
    },
    pager:
      history.length || next ? (
        <div className="flex items-center justify-between gap-2 py-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!last}
            onClick={() => set((s) => s.slice(0, -1))}
          >
            <ArrowLeft data-icon="inline-start" />
            Previous
          </Button>
          <span className="text-sm">{history.length + 1}</span>
          <Button
            variant="outline"
            size="sm"
            disabled={!next}
            onClick={() => next && set((s) => [...s, next])}
          >
            Next
            <ArrowRight data-icon="inline-end" />
          </Button>
        </div>
      ) : null,
  };
}
export function State({
  loading,
  error,
  refresh,
  empty,
  children,
}: {
  loading: boolean;
  error?: string;
  refresh: () => void;
  empty?: string;
  children: ReactNode;
}) {
  if (loading)
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 p-6 text-sm text-muted-foreground"
      >
        <LoaderCircle className="size-5 motion-safe:animate-spin" />
        Loading...
      </div>
    );
  if (error)
    return (
      <Alert variant="destructive">
        <AlertTitle>Unable to load this page</AlertTitle>
        <AlertDescription>
          {error}
          <Button variant="outline" size="sm" onClick={refresh}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    );
  if (empty)
    return (
      <Card>
        <CardContent
          role="status"
          className="grid min-h-36 place-content-center justify-items-center gap-3 text-center text-sm text-muted-foreground"
        >
          <Inbox className="size-6 text-primary" />
          {empty}
        </CardContent>
      </Card>
    );
  return children;
}
export function Title({
  title,
  description,
  refresh,
}: {
  title: string;
  description?: string;
  refresh?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {refresh && (
        <Button
          variant="outline"
          size="icon"
          aria-label="Refresh"
          onClick={refresh}
        >
          <RefreshCw />
        </Button>
      )}
    </div>
  );
}
export function Person({ name, info }: { name: string; info?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar size="lg">
        <AvatarFallback>
          {name
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0])
            .join("")
            .toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate font-semibold">{name}</p>
        {info && (
          <p className="truncate text-xs text-muted-foreground">{info}</p>
        )}
      </div>
    </div>
  );
}
export function Jump({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Button
      nativeButton={false}
      render={<Link href={href} />}
      size="sm"
      variant="outline"
    >
      {children}
    </Button>
  );
}
export function useAction() {
  const [busy, set] = useState(false);
  const { toast } = useToast();
  async function run(action: () => Promise<unknown>, message?: string) {
    if (busy) return;
    set(true);
    try {
      await action();
      if (message) toast({ title: message, variant: "success" });
    } catch (e) {
      toast({
        title: "Could not complete the action",
        description: e instanceof Error ? e.message : "Try again.",
        variant: "error",
      });
    } finally {
      set(false);
    }
  }
  return { run, busy };
}
export function Action({
  path,
  method = "DELETE",
  body,
  after,
  children,
  confirm,
  success,
  destructive = false,
}: {
  path: string;
  method?: string;
  body?: unknown;
  after?: () => void;
  children: ReactNode;
  confirm?: string;
  success?: string;
  destructive?: boolean;
}) {
  const { busy, run } = useAction();
  return (
    <Button
      size="sm"
      variant={destructive ? "destructive" : "outline"}
      disabled={busy}
      onClick={() => {
        if (!confirm || window.confirm(confirm))
          void run(async () => {
            await api(path, method, body);
            after?.();
          }, success);
      }}
    >
      {children}
    </Button>
  );
}
export type Spec = [
  name: string,
  label: string,
  max: number,
  type?:
    | "textarea"
    | "number"
    | "url"
    | "email"
    | "tel"
    | "visibility"
    | "businessVisibility"
    | "contactVisibility"
    | "password",
  optional?: boolean,
];
export function Editor({
  fields,
  values,
  submit,
  save,
  onFieldChange,
}: {
  fields: Spec[];
  values?: object;
  submit: string;
  save: (data: Record<string, string>) => Promise<unknown>;
  onFieldChange?: (name: string, value: string) => void;
}) {
  const { run, busy } = useAction();
  const prefix = useId();
  function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(
      Array.from(formData(e.currentTarget), ([k, v]) => [k, String(v)]),
    );
    void run(async () => {
      await save(data);
    });
  }
  return (
    <CheckedForm onSubmit={send} className="grid grid-cols-1 gap-4">
      <FieldGroup className="gap-4">
        {fields.map(([name, label, max, type, optional]) => {
          const id = prefix + name;
          const props = {
            id,
            name,
            required: !optional,
            defaultValue: (values as Record<string, string>)?.[name] ?? "",
            disabled: busy,
          };
          const styles =
            "w-full rounded-xl border border-input bg-background p-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm";
          return (
            <CheckedField key={name} name={name}>
              <FieldLabel htmlFor={id}>
                {label}
                {optional ? " (optional)" : ""}
              </FieldLabel>
              {type === "textarea" ? (
                <CheckedTextarea
                  placeholder={example(name, label)}
                  {...props}
                  maxLength={max}
                  rows={3}
                  className={styles}
                  onChange={(event) =>
                    onFieldChange?.(name, event.target.value)
                  }
                />
              ) : type === "visibility" ||
                type === "businessVisibility" ||
                type === "contactVisibility" ? (
                <CheckedSelect
                  {...props}
                  defaultValue={props.defaultValue || "private"}
                  className={styles}
                >
                  <option value="private">Private</option>
                  <option value="members">HBN members</option>
                  {type === "businessVisibility" && (
                    <option value="public">Public business directory</option>
                  )}
                  {type === "contactVisibility" && (
                    <option value="public">Public visitors</option>
                  )}
                </CheckedSelect>
              ) : (
                <Input
                  placeholder={example(name, label)}
                  minLength={
                    name === "newPassword" || name === "confirm"
                      ? 12
                      : undefined
                  }
                  autoComplete={
                    type === "password"
                      ? name === "currentPassword"
                        ? "current-password"
                        : "new-password"
                      : undefined
                  }
                  {...props}
                  type={type ?? "text"}
                  maxLength={
                    type === "number" ? undefined : type === "tel" ? 24 : max
                  }
                  min={type === "number" ? 1 : undefined}
                  max={type === "number" ? max : undefined}
                  onChange={(event) =>
                    onFieldChange?.(name, event.target.value)
                  }
                />
              )}
            </CheckedField>
          );
        })}
      </FieldGroup>
      <Button className="justify-self-start" type="submit" disabled={busy}>
        {busy ? "Saving..." : submit}
      </Button>
    </CheckedForm>
  );
}
export function Report({ kind, id }: { kind: string; id: string }) {
  const [open, toggle] = useState(false);
  const { toast } = useToast();
  return (
    <div className="grid min-w-0 gap-2">
      <Button
        variant="ghost"
        className="justify-self-start"
        size="sm"
        onClick={() => toggle(!open)}
      >
        <Flag data-icon="inline-start" />
        {open ? "Cancel" : "Report"}
      </Button>
      {open && (
        <Editor
          fields={[["reason", "Reason for reporting", 500, "textarea"]]}
          submit="Submit report"
          save={async (data) => {
            await api("/reports", "POST", {
              kind,
              targetId: id,
              reason: data.reason,
            });
            toggle(false);
            toast({ title: "Report submitted", variant: "success" });
          }}
        />
      )}
    </div>
  );
}
export function date(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
