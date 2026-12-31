import PropertyManager from "@/components/admin/PropertyManager";
import { getTiposPropios } from "@/lib/tipos-propios";
import { getAdvisorOptions, getAllProperties } from "@/lib/properties";

export const metadata = {
  title: "Nueva propiedad · Admin Mizar",
  robots: { index: false, follow: false },
};

export default async function AdminNuevaPropiedad() {
  const [properties, advisors, tipos] = await Promise.all([getAllProperties(), getAdvisorOptions(), getTiposPropios()]);
  return <PropertyManager initialProperties={properties} advisors={advisors} tipos={tipos} startInForm />;
}
