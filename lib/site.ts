export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const SITE_NAME = "Joker Shops";
export const SITE_DESCRIPTION_KA =
  "პროექტორების ონლაინ მაღაზია საქართველოში: სახლის კინო, ოფისი, თამაში. უფასო მიწოდება თბილისში და ონლაინ განვადება.";
export const SITE_DESCRIPTION_EN =
  "Projector store in Georgia for home cinema, office and gaming. Free delivery in Tbilisi and online installments.";
export const COMPANY_NAME = "ინდ. მეწარმე სმოლ მოლი";
export const COMPANY_IDENTIFIER = "45001029949";
export const SITE_EMAIL = "Joker.shop.georgia@gmail.com";
export const SITE_PHONE = "+995574108810";
export const SITE_PHONE_DISPLAY = "+995 574 10 88 10";
export const SITE_ADDRESS_KA = "დოქის შესახვევი ნომერი 4";
export const SITE_ADDRESS_EN = "4 Dokis Lane";
export const SUPPORTED_LOCALES = ["ka", "en"] as const;
export const DEFAULT_LOCALE = "ka";
export const CURRENCY = "GEL";

/**
 * Delivery fee in GEL (added to the order total and sent to the bank).
 * Tbilisi: free, as promised on the site. Change REGIONS if regional delivery should cost extra.
 */
export const DELIVERY_FEE = {
  TBILISI: 0,
  REGIONS: 0
} as const;
