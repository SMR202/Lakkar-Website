"use client";

import React, { useEffect, useRef, useState } from "react";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Minus,
  MessageCircle,
  Plus,
  X,
} from "lucide-react";

import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";

import { money as formatMoney, type Catalog, type Product } from "./shared";

const FALLBACK_PHOTO = "/furniture-hero-v2.webp";
const INSTAGRAM = "https://www.instagram.com/lakkar.home/";
// Shown when the sheet's Settings tab has no instagramPosts row.
const INSTAGRAM_POSTS =
  "https://www.instagram.com/p/DbDEsS4NuQB/ https://www.instagram.com/p/DcsgD7VxL2U/";

declare global {
  interface Window {
    instgrm?: { Embeds: { process: () => void } };
  }
}

/** Post codes from Instagram post or reel links, at most four. */
function postCodes(links: string) {
  const codes = [
    ...links.matchAll(
      /https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(?:p|reel)\/([\w-]{5,40})/g,
    ),
  ].map((m) => m[1]);
  return [...new Set(codes)].slice(0, 4);
}

let embedScript: Promise<void> | null = null;
function loadEmbeds() {
  embedScript ??= new Promise<void>((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = "https://www.instagram.com/embed.js";
    tag.async = true;
    tag.onload = () => resolve();
    tag.onerror = () => {
      embedScript = null;
      reject();
    };
    document.body.appendChild(tag);
  });
  return embedScript.then(() => window.instgrm?.Embeds.process());
}

// The client's own Instagram posts, shown as Instagram draws them. They load
// only when the visitor scrolls near them, so the pieces stay fast.
function InstagramPosts({ links, profile }: { links: string; profile: string }) {
  const codes = postCodes(links);
  const section = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = section.current;
    if (!el || near) return;
    if (!("IntersectionObserver" in window)) return setNear(true);
    const watch = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setNear(true),
      { rootMargin: "700px 0px" },
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, [near]);

  useEffect(() => {
    if (near) loadEmbeds().catch(() => {});
  }, [near]);

  if (!codes.length) return null;
  const handle = profile.replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/.*$/, "");

  return (
    <section ref={section} className="insta" aria-labelledby="insta-title">
      <div className="insta-head">
        <div>
          <p className="eyebrow">On Instagram</p>
          <h2 id="insta-title">See the pieces at home.</h2>
          <p>Fresh photos, new arrivals and the stories behind each piece.</p>
        </div>
        <a className="button" href={profile} target="_blank" rel="noreferrer">
          Follow {handle ? "@" + handle : "us"} <ArrowUpRight size={17} />
        </a>
      </div>
      <div className="insta-grid">
        {codes.map((code) => {
          const url = `https://www.instagram.com/p/${code}/`;
          return (
            <figure key={code} className="insta-card">
              {near ? (
                <div
                  className="insta-embed"
                  dangerouslySetInnerHTML={{
                    __html: `<blockquote class="instagram-media" data-instgrm-captioned data-instgrm-permalink="${url}?utm_source=ig_embed" data-instgrm-version="14"><a href="${url}" target="_blank" rel="noreferrer">View this post on Instagram</a></blockquote>`,
                  }}
                />
              ) : (
                <a className="insta-wait" href={url} target="_blank" rel="noreferrer">
                  View this post on Instagram
                </a>
              )}
            </figure>
          );
        })}
      </div>
    </section>
  );
}

