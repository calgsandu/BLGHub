"use server";
import { createHash, randomUUID } from "node:crypto";
import { requireAdmin, requireUser } from "./auth/session";
import { checkPublicRateLimit } from "./email/rate-limit";

/** Folders any signed-in account may write to (its own team logo). */
const USER_FOLDERS = ["teams"] as const;
/** Folders that back public site content — admin surfaces only. */
const ADMIN_FOLDERS = ["partners", "games", "tournaments", "players", "blog"] as const;
const FOLDERS = [...USER_FOLDERS, ...ADMIN_FOLDERS] as const;
export type UploadFolder = (typeof FOLDERS)[number];

// No svg: the Cloudinary account refuses it outright ("Raw file format svg not
// allowed"), so advertising it here only bought admins a confusing error on
// vector partner logos. Enabling svg is an account-level setting, and it is a
// security call — svg can carry script that then runs on the Cloudinary origin.
const ADMIN_FORMATS = "jpg,jpeg,png,webp,avif,gif";
const USER_FORMATS = "jpg,jpeg,png,webp,avif,gif";

export type UploadSignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  publicId: string;
  signature: string;
};

/**
 * Signs a direct browser→Cloudinary upload.
 *
 * Only params Cloudinary itself counts as signable may go in here. `max_file_size`
 * is NOT one of them (it belongs to an upload preset) — Cloudinary drops it before
 * recomputing the hash, so signing it made every upload fail with "Invalid
 * Signature". The size cap is a client-side check; the real server-side guard is
 * the folder allowlist below. Admin folders back public site content, so they
 * need `requireAdmin` — signing them for any signed-up account turns the
 * Cloudinary account into open file hosting.
 *
 * Cloudinary accepts a signature for an hour. The random `public_id` with
 * `overwrite=0` ties each one to a single file, so the hourly limit holds.
 */
export async function signImageUpload(folder: UploadFolder): Promise<UploadSignature> {
  if (!FOLDERS.includes(folder)) throw new Error("Folder invalid.");
  const adminOnly = (ADMIN_FOLDERS as readonly string[]).includes(folder);
  if (adminOnly) {
    await requireAdmin();
  } else {
    const user = await requireUser();
    const allowed = await checkPublicRateLimit({
      scope: "upload", identifiers: [`user:${user.id}`], limit: 20, windowMs: 60 * 60_000,
    });
    if (!allowed) throw new Error("Prea multe imagini încărcate. Încearcă din nou peste o oră.");
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !secret) throw new Error("Cloudinary neconfigurat.");

  const timestamp = Math.floor(Date.now() / 1000);
  const fullFolder = `blghub/${folder}`;
  const allowedFormats = adminOnly ? ADMIN_FORMATS : USER_FORMATS;
  const publicId = randomUUID();
  const signed: Record<string, string> = {
    allowed_formats: allowedFormats,
    folder: fullFolder,
    overwrite: "0",
    public_id: publicId,
    timestamp: String(timestamp),
  };
  // Cloudinary signs the params sorted by key, joined as k=v&k=v, then + api_secret.
  const payload = Object.keys(signed)
    .sort()
    .map((key) => `${key}=${signed[key]}`)
    .join("&");
  const signature = createHash("sha1").update(`${payload}${secret}`).digest("hex");

  return {
    cloudName,
    apiKey,
    timestamp,
    folder: fullFolder,
    allowedFormats,
    publicId,
    signature,
  };
}
