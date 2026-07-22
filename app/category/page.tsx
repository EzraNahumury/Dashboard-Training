import { getDataSet } from "@/lib/data";
import CategoryView from "@/components/CategoryView";

export const dynamic = "force-dynamic";

export default async function CategoryPage() {
  const { data } = await getDataSet();
  return <CategoryView data={data} />;
}