function Photo({
  src,
  alt,
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement>) {
  return (
    <img
      src={src}
      alt={alt}
      {...props}
      onError={(e) => {
        if (!e.currentTarget.src.endsWith(FALLBACK_PHOTO))
          e.currentTarget.src = FALLBACK_PHOTO;
      }}
    />
  );
}

const photosOf = (p: Product) =>
  p.images && p.images.length ? p.images : [p.image];

function ProductCard({
  product,
  index,
  money,
  onOrder,
}: {
  product: Product;
  index: number;
  money: (n: number) => string;
  onOrder: (p: Product) => void;
}) {
  const photos = photosOf(product);
  const [shown, setShown] = useState(0);
  const current = photos[Math.min(shown, photos.length - 1)];
  const lowStock = product.stock > 0 && product.stock <= 3;

  return (
    <article className="piece" aria-labelledby={`piece-${product.id}`}>
      <div className="piece-photo">
        <Photo
          src={current}
          alt={`${product.name}, photo ${shown + 1} of ${photos.length}`}
          fetchPriority={index === 0 ? "high" : undefined}
          loading={index < 3 ? undefined : "lazy"}
        />
        {lowStock && (
          <span className="piece-badge">Only {product.stock} left</span>
        )}
      </div>
      {photos.length > 1 && (
        <div
          className="piece-thumbs"
          role="group"
          aria-label={`${product.name} photos`}
        >
          {photos.map((src, i) => (
            <button
              key={src + i}
              type="button"
              aria-label={`Show photo ${i + 1} of ${product.name}`}
              aria-pressed={i === shown}
              onClick={() => setShown(i)}
            >
              <Photo src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      <div className="piece-info">
        {product.category && <p className="category">{product.category}</p>}
        <h3 id={`piece-${product.id}`}>{product.name}</h3>
        <p className="piece-price">{money(product.price)}</p>
        {product.description && (
          <p className="piece-description">{product.description}</p>
        )}
        {(product.dimensions || product.material) && (
          <dl className="piece-details">
            {product.dimensions && (
              <div>
                <dt>Size</dt>
                <dd>{product.dimensions}</dd>
              </div>
            )}
            {product.material && (
              <div>
                <dt>Material</dt>
                <dd>{product.material}</dd>
              </div>
            )}
          </dl>
        )}
      </div>
      <button
        className="button primary piece-order"
        disabled={!product.stock}
        onClick={() => onOrder(product)}
        aria-label={
          product.stock
            ? `Order now: ${product.name}`
            : `${product.name} is sold out`
        }
      >
        {product.stock ? "Order now" : "Sold out"}
      </button>
    </article>
  );
}

function TileMotif() {
  return (
    <svg role="img" aria-label="Lakkar tile motif" viewBox="0 0 112 112">
      <rect width="112" height="112" rx="12" fill="#1E3A5F" />
      <g fill="none" stroke="#F4F1EA" strokeWidth="2.5">
        <circle cx="56" cy="56" r="22" />
        <path d="M56 12 L68 44 L100 56 L68 68 L56 100 L44 68 L12 56 L44 44 Z" />
      </g>
      <circle cx="56" cy="56" r="7" fill="#C8742A" />
      <g fill="#C8742A">
        <circle cx="14" cy="14" r="5" />
        <circle cx="98" cy="14" r="5" />
        <circle cx="14" cy="98" r="5" />
        <circle cx="98" cy="98" r="5" />
      </g>
    </svg>
  );
}

type Panel = "order" | "delivery" | "returns" | "privacy";

const policyTitle = {
  delivery: "Delivery",
  returns: "Returns & exchanges",
  privacy: "Privacy",
} as const;

export default function App({
  initial = null,
  version = "",
}: {
  initial?: Catalog | null;
  version?: string;
}) {
  const [catalog, setCatalog] = useState<Catalog | null>(initial);
  const [loadError, setLoadError] = useState("");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [filter, setFilter] = useState("");
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [zone, setZone] = useState(
    initial?.zones.length === 1 ? initial.zones[0].id : "",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<{
    id: string;
    total: number;
    whatsapp: string | null;
  } | null>(null);

  const dialog = useRef<HTMLDialogElement>(null),
    form = useRef<HTMLFormElement>(null),
    key = useRef(""),
    fingerprint = useRef("");

  const shown = useRef(Boolean(initial));

  // The page arrives with the pieces already in it. This quietly checks the
  // sheet for anything newer, and only shows a message if nothing is on screen.
  const load = () => {
    setLoadError("");
    fetch("/api/catalog" + (version ? "?v=" + encodeURIComponent(version) : ""))
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((c: Catalog) => {
        shown.current = true;
        setCatalog(c);
        // Keep an open order in step with the latest price and stock.
        setProduct((p) => (p && c.products.find((x) => x.id === p.id)) || p);
        if (c.zones.length === 1) setZone((z) => z || c.zones[0].id);
      })
      .catch(() => {
        if (!shown.current)
          setLoadError("The pieces could not load. Please try again.");
      });
  };

  useEffect(load, []);

  useEffect(() => {
    if (panel) {
      if (!dialog.current?.open) dialog.current?.showModal();
      document.body.style.overflow = "hidden";
    } else {
      dialog.current?.close();
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [panel]);

  const money = (n: number) => formatMoney(n, catalog?.currency || "PKR");
  const fee = (n: number) => (n === 0 ? "Free" : money(n));
  const site = (k: string, fallback: string) => catalog?.site[k] || fallback;
  const safeLink = (url: string) => {
    try {
      return ["https:", "http:"].includes(new URL(url).protocol)
        ? url
        : INSTAGRAM;
    } catch {
      return INSTAGRAM;
    }
  };
  const instagram = safeLink(site("instagram", INSTAGRAM));
  const whatsapp = catalog?.whatsapp ? "https://wa.me/" + catalog.whatsapp : "";

  const close = () => {
    if (!busy) setPanel(null);
  };

  const maxQuantity = Math.max(0, Math.min(20, product?.stock || 0));
  const subtotal = (product?.price || 0) * quantity;
  const delivery = catalog?.zones.find((z) => z.id === zone)?.fee;
  const total = subtotal + (delivery || 0);

  function startOrder(p: Product) {
    setProduct(p);
    setQuantity(1);
    setSuccess(null);
    setError("");
    setErrors({});
    key.current = "";
    setPanel("order");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !product || !form.current) return;
    const data = new FormData(form.current);
    const text = (k: string) => String(data.get(k) || "").trim();
    const phone = text("phone").replace(/[\s-]/g, "");
    const err: Record<string, string> = {};
    if (text("name").length < 2) err.name = "Enter your full name.";
    if (!/^(?:\+92|0)3\d{9}$/.test(phone))
      err.phone = "Use a mobile number such as 03001234567.";
    if (!zone) err.zone = "Choose your city.";
    if (text("address").length < 12)
      err.address = "Add your house, street and area.";
    if (quantity < 1 || quantity > maxQuantity)
      err.quantity = "Choose an available quantity.";
    setErrors(err);
    if (Object.keys(err).length) {
      form.current
        .querySelector<HTMLElement>('[name="' + Object.keys(err)[0] + '"]')
        ?.focus();
      return;
    }

    const area = catalog?.zones.find((z) => z.id === zone);
    const customer = {
      name: text("name"),
      phone,
      address: text("address"),
      city: area?.city || "",
      zone,
      ...(text("notes") ? { notes: text("notes") } : {}),
    };
    const items = [{ id: product.id, quantity }];
    const signature = JSON.stringify({ customer, items, total });
    if (!key.current || fingerprint.current !== signature) {
      key.current = crypto.randomUUID();
      fingerprint.current = signature;
    }

    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: key.current,
          customer,
          items,
          expectedTotal: total,
        }),
      });
      const result = await r.json();
      if (!r.ok) {
        if (r.status === 409) load();
        throw Error(result.error);
      }
      setSuccess(result);
      key.current = "";
      load();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Connection interrupted. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }

  const field = (
    name: string,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        {...props}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? name + "-error" : undefined}
      />
      {errors[name] && (
        <span id={name + "-error"} className="field-error">
          {errors[name]}
        </span>
      )}
    </div>
  );

  const products = catalog?.products || [];
  const contactLink = whatsapp || instagram;
  const categories = [
    ...new Set(products.map((p) => p.category).filter(Boolean)),
  ];
  const shownProducts =
    filter && categories.includes(filter)
      ? products.filter((p) => p.category === filter)
      : products;
  const zones = catalog?.zones || [];

  return (
    <>
      <a className="skip" href="#pieces">
        Skip to the pieces
      </a>
      <div className="announcement">
        {site("announcement", "Furniture with character.")}
      </div>
      <header className="store-header">
        <a className="wordmark" href="/" aria-label="Lakkar Home, home">
          lakkar<span aria-hidden="true">.</span>
        </a>
        <nav aria-label="Main">
          <a href="#pieces">Pieces</a>
          <a href="#how">How ordering works</a>
          <a href="#help">Delivery</a>
        </nav>
        <a
          className="header-contact"
          href={contactLink}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle size={17} aria-hidden="true" />
          <span>{whatsapp ? "Ask on WhatsApp" : "Instagram"}</span>
        </a>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">Lakkar Home</p>
          <h1 id="hero-title">
            {site(
              "headline",
              site("tagline", "Furniture for a home that feels like you."),
            )}
          </h1>
          <p className="hero-text">
            {site(
              "heroText",
              "Order online in a minute and pay cash when your piece arrives.",
            )}
          </p>
          <p className="service-note">
            <span>
              <Check size={16} aria-hidden="true" /> Cash on delivery
            </span>
            <span>
              <Check size={16} aria-hidden="true" /> No advance payment
            </span>
            <span>
              <Check size={16} aria-hidden="true" /> Help on{" "}
              {whatsapp ? "WhatsApp" : "Instagram"}
            </span>
          </p>
        </div>
        <div className="hero-motif">
          <TileMotif />
        </div>
      </section>

      <main id="pieces" className="pieces">
        <div className="pieces-inner">
          <div className="section-head">
            <div>
              <p className="eyebrow">Order online · Pay on delivery</p>
              <h2>{site("collectionTitle", "Our pieces")}</h2>
            </div>
            {categories.length > 1 && (
              <div className="filters" role="group" aria-label="Filter pieces">
                <button
                  type="button"
                  aria-pressed={!filter}
                  onClick={() => setFilter("")}
                >
                  All
                </button>
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={filter === c}
                    onClick={() => setFilter(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          {catalog?.demo && (
            <p className="preview-note">
              Preview · These products, photos and prices are samples. Orders
              are not open yet.
            </p>
          )}

          {!catalog && !loadError && (
            <p role="status" className="load-state">
              Bringing out the pieces…
            </p>
          )}
          {loadError && (
            <div role="alert" className="load-state">
              <p>{loadError}</p>
              <button className="button" onClick={load}>
                Try again
              </button>
            </div>
          )}

          {shownProducts.length > 0 && (
            <div className="piece-list">
              {shownProducts.map((p, i) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  index={i}
                  money={money}
                  onOrder={startOrder}
                />
              ))}
            </div>
          )}

          {catalog && !products.length && (
            <div className="load-state">
              <h3>New pieces are on their way.</h3>
              <p>Message us and we will tell you what is available today.</p>
              <a
                className="button primary"
                href={contactLink}
                target="_blank"
                rel="noreferrer"
              >
                {whatsapp ? "Message us on WhatsApp" : "Find us on Instagram"}{" "}
                <ArrowUpRight size={17} />
              </a>
            </div>
          )}
        </div>
      </main>

      <section id="how" className="how" aria-labelledby="how-title">
        <div className="how-media">
          <Photo
            src={site("storyImage", "") || "/furniture-story-v2.webp"}
            alt=""
            loading="lazy"
          />
        </div>
        <div className="how-copy">
          <p className="eyebrow">How ordering works</p>
          <h2 id="how-title">Three steps, no advance.</h2>
          <ol>
            <li>
              <span>1</span>
              <div>
                <h3>Pick your piece</h3>
                <p>Choose a piece above and press Order now.</p>
              </div>
            </li>
            <li>
              <span>2</span>
              <div>
                <h3>Leave your details</h3>
                <p>Your name, number and address. It takes about a minute.</p>
              </div>
            </li>
            <li>
              <span>3</span>
              <div>
                <h3>Pay when it arrives</h3>
                <p>
                  Lakkar Home confirms your order, and you pay cash on delivery.
                </p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <InstagramPosts
        links={site("instagramPosts", INSTAGRAM_POSTS)}
        profile={instagram}
      />

      <section id="help" className="trust" aria-label="Delivery and help">
        <div>
          <h3>Cash on delivery</h3>
          <p>Pay when your piece arrives. No advance needed.</p>
        </div>
        <div>
          <h3>Delivery</h3>
          <p>
            {zones.length
              ? zones.map((z) => `${z.name}: ${fee(z.fee)}`).join(" · ")
              : "Choose your city when you order to see the delivery fee."}
          </p>
        </div>
        <div>
          <h3>Help choosing</h3>
          <p>
            <a href={contactLink} target="_blank" rel="noreferrer">
              {whatsapp ? "Message us on WhatsApp" : "Message us on Instagram"}
            </a>{" "}
            and we will help you pick.
          </p>
        </div>
        <div>
          <h3>Returns & exchanges</h3>
          <p>
            <button
              className="inline-button"
              onClick={() => setPanel("returns")}
            >
              Read the policy
            </button>
          </p>
        </div>
      </section>

      <footer>
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="wordmark">
              lakkar<span aria-hidden="true">.</span>
            </span>
            <p>
              {site(
                "contactText",
                "A question about a piece, or a little help choosing? We’d love to hear from you.",
              )}
            </p>
          </div>
          <nav aria-label="Shop">
            <strong>Shop</strong>
            <a href="#pieces">All pieces</a>
            <a href="#how">How ordering works</a>
          </nav>
          <div className="footer-col">
            <strong>Help</strong>
            {(["delivery", "returns", "privacy"] as const).map((p) => (
              <button key={p} onClick={() => setPanel(p)}>
                {policyTitle[p]}
              </button>
            ))}
          </div>
          <div className="footer-col">
            <strong>Contact</strong>
            <a href={instagram} target="_blank" rel="noreferrer">
              Instagram
            </a>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            )}
            {site("contactEmail", "") && (
              <a href={"mailto:" + site("contactEmail", "")}>
                {site("contactEmail", "")}
              </a>
            )}
          </div>
        </div>
        <small>© {new Date().getFullYear()} Lakkar Home</small>
      </footer>

      <dialog
        ref={dialog}
        className="drawer"
        onCancel={(e) => {
          if (busy) e.preventDefault();
          else close();
        }}
        onClose={() => setPanel(null)}
        aria-labelledby="dialog-title"
      >
        <div className="dialog-head">
          <h2 id="dialog-title">
            {panel === "order"
              ? success
                ? "Thank you. It’s received."
                : "Your order"
              : panel
                ? policyTitle[panel]
                : ""}
          </h2>
          <button
            className="icon-button"
            onClick={close}
            disabled={busy}
            aria-label="Close"
          >
            <X />
          </button>
        </div>

        {panel && panel !== "order" && (
          <p className="policy">
            {catalog?.policies[panel] ||
              "This information is temporarily unavailable. Please contact the store."}
          </p>
        )}

        {panel === "order" &&
          product &&
          (success ? (
            <div className="success">
              <Check size={40} />
              <h3>Your order is with us.</h3>
              <p>
                Order <strong>{success.id}</strong>
              </p>
              <p>{money(success.total)} · Cash on delivery</p>
              <p>
                Lakkar Home will contact you to confirm delivery. You can
                message them on WhatsApp now if you like.
              </p>
              {success.whatsapp && (
                <a
                  className="button primary"
                  href={success.whatsapp}
                  target="_blank"
                  rel="noreferrer"
                >
                  Message Lakkar on WhatsApp <ArrowUpRight size={18} />
                </a>
              )}
              <button className="text-button" onClick={close}>
                Back to the pieces
              </button>
            </div>
          ) : (
            <form ref={form} onSubmit={submit} noValidate className="checkout">
              <div className="order-piece">
                <Photo src={photosOf(product)[0]} alt="" />
                <div>
                  <p className="order-piece-name">{product.name}</p>
                  <p>{money(product.price)} each</p>
                  <div className="quantity" role="group" aria-label="Quantity">
                    <button
                      type="button"
                      aria-label="One fewer"
                      disabled={busy || quantity <= 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    >
                      <Minus size={14} />
                    </button>
                    <span aria-live="polite">{quantity}</span>
                    <button
                      type="button"
                      aria-label="One more"
                      disabled={busy || quantity >= maxQuantity}
                      onClick={() =>
                        setQuantity((q) => Math.min(maxQuantity, q + 1))
                      }
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  {errors.quantity && (
                    <span className="field-error">{errors.quantity}</span>
                  )}
                </div>
              </div>

              {!catalog?.ordersOpen && (
                <p className="preview-note">
                  Orders are not open yet. You can still look around.
                </p>
              )}

              <fieldset disabled={busy}>
                <legend>Your details</legend>
                {field("name", "Full name", {
                  autoComplete: "name",
                  maxLength: 80,
                  required: true,
                })}
                {field("phone", "Mobile / WhatsApp number", {
                  type: "tel",
                  inputMode: "tel",
                  autoComplete: "tel",
                  placeholder: "03001234567",
                  required: true,
                })}
                <div className="field">
                  <label htmlFor="zone">City</label>
                  <select
                    id="zone"
                    name="zone"
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    aria-invalid={!!errors.zone}
                    aria-describedby={errors.zone ? "zone-error" : undefined}
                  >
                    <option value="">Choose your city</option>
                    {catalog?.zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} · delivery {fee(z.fee)}
                      </option>
                    ))}
                  </select>
                  {errors.zone && (
                    <span id="zone-error" className="field-error">
                      {errors.zone}
                    </span>
                  )}
                </div>
                {field("address", "House, street and area", {
                  autoComplete: "street-address",
                  maxLength: 400,
                  required: true,
                })}
                {field("notes", "Note for delivery (optional)", {
                  maxLength: 500,
                })}
              </fieldset>

              <div className="order-summary">
                <p>
                  <span>
                    {product.name} × {quantity}
                  </span>
                  <span>{money(subtotal)}</span>
                </p>
                <p>
                  <span>Delivery</span>
                  <span>
                    {delivery === undefined
                      ? "Choose your city"
                      : fee(delivery)}
                  </span>
                </p>
                <p className="total">
                  <strong>Total · pay on delivery</strong>
                  <strong>{money(total)}</strong>
                </p>
              </div>

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              <details className="privacy-details">
                <summary>How your details are used</summary>
                <p>{catalog?.policies.privacy}</p>
              </details>

              <button
                className="button primary"
                disabled={busy || !catalog?.ordersOpen || !product.stock}
                type="submit"
              >
                {busy
                  ? "Placing your order…"
                  : !catalog?.ordersOpen
                    ? "Orders opening soon"
                    : "Place order · cash on delivery"}{" "}
                <ArrowRight size={17} />
              </button>
            </form>
          ))}
      </dialog>
    </>
  );
}
