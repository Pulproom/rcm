import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
import type { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import type { HomePhoto } from "@rcm/shared";

const percent = z.number().min(0).max(100);
const position = z.object({ x: percent, y: percent });
const placement = z.object({ desktop: position, mobile: position, active: z.boolean() });
const manifest = placement.extend({ id: z.uuid(), mime: z.enum(["image/webp", "image/jpeg"]) });
const path = "/v1/wallpaper";

export function registerWallpaperRoutes(app: Hono, directory: string) {
  const file = join(directory, "current.json");
  const image = (photo: z.infer<typeof manifest>) => join(directory, photo.id + (photo.mime === "image/webp" ? ".webp" : ".jpg"));
  const read = () => existsSync(file) ? manifest.parse(JSON.parse(readFileSync(file, "utf8"))) : null;
  // Publish the pointer only after the new image is complete. No await between
  // checking the previous id and committing the change.
  function save(photo: HomePhoto & { mime: string }) {
    const tmp = file + ".tmp";
    writeFileSync(tmp, JSON.stringify(photo), { mode: 0o600 });
    renameSync(tmp, file);
  }
  app.use(path + "/*", async (c, next) => {
    c.header("Cache-Control", "private, no-store");
    await next();
  });
  app.get(path, c => c.json({ photo: read() }));
  app.get(path + "/:id", async c => {
    const photo = read();
    if (!photo || c.req.param("id") !== photo.id) return c.notFound();
    c.header("Content-Type", photo.mime);
    c.header("X-Content-Type-Options", "nosniff");
    return c.body(new Uint8Array(await readFile(image(photo))));
  });
  app.post(path, bodyLimit({ maxSize: 8 * 1024 * 1024 }), async c => {
    let header: unknown;
    try { header = JSON.parse(c.req.header("X-RCM-Photo-Meta") ?? "null"); }
    catch { return c.json({ error: "Invalid wallpaper metadata" }, 400); }
    const meta = placement.extend({ previous: z.uuid().nullable() }).safeParse(header);
    const bytes = Buffer.from(await c.req.arrayBuffer());
    const mime = c.req.header("Content-Type");
    const valid = mime === "image/webp"
      ? bytes.length >= 30 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.readUInt32LE(4) === bytes.length - 8
        && ["WEBPVP8 ", "WEBPVP8L", "WEBPVP8X"].includes(bytes.toString("ascii", 8, 16))
      : mime === "image/jpeg" && bytes.length > 16 && bytes.readUIntBE(0, 3) === 0xffd8ff && bytes.readUInt16BE(bytes.length - 2) === 0xffd9;
    if (!meta.success || !valid || !mime) return c.json({ error: "Invalid wallpaper" }, 400);
    const { previous, ...settings } = meta.data;
    const old = read();
    if (previous !== (old?.id ?? null)) return c.json({ error: "Wallpaper changed" }, 409);
    const photo = manifest.parse({ ...settings, id: randomUUID(), mime });
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    try {
      writeFileSync(image(photo), bytes, { flag: "wx", mode: 0o600 });
      save(photo);
    } catch (error) {
      rmSync(image(photo), { force: true });
      throw error;
    }
    if (old) rmSync(image(old), { force: true });
    return c.json({ photo });
  });
  app.patch(path + "/:id", async c => {
    const settings = placement.partial().safeParse(await c.req.json().catch(() => null));
    if (!settings.success) return c.json({ error: "Invalid position" }, 400);
    const old = read();
    if (!old || old.id !== c.req.param("id")) return c.json({ error: "Wallpaper changed" }, 409);
    const photo = { ...old, ...settings.data };
    save(photo);
    return c.json({ photo });
  });
  app.delete(path + "/:id", c => {
    const old = read();
    if (!old || old.id !== c.req.param("id")) return c.json({ error: "Wallpaper changed" }, 409);
    rmSync(image(old), { force: true });
    rmSync(file);
    return c.json({ photo: null });
  });
}
