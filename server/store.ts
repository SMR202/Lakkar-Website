import { createHash } from "node:crypto";

import { z } from "zod";

import { sample } from "./sample";

import type { Catalog } from "../src/shared";

const catalogSchema = z.object({
  ordersOpen: z.boolean(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .refine((c) => {
      try {
        new Intl.NumberFormat("en", { style: "currency", currency: c });
        return true;
      } catch {
        return false;
      }
    }),
  site: z.record(z.string(), z.string()),
  products: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      category: z.string(),
      price: z.number().int().nonnegative().max(10000000),
      stock: z.number().int().nonnegative(),
      image: z.string().url(),
      images: z.string().optional(),
      description: z.string(),
      dimensions: z.string(),
      material: z.string().optional(),
      care: z.string(),
    }),
  ),
  zones: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      city: z.string().min(2),
      fee: z.number().int().nonnegative(),
    }),
  ),
  whatsapp: z.union([z.string().regex(/^\d{10,15}$/), z.literal("")]),
  policies: z.object({
    delivery: z.string().min(10),
    returns: z.string().min(10),
    privacy: z.string().min(10),
  }),
});

export async function gateway(action: string, payload: unknown = {}) {
  const url = process.env.SHEETS_GATEWAY_URL,
    secret = process.env.SHEETS_GATEWAY_SECRET;

  if (!url || !secret) throw new Error("Store connection unavailable");

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret, action, payload }),
    signal: AbortSignal.timeout(25000),
  });

  if (!response.ok) throw new Error("Store connection unavailable");

  const result = await response.json();
  if (!result.ok)
    throw new Error(result.error || "Store connection unavailable");
  return result.data;
}

// The optional Sheet column `images` holds extra photo URLs, separated by
// commas, spaces or new lines. Only HTTPS links are used.
export function gallery(image: string, extra = "") {
  const links = extra.split(/[\s,]+/).filter((u) => {
    try {
      return new URL(u).protocol === "https:";
    } catch {
      return false;
    }
  });
  return [...new Set([image, ...links])].slice(0, 8);
}

export async function catalog(): Promise<Catalog> {
  if (!process.env.SHEETS_GATEWAY_URL) return sample;
  const data = catalogSchema.parse(await gateway("catalog"));
  return {
    ...data,
    products: data.products.map(({ images, material, ...p }) => ({
      ...p,
      images: gallery(p.image, images),
      material: material?.trim() || undefined,
    })),
    demo: false,
    ordersOpen: data.ordersOpen && process.env.ORDERS_ENABLED === "true",
  };
}

/** A short fingerprint of the catalog, used to spot sheet changes. */
export function catalogVersion(data: Catalog) {
  return createHash("sha256")
    .update(JSON.stringify(data))
    .digest("hex")
    .slice(0, 16);
}
