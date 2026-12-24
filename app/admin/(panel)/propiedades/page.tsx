import PropertyManager from "@/components/admin/PropertyManager";
import { getAdvisorOptions, getAllProperties } from "@/lib/properties";

export const metadata = {
  title: "Propiedades · Admin Mizar",
  robots: { index: false, follow: false },
};

export default async function AdminPropiedades({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const { ver } = await searchParams;
  const [properties, advisors] = await Promise.all([getAllProperties(), getAdvisorOptions()]);
  return <PropertyManager initialProperties={properties} advisors={advisors} verBorradores={ver === "borradores"} />;
}
