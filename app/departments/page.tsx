import { getDataSet } from "@/lib/data";
import DepartmentView from "@/components/DepartmentView";

export const dynamic = "force-dynamic";

export default async function DepartmentsPage() {
  const { data } = await getDataSet();
  return <DepartmentView data={data} />;
}
