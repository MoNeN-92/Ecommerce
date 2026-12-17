import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { SiteLogo } from "@/components/shared/site-logo";
import { InstallmentBankLogo } from "@/components/shared/installment-bank-logo";
import {
  COMPANY_IDENTIFIER,
  COMPANY_NAME,
  SITE_ADDRESS_EN,
  SITE_ADDRESS_KA,
  SITE_EMAIL,
  SITE_PHONE,
  SITE_PHONE_DISPLAY
} from "@/lib/site";

export function Footer({ locale }: { locale: "ka" | "en" }) {
  const ka = locale === "ka";
  const shop = ka
    ? [
        { href: `/${locale}/products`, label: "ყველა პროექტორი" },
        { href: `/${locale}/products?featured=true`, label: "აქციები" },
        { href: `/${locale}/cart`, label: "კალათა" }
      ]
    : [
        { href: `/${locale}/products`, label: "All projectors" },
        { href: `/${locale}/products?featured=true`, label: "Deals" },
        { href: `/${locale}/cart`, label: "Cart" }
      ];
  const help = ka
    ? [
        { href: `/${locale}/delivery-returns-refunds`, label: "მიწოდება და დაბრუნება" },
        { href: `/${locale}/faq`, label: "ხშირად დასმული კითხვები" },
        { href: `/${locale}/about-us`, label: "ჩვენ შესახებ" },
        { href: `/${locale}/terms-of-service`, label: "მომსახურების პირობები" },
        { href: `/${locale}/privacy-policy`, label: "კონფიდენციალურობა" }
      ]
    : [
        { href: `/${locale}/delivery-returns-refunds`, label: "Delivery & returns" },
        { href: `/${locale}/faq`, label: "FAQ" },
        { href: `/${locale}/about-us`, label: "About us" },
        { href: `/${locale}/terms-of-service`, label: "Terms of service" },
        { href: `/${locale}/privacy-policy`, label: "Privacy policy" }
      ];

  return (
    <footer className="cinema mt-20 pb-24 lg:pb-0">
      <div className="container-shell grid gap-10 py-14 lg:grid-cols-[1.3fr_0.8fr_1fr_1.1fr]">
        <div>
          <SiteLogo className="h-14 w-auto rounded-xl object-cover" />
          <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
            {ka
              ? "პროექტორები სახლის კინოსთვის, ოფისისა და თამაშისთვის. უფასო მიწოდება თბილისში და ონლაინ განვადება."
              : "Projectors for home cinema, office and gaming. Free delivery in Tbilisi and online installments."}
          </p>
          <div className="mt-6 inline-flex items-center gap-3 rounded-xl bg-white/5 p-2 pr-4 ring-1 ring-white/10">
            <InstallmentBankLogo bankId="Bank of Georgia" className="[&_svg]:h-8" />
            <span className="text-xs text-slate-300">{ka ? "ონლაინ განვადება" : "Online installments"}</span>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">{ka ? "მაღაზია" : "Shop"}</h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            {shop.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">{ka ? "დახმარება" : "Help"}</h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            {help.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">{ka ? "კონტაქტი" : "Contact"}</h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li>
              <a href={`tel:${SITE_PHONE}`} className="flex items-center gap-2 font-semibold text-white">
                <Phone className="h-4 w-4 text-beam" /> {SITE_PHONE_DISPLAY}
              </a>
            </li>
            <li>
              <a href={`mailto:${SITE_EMAIL}`} className="flex items-center gap-2 transition hover:text-white">
                <Mail className="h-4 w-4 text-beam" /> {SITE_EMAIL}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-beam" /> {ka ? SITE_ADDRESS_KA : SITE_ADDRESS_EN}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-shell flex flex-col gap-2 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {COMPANY_NAME} · {ka ? "ს/კ" : "ID"} {COMPANY_IDENTIFIER}
          </p>
          <p>Joker Shops</p>
        </div>
      </div>
    </footer>
  );
}
