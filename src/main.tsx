"use client";

import React, { useEffect, useRef, useState } from "react";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Minus,
  MessageCircle,
  Plus,
  Truck,
  X,
} from "lucide-react";

import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";

import { money as formatMoney, type Catalog, type Product } from "./shared";

const FALLBACK_PHOTO = "/furniture-hero-v2.webp";
const INSTAGRAM = "https://www.instagram.com/lakkar.home/";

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
    <article
      className="piece"
      aria-labelledby={`piece-${product.id}`}
      data-flip={index % 2 === 1 ? "true" : undefined}
    >
      <div className="piece-gallery">
        <div className="piece-photo">
          <Photo
            src={current}
            alt={`${product.name}, photo ${shown + 1} of ${photos.length}`}
            fetchPriority={index === 0 ? "high" : undefined}
            loading={index === 0 ? undefined : "lazy"}
          />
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
      </div>

      <div className="piece-info">
        {product.category && <p className="category">{product.category}</p>}
        <h2 id={`piece-${product.id}`}>{product.name}</h2>
        <p className="piece-price">{money(product.price)}</p>
        {product.description && (
          <p className="piece-description">{product.description}</p>
        )}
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
          {product.care && (
            <div>
              <dt>Care</dt>
              <dd>{product.care}</dd>
            </div>
          )}
        </dl>
        <div className="piece-actions">
          <button
            className="button primary"
            disabled={!product.stock}
            onClick={() => onOrder(product)}
            aria-label={
              product.stock
                ? `Order now: ${product.name}`
                : `${product.name} is sold out`
            }
          >
            {product.stock ? (
              <>
                Order now <ArrowRight size={18} />
              </>
            ) : (
              "Sold out"
            )}
          </button>
          <span className="piece-stock">
            {!product.stock
              ? "Message us to hear when it is back."
              : lowStock
                ? `Only ${product.stock} left · Cash on delivery`
                : "In stock · Cash on delivery"}
          </span>
        </div>
      </div>
    </article>
  );
}

type Panel = "order" | "delivery" | "returns" | "privacy";

const policyTitle = {
  delivery: "Delivery",
  returns: "Returns & exchanges",
  privacy: "Privacy",
} as const;

export default function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loadError, setLoadError] = useState("");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [zone, setZone] = useState("");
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

  const load = () => {
    setLoadError("");
    fetch("/api/catalog")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((c: Catalog) => {
        setCatalog(c);
        // Keep an open order in step with the latest price and stock.
        setProduct((p) => (p && c.products.find((x) => x.id === p.id)) || p);
        if (c.zones.length === 1) setZone((z) => z || c.zones[0].id);
      })
      .catch(() =>
        setLoadError("The pieces could not load. Please try again."),
      );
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

  return (
    <>
      <a className="skip" href="#pieces">
        Skip to the pieces
      </a>
      <div className="announcement">
        {site("announcement", "Furniture with character.")}
      </div>
      <header className="store-header">
        <a className="brand" href="/" aria-label="Lakkar Home, home">
          <img src={site("logo", "/logo.jpeg")} alt="" />
          <span>
            Lakkar<small>H O M E</small>
          </span>
        </a>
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

      <main id="pieces" className="pieces">
        <div className="pieces-intro">
          <h1>
            {site(
              "headline",
              site("tagline", "Furniture for a home that feels like you."),
            )}
          </h1>
          <p className="service-note">
            <span>
              <Truck size={16} aria-hidden="true" /> Cash on delivery
            </span>
            <span>
              <MessageCircle size={16} aria-hidden="true" /> Help on WhatsApp
            </span>
          </p>
        </div>

        {catalog?.demo && (
          <p className="preview-note">
            Preview · These products, photos and prices are samples. Orders are
            not open yet.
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

        {products.length > 0 && (
          <div className="piece-list">
            {products.map((p, i) => (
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
            <h2>New pieces are on their way.</h2>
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
      </main>

      <footer>
        <a className="brand" href="/">
          <img src={site("logo", "/logo.jpeg")} alt="Lakkar Home logo" />
          <span>
            Lakkar<small>H O M E</small>
          </span>
        </a>
        <p>
          {site(
            "contactText",
            "A question about a piece, or a little help choosing? We’d love to hear from you.",
          )}
        </p>
        <div>
          <a href={instagram} target="_blank" rel="noreferrer">
            Instagram
          </a>
          {site("contactEmail", "") && (
            <a href={"mailto:" + site("contactEmail", "")}>
              {site("contactEmail", "")}
            </a>
          )}
          {(["delivery", "returns", "privacy"] as const).map((p) => (
            <button key={p} onClick={() => setPanel(p)}>
              {policyTitle[p]}
            </button>
          ))}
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
                        {z.name} · delivery {money(z.fee)}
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
                      : money(delivery)}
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
