// Meta Ads figures for the back office's Sales page, read live from the
// Marketing API (Insights). Nothing is stored.
//
// Needs two Vercel variables:
//   META_ADS_TOKEN      a token with ads_read on the Quint Home ad account,
//                       ideally a system user's from the client's own Business
//                       Manager, so it can read this one account and nothing
//                       else
//   META_AD_ACCOUNT_ID  the ad account id, with or without "act_"
// META_GRAPH_VERSION optionally pins the API version.
//
// The purchase maths follows the agency CRM's Sales tab: Meta reports one
// conversion under several action types (omni_purchase is the roll-up), so one
// is taken by precedence and never summed, or every figure doubles.

import { shiftDay } from "./range";

// Trimmed, and any wrapping quotes dropped: a pasted token often ends in a
// space or line break, and Meta answers that with "Malformed access token"
// as if the token were dead (tested 14 Dec 2026: any trailing space, tab or
// newline gives exactly that message; a wrong token says "Cannot parse").
const TOKEN = (process.env.META_ADS_TOKEN ?? "").trim().replace(/^(["'])(.*)\1$/, "$2").trim();
const ACCOUNT = (process.env.META_AD_ACCOUNT_ID ?? "").trim();
const VERSION = process.env.META_GRAPH_VERSION || "v23.0";

export const metaAdsConfigured = Boolean(TOKEN && ACCOUNT);
const accountId = () => (ACCOUNT.startsWith("act_") ? ACCOUNT : `act_${ACCOUNT}`);

async function graph<T>(path: string, params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams({ ...params, access_token: TOKEN as string });
  const res = await fetch(`https://graph.facebook.com/${VERSION}/${path}?${qs}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
  });
  const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  if (!res.ok || json.error) throw new Error(json.error?.message ?? `Meta HTTP ${res.status}`);
  return json as T;
}

/* -------------------------------------------------------------------------- */
/* Token health                                                               */
/* -------------------------------------------------------------------------- */

export interface TokenStatus {
  /** Meta answered and said the token is good. */
  valid: boolean;
  /** Set when Meta refused the token itself (revoked, expired, app blocked). */
  refused: boolean;
  /** ISO time the token stops working; null when it never expires. */
  expiresAt: string | null;
  /** Whole days until expiresAt; null when it never expires. */
  daysLeft: number | null;
  /** ISO time Meta stops returning data for it (user tokens only); null if none. */
  dataAccessExpiresAt: string | null;
  scopes: string[];
  /** Meta's words when it is not valid. */
  error: string | null;
}

const isoOrNull = (unix?: number) => (unix && unix > 0 ? new Date(unix * 1000).toISOString() : null);

/**
 * Asks Meta about the token itself (debug_token), so the Sales page and the
 * daily check can say "working, never expires" or "Meta refuses it" before a
 * view fails for no visible reason. On 7 Dec 2026 a never-expiring system-user
 * token went from working to "Malformed access token" overnight, so expiry
 * alone is not enough to watch.
 */
export async function tokenStatus(): Promise<Result<TokenStatus>> {
  if (!metaAdsConfigured) return { ok: false, error: "Meta Ads is not connected" };
  try {
    const qs = new URLSearchParams({ input_token: TOKEN as string, access_token: TOKEN as string });
    const res = await fetch(`https://graph.facebook.com/${VERSION}/debug_token?${qs}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const json = (await res.json().catch(() => ({}))) as {
      data?: {
        is_valid?: boolean;
        expires_at?: number;
        data_access_expires_at?: number;
        scopes?: string[];
        error?: { message?: string };
      };
      error?: { message?: string; code?: number };
    };
    // Meta answers a dead token with an OAuth error (190 "Malformed access
    // token" / "Error validating access token", 200 "API access blocked")
    // instead of { is_valid: false }.
    if (json.error) {
      const refused = json.error.code === 190 || json.error.code === 200 || json.error.code === 102;
      if (!refused) return { ok: false, error: json.error.message ?? `Meta HTTP ${res.status}` };
      return {
        ok: true,
        data: { valid: false, refused: true, expiresAt: null, daysLeft: null, dataAccessExpiresAt: null, scopes: [], error: json.error.message ?? "Refused" },
      };
    }
    const d = json.data ?? {};
    return {
      ok: true,
      data: {
        valid: d.is_valid === true,
        refused: d.is_valid !== true,
        expiresAt: isoOrNull(d.expires_at),
        daysLeft: d.expires_at && d.expires_at > 0 ? Math.floor((d.expires_at * 1000 - Date.now()) / 86400000) : null,
        dataAccessExpiresAt: isoOrNull(d.data_access_expires_at),
        scopes: d.scopes ?? [],
        error: d.is_valid === true ? null : (d.error?.message ?? "Meta says the token is not valid"),
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

type Action = { action_type: string; value: string };
interface InsightRow {
  campaign_id?: string;
  campaign_name?: string;
  adset_name?: string;
  ad_id?: string;
  ad_name?: string;
  spend?: string;
  impressions?: string;
  clicks?: string;
  inline_link_clicks?: string;
  ctr?: string;
  cpm?: string;
  actions?: Action[];
  action_values?: Action[];
  video_thruplay_watched_actions?: Action[];
  date_start?: string;
}

const PURCHASE = ["omni_purchase", "purchase", "offsite_conversion.fb_pixel_purchase"];
const ADD_TO_CART = ["omni_add_to_cart", "add_to_cart", "offsite_conversion.fb_pixel_add_to_cart"];
const CHECKOUT = ["omni_initiated_checkout", "initiate_checkout", "offsite_conversion.fb_pixel_initiate_checkout"];
const LANDING_VIEW = ["landing_page_view", "omni_landing_page_view"];
const AD_STATUSES = [
  "ACTIVE", "PAUSED", "CAMPAIGN_PAUSED", "ADSET_PAUSED", "ARCHIVED", "DELETED",
  "WITH_ISSUES", "DISAPPROVED", "PENDING_REVIEW", "IN_PROCESS", "PREAPPROVED", "PENDING_BILLING_INFO",
];

function pick(list: Action[] | undefined, precedence: string[]): number {
  for (const t of precedence) {
    const hit = list?.find((a) => a.action_type === t);
    if (hit) return Number(hit.value) || 0;
  }
  return 0;
}
const rate = (a: number, b: number) => (b > 0 ? (a / b) * 100 : null);
const per = (spend: number, k: number) => (k > 0 ? spend / k : null);

export interface AdStats {
  spend: number;
  impressions: number;
  linkClicks: number;
  landingViews: number;
  addToCart: number;
  checkout: number;
  purchases: number;
  /** Purchase value Meta attributes to its ads (its own claim). */
  revenue: number;
  roas: number | null;
  /** Meta's purchase value ÷ its purchases. */
  aov: number | null;
  ctr: number;
  cpm: number;
  /** Impression → link click. */
  linkCtr: number | null;
  /** Visit → add to cart (visits = landing page views, else link clicks). */
  atcRate: number | null;
  /** Add to cart → checkout. */
  checkoutRate: number | null;
  /** Checkout → purchase. */
  payRate: number | null;
  /** Add to cart → purchase (the CRM's "Cart → buy"). */
  cartConvRate: number | null;
  /** Visit → purchase. */
  purchaseRate: number | null;
  cpc: number | null;
  costPerAtc: number | null;
  costPerCheckout: number | null;
  costPerPurchase: number | null;
}

function stats(r: InsightRow): AdStats {
  const spend = Number(r.spend) || 0;
  const impressions = Number(r.impressions) || 0;
  const linkClicks = Number(r.inline_link_clicks) || 0;
  const landingViews = pick(r.actions, LANDING_VIEW);
  const addToCart = pick(r.actions, ADD_TO_CART);
  const checkout = pick(r.actions, CHECKOUT);
  const purchases = pick(r.actions, PURCHASE);
  const revenue = pick(r.action_values, PURCHASE);
  // Landing page views are the truest "reached the site", but only when the
  // pixel fires them; otherwise link clicks stand in.
  const visits = landingViews > 0 ? landingViews : linkClicks;
  return {
    spend,
    impressions,
    linkClicks,
    landingViews,
    addToCart,
    checkout,
    purchases,
    revenue,
    roas: spend > 0 ? revenue / spend : null,
    aov: purchases > 0 ? revenue / purchases : null,
    ctr: Number(r.ctr) || 0,
    cpm: Number(r.cpm) || 0,
    linkCtr: rate(linkClicks, impressions),
    atcRate: rate(addToCart, visits),
    checkoutRate: rate(checkout, addToCart),
    payRate: rate(purchases, checkout),
    cartConvRate: rate(purchases, addToCart),
    purchaseRate: rate(purchases, visits),
    cpc: per(spend, linkClicks),
    costPerAtc: per(spend, addToCart),
    costPerCheckout: per(spend, checkout),
    costPerPurchase: per(spend, purchases),
  };
}

const FIELDS = "campaign_id,campaign_name,spend,impressions,clicks,inline_link_clicks,ctr,cpm,actions,action_values,date_start";

export interface AdsOverview {
  account: { name: string; currency: string };
  current: AdStats;
  previous: AdStats;
  prev: { since: string; until: string };
  daily: { date: string; spend: number; revenue: number; purchases: number }[];
  campaigns: (AdStats & { id: string; name: string })[];
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) });

export async function adsOverview(since: string, until: string): Promise<Result<AdsOverview>> {
  if (!metaAdsConfigured) return { ok: false, error: "Meta Ads is not connected" };
  const days = Math.round((Date.parse(until) - Date.parse(since)) / 86400000) + 1;
  const prev = { until: shiftDay(since, -1), since: shiftDay(since, -days) };
  const range = (s: string, u: string) => JSON.stringify({ since: s, until: u });
  try {
    type Rows = { data: InsightRow[] };
    const acc = accountId();
    const [info, cur, before, daily, camps] = await Promise.all([
      graph<{ name?: string; currency?: string }>(acc, { fields: "name,currency" }),
      graph<Rows>(`${acc}/insights`, { level: "account", fields: FIELDS, time_range: range(since, until) }),
      graph<Rows>(`${acc}/insights`, { level: "account", fields: FIELDS, time_range: range(prev.since, prev.until) }),
      graph<Rows>(`${acc}/insights`, { level: "account", fields: FIELDS, time_range: range(since, until), time_increment: "1", limit: "100" }),
      graph<Rows>(`${acc}/insights`, { level: "campaign", fields: FIELDS, time_range: range(since, until), limit: "200" }),
    ]);
    return {
      ok: true,
      data: {
        account: { name: info.name ?? "Ad account", currency: info.currency ?? "INR" },
        current: stats(cur.data[0] ?? {}),
        previous: stats(before.data[0] ?? {}),
        prev,
        daily: daily.data.map((r) => {
          const s = stats(r);
          return { date: r.date_start ?? "", spend: s.spend, revenue: s.revenue, purchases: s.purchases };
        }),
        campaigns: camps.data
          .map((r) => ({ id: r.campaign_id ?? "", name: r.campaign_name ?? "Campaign", ...stats(r) }))
          .filter((c) => c.spend > 0 || c.revenue > 0)
          .sort((a, b) => b.spend - a.spend),
      },
    };
  } catch (e) {
    return fail(e);
  }
}

export interface Creative extends AdStats {
  adId: string;
  adName: string;
  campaign: string;
  adset: string;
  status: string | null;
  image: string | null;
  isVideo: boolean;
  /** 3-second video views ÷ impressions. */
  hookRate: number | null;
  /** ThruPlays ÷ impressions. */
  holdRate: number | null;
}

/** Every ad that spent in the window, with its art and how it sold. */
export async function creatives(since: string, until: string): Promise<Result<Creative[]>> {
  if (!metaAdsConfigured) return { ok: false, error: "Meta Ads is not connected" };
  try {
    const rows = (
      await graph<{ data: InsightRow[] }>(`${accountId()}/insights`, {
        level: "ad",
        fields: "ad_id,ad_name,campaign_name,adset_name,spend,impressions,clicks,inline_link_clicks,ctr,cpm,actions,action_values,video_thruplay_watched_actions",
        time_range: JSON.stringify({ since, until }),
        limit: "400",
      })
    ).data.filter((r) => (Number(r.spend) || 0) > 0);

    // The art, only for ads that spent, 50 ids a call. Read from the account's
    // ads list filtered to those ids: the ?ids= batch lookup is refused from
    // Graph v26 on, and a new app is always served the newest version (v27
    // in Dec 2026) whatever version the URL asks for. The thumbnail is asked
    // for at 600 px; Meta's default is 64 px, too blurry for a card.
    type Art = {
      id: string;
      effective_status?: string;
      creative?: {
        thumbnail_url?: string;
        image_url?: string;
        object_story_spec?: { link_data?: { picture?: string }; video_data?: { image_url?: string } };
        asset_feed_spec?: { images?: { url?: string }[]; videos?: { thumbnail_url?: string }[] };
      };
    };
    const art: Record<string, Art> = {};
    const ids = rows.map((r) => r.ad_id).filter((x): x is string => Boolean(x));
    for (let i = 0; i < ids.length; i += 50) {
      try {
        const batch = ids.slice(i, i + 50);
        const res = await graph<{ data: Art[] }>(`${accountId()}/ads`, {
          // The ads list leaves out archived and deleted ads unless asked,
          // and an ad that spent this month may be archived by now.
          filtering: JSON.stringify([
            { field: "id", operator: "IN", value: batch },
            { field: "effective_status", operator: "IN", value: AD_STATUSES },
          ]),
          fields:
            "id,effective_status,creative.thumbnail_width(600).thumbnail_height(600){thumbnail_url,image_url,object_story_spec{link_data{picture},video_data{image_url}},asset_feed_spec{images{url},videos{thumbnail_url}}}",
          limit: String(batch.length),
        });
        for (const a of res.data) art[a.id] = a;
      } catch (e) {
        // Pictures are a nice-to-have; the numbers stand without them.
        console.error("[sales] creative art lookup failed", e);
      }
    }

    return {
      ok: true,
      data: rows
        .map((r) => {
          const s = stats(r);
          const a = art[r.ad_id ?? ""] ?? {};
          const c = a.creative ?? {};
          const views3s = pick(r.actions, ["video_view"]);
          const thruplay = pick(r.video_thruplay_watched_actions, ["video_view"]);
          return {
            ...s,
            adId: r.ad_id ?? "",
            adName: r.ad_name ?? "Ad",
            campaign: r.campaign_name ?? "",
            adset: r.adset_name ?? "",
            status: a.effective_status ?? null,
            image:
              c.image_url ??
              c.object_story_spec?.video_data?.image_url ??
              c.object_story_spec?.link_data?.picture ??
              c.asset_feed_spec?.images?.[0]?.url ??
              c.asset_feed_spec?.videos?.[0]?.thumbnail_url ??
              c.thumbnail_url ??
              null,
            isVideo: views3s > 0 || thruplay > 0,
            hookRate: views3s > 0 ? rate(views3s, s.impressions) : null,
            holdRate: thruplay > 0 ? rate(thruplay, s.impressions) : null,
          };
        })
        .sort((a, b) => b.spend - a.spend),
    };
  } catch (e) {
    return fail(e);
  }
}

export interface SpendByDay {
  spend: number;
  /** Purchase value Meta claims for its ads. */
  revenue: number;
  purchases: number;
  daily: Map<string, number>;
}

/** Spend (total and per day) and Meta's claimed sales, for the blended view. */
export async function adSpend(since: string, until: string): Promise<Result<SpendByDay>> {
  if (!metaAdsConfigured) return { ok: false, error: "Meta Ads is not connected" };
  try {
    const r = await graph<{ data: InsightRow[] }>(`${accountId()}/insights`, {
      level: "account",
      fields: "spend,actions,action_values,date_start",
      time_range: JSON.stringify({ since, until }),
      time_increment: "1",
      limit: "100",
    });
    const out: SpendByDay = { spend: 0, revenue: 0, purchases: 0, daily: new Map() };
    for (const row of r.data) {
      const s = stats(row);
      out.spend += s.spend;
      out.revenue += s.revenue;
      out.purchases += s.purchases;
      if (row.date_start) out.daily.set(row.date_start, s.spend);
    }
    return { ok: true, data: out };
  } catch (e) {
    return fail(e);
  }
}

/** The placements the ad preview offers, as Meta names them. */
export const PREVIEW_FORMATS = [
  ["MOBILE_FEED_STANDARD", "Feed"],
  ["INSTAGRAM_STANDARD", "Instagram"],
  ["INSTAGRAM_STORY", "Story"],
  ["INSTAGRAM_REELS", "Reels"],
  ["DESKTOP_FEED_STANDARD", "Desktop"],
] as const;

/**
 * The ad as people see it in one placement. Meta answers with an <iframe>
 * pointing at facebook.com; only that address is passed on, never Meta's
 * markup, and only when it is a facebook.com address.
 */
export async function adPreview(adId: string, format: string): Promise<Result<{ src: string }>> {
  if (!metaAdsConfigured) return { ok: false, error: "Meta Ads is not connected" };
  if (!/^\d+$/.test(adId)) return { ok: false, error: "Not an ad id" };
  const fmt = PREVIEW_FORMATS.some(([f]) => f === format) ? format : PREVIEW_FORMATS[0][0];
  try {
    const d = await graph<{ data?: { body?: string }[] }>(`${adId}/previews`, { ad_format: fmt });
    const html = d.data?.[0]?.body ?? "";
    const src = /src="([^"]+)"/.exec(html)?.[1]?.replace(/&amp;/g, "&");
    if (!src) return { ok: false, error: "Meta has no preview of this ad for that placement" };
    const host = new URL(src).hostname;
    if (!/(^|\.)facebook\.com$/.test(host)) return { ok: false, error: "Unexpected preview address" };
    return { ok: true, data: { src } };
  } catch (e) {
    return fail(e);
  }
}
