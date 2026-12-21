import PropertyManager from "@/components/admin/PropertyManager";
import { getCurrentUser } from "@/lib/crm-session";
import { getAdvisorOptions, getAllProperties } from "@/lib/properties";

export const metadata = {
  title: "Propiedades · Admin Mizar",
  robots: { index: false, follow: false },
};

export default async function AdminPropiedades() {
  const [properties, advisors, me] = await Promise.all([getAllProperties(), getAdvisorOptions(), getCurrentUser()]);
  return <PropertyManager initialProperties={properties} advisors={advisors} showEstados={me?.role === "admin"} />;
}
