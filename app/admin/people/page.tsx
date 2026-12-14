import { requireAdmin } from "../../lib/dal.ts";
import { readContent } from "../../lib/content.ts";
import AdminShell from "../AdminShell.tsx";
import PeopleForm from "./PeopleForm.tsx";

export default async function PeoplePage() {
  const { email } = await requireAdmin();
  const { data } = await readContent("admins");

  return (
    <AdminShell email={email} current="/admin/people">
      <h1 className="adm-h1">Who can sign in</h1>
      <p className="adm-lede">
        Everyone who can open this editor and change the website. Adding someone takes effect
        immediately &mdash; there is nothing to redeploy and nothing to restart.
      </p>
      <PeopleForm initial={data} currentEmail={email} />
    </AdminShell>
  );
}
