import { requireAdmin } from "../../lib/dal.ts";
import { readContent } from "../../lib/content.ts";
import AdminShell from "../AdminShell.tsx";
import PricesForm from "./PricesForm.tsx";

export default async function PricesAdminPage() {
  const { email } = await requireAdmin();
  const { data } = await readContent("prices");

  return (
    <AdminShell email={email} current="/admin/prices">
      <h1 className="adm-h1">Prices</h1>
      <p className="adm-lede">
        Changing a starting price here updates the prices page, the services page and the sentence
        on the home page at the same time.
      </p>
      <PricesForm initial={data} />
    </AdminShell>
  );
}
