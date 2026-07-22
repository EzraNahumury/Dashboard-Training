import { getDataSet } from "@/lib/data";
import TopicView from "@/components/TopicView";

export const dynamic = "force-dynamic";

export default async function TopicPage() {
  const { data } = await getDataSet();
  return <TopicView data={data} />;
}
