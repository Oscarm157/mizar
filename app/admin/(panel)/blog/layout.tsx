import { redirect } from "next/navigation";
import { BLOG_ENABLED } from "@/lib/features";

export default function AdminBlogLayout({ children }: { children: React.ReactNode }) {
  if (!BLOG_ENABLED) redirect("/admin");
  return children;
}
