import { getDataSet } from "@/lib/data";
import ManageView from "@/components/ManageView";

export const dynamic = "force-dynamic";

export default async function KelolaPage() {
  const { data } = await getDataSet();
  return <ManageView data={data} />;
}
