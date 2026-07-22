import { getDataSet } from "@/lib/data";
import ReminderView from "@/components/ReminderView";

export const dynamic = "force-dynamic";

export default async function RemindersPage() {
  const { data } = await getDataSet();
  return <ReminderView data={data} />;
}
