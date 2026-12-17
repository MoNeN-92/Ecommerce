import type { ReactNode } from "react";
import { Noto_Sans_Georgian } from "next/font/google";
import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";
import { GoogleAnalytics } from "@/components/seo/google-analytics";
import { MetaPixel } from "@/components/seo/meta-pixel";
import { JsonLd } from "@/components/seo/json-ld";
import {
  COMPANY_IDENTIFIER,
  COMPANY_NAME,
  DEFAULT_LOCALE,
  SITE_DESCRIPTION_EN,
  SITE_ADDRESS_EN,
  SITE_EMAIL,
  SITE_NAME,
  SITE_PHONE,
  SITE_URL,
  SUPPORTED_LOCALES
} from "@/lib/site";
import "./globals.css";

// One clean sans family for body and headings (the old serif body text looked dated).
const fontSans = Noto_Sans_Georgian({
  subsets: ["georgian", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap"
});

const fontDisplay = Noto_Sans_Georgian({
  subsets: ["georgian", "latin"],
  weight: ["700", "800"],
  variable: "--font-display",
  display: "swap"
});

export const viewport: Viewport = {
  themeColor: "#07080d"
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`
  },
  description: SITE_DESCRIPTION_EN,
  applicationName: SITE_NAME,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/images/site-logo-mark.png", type: "image/png", sizes: "512x512" }
    ],
    apple: [{ url: "/images/site-logo-mark.png", sizes: "512x512", type: "image/png" }],
    shortcut: ["/favicon.ico"]
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined
  }
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ka" suppressHydrationWarning>
      <head>
        <GoogleAnalytics />
        <MetaPixel />
      </head>
      <body className={`${fontSans.variable} ${fontDisplay.variable} bg-background font-sans text-foreground antialiased`}>
        <Providers>
          {children}
          <JsonLd
            data={[
              {
                "@context": "https://schema.org",
                "@type": "OnlineStore",
                name: SITE_NAME,
                legalName: COMPANY_NAME,
                url: SITE_URL,
                taxID: COMPANY_IDENTIFIER,
                email: SITE_EMAIL,
                telephone: SITE_PHONE,
                areaServed: "GE",
                knowsLanguage: SUPPORTED_LOCALES,
                address: {
                  "@type": "PostalAddress",
                  streetAddress: SITE_ADDRESS_EN,
                  addressCountry: "GE"
                },
                acceptedPaymentMethod: [
                  "https://schema.org/CreditCard",
                  "https://schema.org/ByBankTransferInAdvance"
                ],
                contactPoint: {
                  "@type": "ContactPoint",
                  email: SITE_EMAIL,
                  telephone: SITE_PHONE,
                  contactType: "customer support",
                  areaServed: "GE",
                  availableLanguage: SUPPORTED_LOCALES
                }
              },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: SITE_NAME,
                url: SITE_URL,
                inLanguage: SUPPORTED_LOCALES,
                potentialAction: {
                  "@type": "SearchAction",
                  target: `${SITE_URL}/${DEFAULT_LOCALE}/search?q={search_term_string}`,
                  "query-input": "required name=search_term_string"
                }
              }
            ]}
          />
        </Providers>
      </body>
    </html>
  );
}
