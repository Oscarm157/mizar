import PropertyManager from "@/components/admin/PropertyManager";
import { getTiposPropios } from "@/lib/tipos-propios";
import { getAdvisorOptions, getAllProperties } from "@/lib/properties";

export const metadata = {
  title: "Propiedades · Admin Mizar",
  robots: { index: false, follow: false },
};

export default async function AdminPropiedades({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const { ver } = await searchParams;
  const [properties, advisors, tipos] = await Promise.all([getAllProperties(), getAdvisorOptions(), getTiposPropios()]);
  return <PropertyManager initialProperties={properties} advisors={advisors} tipos={tipos} verBorradores={ver === "borradores"} />;
}
