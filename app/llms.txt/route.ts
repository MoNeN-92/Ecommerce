import { SITE_DESCRIPTION_EN, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export async function GET() {
  const content = `# ${SITE_NAME}

> ${SITE_DESCRIPTION_EN} Public storefront content is available in Georgian (/ka) and English (/en).

This website is an online store for projectors (home cinema, gaming, office) in Georgia. Payment by card, pay on delivery in Tbilisi, or online installments with Bank of Georgia.

Important notes:
- Public catalog pages are localized under /ka and /en.
- Product pages are the best source for current prices, specifications and availability.
- Admin, account, cart, checkout, and internal search pages are not intended as public reference material.

## Primary pages

- [Georgian homepage](${SITE_URL}/ka): Main storefront entry in Georgian.
- [English homepage](${SITE_URL}/en): Main storefront entry in English.
- [All projectors (Georgian)](${SITE_URL}/ka/products): Full projector catalog in Georgian.
- [All projectors (English)](${SITE_URL}/en/products): Full projector catalog in English.
- [Delivery and returns](${SITE_URL}/en/delivery-returns-refunds): Delivery, return and refund terms.
- [FAQ](${SITE_URL}/en/faq): Frequently asked questions.

## Machine-readable files

- [robots.txt](${SITE_URL}/robots.txt): Crawl policy for bots.
- [sitemap.xml](${SITE_URL}/sitemap.xml): Indexable public URLs.
`;

  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8"
    }
  });
}
