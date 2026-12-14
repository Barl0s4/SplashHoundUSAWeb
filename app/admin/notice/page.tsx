import { readdir } from "node:fs/promises";
import path from "node:path";

import { requireAdmin } from "../../lib/dal.ts";
import { readContent } from "../../lib/content.ts";
import { businessToday } from "../../lib/hours.ts";
import AdminShell from "../AdminShell.tsx";
import NoticeForm from "./NoticeForm.tsx";

/** The pictures already in the project, offered as a dropdown. */
async function availableImages(): Promise<string[]> {
  try {
    const dir = path.join(process.cwd(), "public", "images");
    const files = await readdir(dir);
    return files
      .filter((f) => /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(f))
      .sort((a, b) => a.localeCompare(b))
      .map((f) => `/images/${f}`);
  } catch (error) {
    console.error("[admin] could not list public/images:", error);
    return [];
  }
}

export default async function NoticePage() {
  const { email } = await requireAdmin();
  const [{ data }, images] = await Promise.all([readContent("notice"), availableImages()]);

  return (
    <AdminShell email={email} current="/admin/notice">
      <h1 className="adm-h1">Pop-up notice</h1>
      <p className="adm-lede">
        The message that appears over the website when someone arrives. Use it for holiday hours or
        anything customers need to know before they visit.
      </p>
      <NoticeForm initial={data} images={images} today={businessToday()} />
    </AdminShell>
  );
}
