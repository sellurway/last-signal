import { Hono } from "hono";
import { cors } from "hono/cors";
import { drizzle } from "drizzle-orm/d1";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import * as schema from "./schema";

interface Env {
  DB: D1Database;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  FRONTEND_URL?: string;
  CLOUDINARY_CLOUD_NAME: string;
  CLOUDINARY_UPLOAD_PRESET: string;
}

const app = new Hono<{ Bindings: Env }>();

app.use("*", async (c, next) => {
  const allowedOrigin = c.env.FRONTEND_URL;
  return cors({
    origin: (origin) => origin && (!allowedOrigin || origin === allowedOrigin) ? origin : "",
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    credentials: true
  })(c, next);
});

function makeAuth(env: Env) {
  if (!env.BETTER_AUTH_SECRET) throw new Error("BETTER_AUTH_SECRET is missing");
  const db = drizzle(env.DB, { schema });
  return betterAuth({
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    emailAndPassword: { enabled: true },
    trustedOrigins: env.FRONTEND_URL ? [env.FRONTEND_URL] : []
  });
}

app.get("/", (c) => c.json({
  success: true,
  app: "BORRO",
  tagline: "Borrow more. Buy less.",
  status: "API online",
  auth: "/api/auth",
  endpoints: ["/api/listings", "/api/requests"]
}));

app.on(["GET", "POST"], "/api/auth/*", async (c) => {
  const auth = makeAuth(c.env);
  return auth.handler(c.req.raw);
});


const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
app.post("/api/uploads/listing-image", async (c) => {
  const auth = makeAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "Authentication required" }, 401);
  if (!c.env.CLOUDINARY_CLOUD_NAME || !c.env.CLOUDINARY_UPLOAD_PRESET) {
    return c.json({ error: "Image hosting is not configured yet. Cloudinary settings are required." }, 503);
  }
  const body = await c.req.json<{data?:string;contentType?:string}>();
  const data = String(body.data || "");
  const contentType = String(body.contentType || "");
  if (!imageTypes.has(contentType)) return c.json({ error: "Only JPEG, PNG and WebP images are supported" }, 400);
  const encoded = data.replace(/^data:[^;]+;base64,/, "");
  if (!encoded || encoded.length > 4_200_000) return c.json({ error: "Image too large. Please use an image under 3 MB." }, 413);
  let bytes: Uint8Array;
  try { bytes = Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0)); }
  catch { return c.json({ error: "Invalid image data" }, 400); }
  if (bytes.byteLength > 3 * 1024 * 1024) return c.json({ error: "Image too large. Please use an image under 3 MB." }, 413);
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: contentType }), "borro-listing-image");
  form.append("upload_preset", c.env.CLOUDINARY_UPLOAD_PRESET);
  form.append("folder", "borro/listings");
  const response = await fetch(`https://api.cloudinary.com/v1_1/${c.env.CLOUDINARY_CLOUD_NAME}/image/upload`, { method: "POST", body: form });
  if (!response.ok) return c.json({ error: "Image upload failed. Check Cloudinary upload preset settings." }, 502);
  const result = await response.json() as {secure_url?:string};
  if (!result.secure_url) return c.json({ error: "Cloudinary did not return an image URL" }, 502);
  return c.json({ success: true, image_url: result.secure_url }, 201);
});

app.get("/api/listings", async (c) => {
  const search = c.req.query("search") || "";
  const category = c.req.query("category") || "";
  let sql = "SELECT id,title,description,category,daily_price,location,image_url,lender_id,status,created_at FROM borrow_listings WHERE status = 'active'";
  const values: string[] = [];
  if (search) {
    sql += " AND (title LIKE ? OR description LIKE ? OR location LIKE ?)";
    const term = "%" + search + "%";
    values.push(term, term, term);
  }
  if (category) {
    sql += " AND category = ?";
    values.push(category);
  }
  sql += " ORDER BY created_at DESC";
  const result = await c.env.DB.prepare(sql).bind(...values).all();
  return c.json({ success: true, listings: result.results });
});

