"use client";
import { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "./shared";

type Placement = {
  label: string;
  deliveryId: string;
  title: string;
  copy: string;
  url: string;
  expiresAt: string;
};
export function SponsoredPlacement() {
  const ref = useRef<HTMLElement>(null);
  const [ad, setAd] = useState<Placement>();
  const [empty, setEmpty] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const target = ref.current;
    const request = () => api<{ ad: Placement | null }>("/ads/serve", "POST", undefined, controller.signal)
      .then(({ ad }) => {
        if (controller.signal.aborted) return;
        if (ad && Date.parse(ad.expiresAt) > Date.now()) setAd(ad);
        else setEmpty(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    if (!target || !("IntersectionObserver" in window)) {
      request();
      return () => controller.abort();
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        request();
      }
    }, { rootMargin: "220px 0px" });
    observer.observe(target);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, []);
  useEffect(() => {
    const target = ref.current;
    if (!target || !ad || ready) return;
    const impression = () => {
      void api("/ads/deliveries/" + ad.deliveryId + "/events", "POST", {
        event: "impression",
      })
        .then(() => setReady(true))
        .catch(() => setError(true));
    };
    if (!("IntersectionObserver" in window)) {
      impression();
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          impression();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [ad, ready]);
  if (error || empty) return null;
  if (!ad) return <article ref={ref} aria-hidden className="h-1" />;
  return (
    <article ref={ref} aria-label="Sponsored placement">
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="grid gap-3">
          <div className="flex items-center justify-between gap-3">
            <Badge variant="secondary">{ad.label}</Badge>
            <span className="text-xs text-muted-foreground">
              HBN free pilot
            </span>
          </div>
          <h2 className="text-lg font-semibold">{ad.title}</h2>
          <p className="text-sm leading-6 text-muted-foreground">{ad.copy}</p>
          <Button
            disabled={!ready}
            onClick={() => {
              if (!ready) return;
              window.open(ad.url, "_blank", "noopener,noreferrer");
              void api("/ads/deliveries/" + ad.deliveryId + "/events", "POST", {
                event: "click",
              }).catch(() => undefined);
            }}
          >
            Visit advertiser <ExternalLink data-icon="inline-end" />
          </Button>
        </CardContent>
      </Card>
    </article>
  );
}
