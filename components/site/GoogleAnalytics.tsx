"use client";

import { useEffect } from "react";
import { onConsentChange } from "@/lib/consent";

/*
 * Google Analytics 4 (gtag.js), on every page via app/layout.tsx.
 *
 * Loads ONLY after the visitor clicks "Accept" on the cookie banner, as the
 * banner and the Privacy Policy promise. If they later choose "Reject" (footer
 * "Cookie settings"), tracking stops and the _ga cookies are removed.
 *
 * The measurement ID comes from NEXT_PUBLIC_GA_ID at build time
 * (.env.production). If it's empty, nothing is loaded - so UAT and local
 * builds don't send test visits into the real report.
 *
 * Page changes inside the site (client-side navigation) are counted by GA4's
 * "Enhanced measurement > Page changes based on browser history events",
 * which is on by default in the GA4 data stream settings.
 */

const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";

type Gtag = (...args: unknown[]) => void;

function win(): Window & { dataLayer?: unknown[]; gtag?: Gtag } & Record<string, unknown> {
  return window as unknown as Window & { dataLayer?: unknown[]; gtag?: Gtag } & Record<string, unknown>;
}

function startAnalytics(id: string) {
  const w = win();
  w[`ga-disable-${id}`] = false;
  if (w.gtag) return; // already loaded in this page visit

  w.dataLayer = w.dataLayer || [];
  // gtag.js needs the real `arguments` object, not an array - keep this as a plain function.
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  w.gtag("js", new Date());
  w.gtag("config", id);

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);
}

function stopAnalytics(id: string) {
  win()[`ga-disable-${id}`] = true;

  // Remove Google Analytics cookies (_ga, _ga_XXXX) on this host and its parent domains.
  const names = document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter((n) => n === "_ga" || n.startsWith("_ga_"));
  const parts = window.location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < parts.length - 1; i++) domains.push(`; Domain=.${parts.slice(i).join(".")}`);
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; Path=/${domain}`;
    }
  }
}

export default function GoogleAnalytics() {
  useEffect(() => {
    if (!GA_ID) return;
    return onConsentChange((status) => {
      if (status === "accepted") startAnalytics(GA_ID);
      else stopAnalytics(GA_ID);
    });
  }, []);

  return null;
}
