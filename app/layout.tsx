import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";
import { CONTACT } from "@/lib/contact";
import AgentationMount from "@/components/AgentationMount";
import { FeedbackWidget } from "@/components/site/FeedbackWidget";
import WhatsAppFab from "@/components/WhatsAppFab";
import ChatMount from "@/components/chat/ChatMount";
import EditLayer from "@/components/editable/EditLayer";
import Analytics from "@/components/analytics/Analytics";
import ConsentDefault from "@/components/analytics/ConsentDefault";
import ConsentBanner from "@/components/analytics/ConsentBanner";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Mizar Credit · Terrenos, lotes y propiedades en todo México",
    template: "%s · Mizar Credit",
  },
  description: SITE.description,
  openGraph: {
    title: SITE.name,
    description: SITE.description,
    url: SITE.url,
    siteName: SITE.name,
    locale: "es_MX",
    type: "website",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.name,
    description: SITE.description,
  },
};

export const viewport: Viewport = {
  themeColor: SITE.themeColor,
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE.name,
  url: SITE.url,
  logo: SITE.url + "/icon.svg",
  contactPoint: {
    "@type": "ContactPoint",
    telephone: CONTACT.phoneDisplay,
    email: CONTACT.email,
    contactType: "sales",
  },
  address: {
    "@type": "PostalAddress",
    streetAddress: "Blvd. Agua Caliente 9955, Piso 5",
    addressLocality: "Tijuana",
    addressRegion: "Baja California",
    postalCode: "22044",
    addressCountry: "MX",
  },
  sameAs: Object.values(CONTACT.social),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${poppins.variable} antialiased`}>
      <head>
        <ConsentDefault />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <Analytics />
        <EditLayer>{children}</EditLayer>
        <WhatsAppFab />
        <ChatMount />
        <AgentationMount />
        <FeedbackWidget />
        <ConsentBanner />
      </body>
    </html>
  );
}
