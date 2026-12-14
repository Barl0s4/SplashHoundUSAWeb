import { requireAdmin } from "../../lib/dal.ts";
import { readContent } from "../../lib/content.ts";
import { businessToday } from "../../lib/hours.ts";
import AdminShell from "../AdminShell.tsx";
import HoursForm from "./HoursForm.tsx";

export default async function HoursPage() {
  const { email } = await requireAdmin();
  const { data } = await readContent("hours");

  return (
    <AdminShell email={email} current="/admin/hours">
      <h1 className="adm-h1">Hours</h1>
      <p className="adm-lede">
        Set your normal week, add temporary hours for a holiday, or mark a single day as different.
      </p>
      <HoursForm initial={data} today={businessToday()} />
    </AdminShell>
  );
}
