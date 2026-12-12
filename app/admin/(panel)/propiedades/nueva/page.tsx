import PropertyManager from "@/components/admin/PropertyManager";
import { getAdvisorOptions, getAllProperties } from "@/lib/properties";

export const metadata = {
  title: "Nueva propiedad · Admin Mizar",
  robots: { index: false, follow: false },
};

export default async function AdminNuevaPropiedad() {
  const [properties, advisors] = await Promise.all([getAllProperties(), getAdvisorOptions()]);
  return <PropertyManager initialProperties={properties} advisors={advisors} startInForm />;
}
