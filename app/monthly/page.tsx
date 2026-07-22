import { getDataSet } from "@/lib/data";
import MonthlyView from "@/components/MonthlyView";

export const dynamic = "force-dynamic";

export default async function MonthlyPage() {
  const { data } = await getDataSet();
  return <MonthlyView data={data} />;
}