app.post("/api/listings", async (c) => {
  const auth = makeAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "Authentication required" }, 401);
  const body = await c.req.json<any>();
  if (!body.title || !body.daily_price || Number(body.daily_price) <= 0) return c.json({ error: "title and valid daily_price are required" }, 400);
  const id = crypto.randomUUID();
  // The existing D1 table has a legacy NOT NULL deposit column. Store zero only
  // for schema compatibility; deposits are not part of BORRO's product.
  await c.env.DB.prepare(`
    INSERT INTO borrow_listings
    (id,title,description,category,daily_price,deposit,location,image_url,lender_id)
    VALUES (?,?,?,?,?,0,?,?,?)
  `).bind(
    id, body.title, body.description || "", body.category || "Other",
    Number(body.daily_price || 0), body.location || "", body.image_url || "", session.user.id
  ).run();
  return c.json({ success: true, id }, 201);
});


// Authenticated owner listing management
app.get("/api/my-listings", async (c) => {
  const auth = makeAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "Authentication required" }, 401);
  const rows = await c.env.DB.prepare(
    "SELECT id,title,description,category,daily_price,location,image_url,status,created_at FROM borrow_listings WHERE lender_id = ? ORDER BY created_at DESC"
  ).bind(session.user.id).all();
  return c.json({ success: true, listings: rows.results });
});

app.put("/api/listings/:id", async (c) => {
  const auth = makeAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "Authentication required" }, 401);
  const body = await c.req.json<any>();
  const title = String(body.title || "").trim();
  const price = Number(body.daily_price);
  if (!title || !Number.isFinite(price) || price <= 0) return c.json({ error: "Title and positive daily price required" }, 400);
  const result = await c.env.DB.prepare(
    "UPDATE borrow_listings SET title=?,description=?,category=?,daily_price=?,location=?,image_url=? WHERE id=? AND lender_id=?"
  ).bind(title, String(body.description || ""), String(body.category || "Other"), price, String(body.location || ""), String(body.image_url || ""), c.req.param("id"), session.user.id).run();
  if (!result.meta.changes) return c.json({ error: "Listing not found or not yours" }, 404);
  return c.json({ success: true });
});

app.delete("/api/listings/:id", async (c) => {
  const auth = makeAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "Authentication required" }, 401);
  const result = await c.env.DB.prepare(
    "DELETE FROM borrow_listings WHERE id=? AND lender_id=?"
  ).bind(c.req.param("id"), session.user.id).run();
  if (!result.meta.changes) return c.json({ error: "Listing not found or not yours" }, 404);
  return c.json({ success: true });
});


// Lender can pause or reactivate their own listing.
app.patch("/api/listings/:id/status", async (c) => {
  const auth = makeAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "Authentication required" }, 401);
  const body = await c.req.json<{status?:string}>();
  if (body.status !== "active" && body.status !== "paused") return c.json({ error: "Status must be active or paused" }, 400);
  const result = await c.env.DB.prepare(
    "UPDATE borrow_listings SET status=? WHERE id=? AND lender_id=?"
  ).bind(body.status, c.req.param("id"), session.user.id).run();
  if (!result.meta.changes) return c.json({ error: "Listing not found or not yours" }, 404);
  return c.json({ success: true, status: body.status });
});

app.get("/api/requests", async (c) => {
  const auth = makeAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "Authentication required" }, 401);
  const result = await c.env.DB.prepare(
    "SELECT id,listing_id,borrower_id,start_date,end_date,message,status,created_at FROM borrow_requests WHERE borrower_id = ? ORDER BY created_at DESC"
  ).bind(session.user.id).all();
  return c.json({ success: true, requests: result.results });
});

app.post("/api/requests", async (c) => {
  const auth = makeAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "Authentication required" }, 401);
  const body = await c.req.json<any>();
  if (!body.listing_id || !body.start_date || !body.end_date) {
    return c.json({ error: "Missing required fields" }, 400);
  }
  if (body.start_date >= body.end_date) return c.json({ error: "Invalid borrowing dates" }, 400);
  const listing = await c.env.DB.prepare(
    "SELECT id,status FROM borrow_listings WHERE id = ?"
  ).bind(body.listing_id).first<{id:string;status:string}>();
  if (!listing || listing.status !== "active") return c.json({ error: "Listing unavailable" }, 404);
  const id = crypto.randomUUID();
  await c.env.DB.prepare(`
    INSERT INTO borrow_requests (id,listing_id,borrower_id,start_date,end_date,message)
    VALUES (?,?,?,?,?,?)
  `).bind(id, body.listing_id, session.user.id, body.start_date, body.end_date, body.message || "").run();
  return c.json({ success: true, request_id: id, status: "pending" }, 201);
});

app.notFound((c) => c.json({ error: "Route not found" }, 404));
app.onError((error, c) => c.json({ error: "Server error", details: error.message }, 500));

export default app;