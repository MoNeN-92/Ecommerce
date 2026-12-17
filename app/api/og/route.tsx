import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const runtime = "edge";

const OG_SIZE = { width: 1200, height: 630 };

// Georgian + Latin glyphs (Noto Sans Georgian, OFL). Without them Georgian text renders as empty boxes.
const fontsPromise = Promise.all([
  fetch(new URL("./fonts/georgian-700.woff", import.meta.url)).then((res) => res.arrayBuffer()),
  fetch(new URL("./fonts/latin-700.woff", import.meta.url)).then((res) => res.arrayBuffer())
]);

function clamp(value: string, max: number) {
  return value.length <= max ? value : `${value.slice(0, max - 1)}…`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get("locale") === "en" ? "en" : "ka";
  const title = clamp(searchParams.get("title") || SITE_NAME, 80);
  const description = clamp(
    searchParams.get("description") ||
      (locale === "ka"
        ? "პროექტორები სახლის კინოსთვის. უფასო მიწოდება თბილისში და ონლაინ განვადება."
        : "Projectors for home cinema. Free delivery in Tbilisi and online installments."),
    140
  );
  const footer = locale === "ka" ? "უფასო მიწოდება თბილისში · განვადება" : "Free delivery in Tbilisi · Installments";

  const [georgian, latin] = await fontsPromise;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          color: "#f4f5f8",
          fontFamily: "NotoGeorgian, NotoLatin",
          backgroundColor: "#07080d",
          backgroundImage:
            "radial-gradient(circle at 88% 8%, rgba(139,125,255,0.45), transparent 45%), radial-gradient(circle at 5% 100%, rgba(91,76,245,0.3), transparent 50%)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30, color: "#b9b1ff" }}>
          <div style={{ width: 14, height: 14, borderRadius: 999, background: "#8b7dff" }} />
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: title.length > 40 ? 58 : 72, lineHeight: 1.12, maxWidth: 1000 }}>{title}</div>
          <div style={{ fontSize: 30, lineHeight: 1.45, color: "#aab1c0", maxWidth: 960 }}>{description}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 26 }}>
          <div style={{ color: "#d9dce4" }}>{footer}</div>
          <div
            style={{
              display: "flex",
              padding: "10px 20px",
              borderRadius: 12,
              background: "#ff6a00",
              color: "#ffffff",
              fontSize: 24
            }}
          >
            {locale === "ka" ? "საქართველოს ბანკი" : "Bank of Georgia"}
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "NotoGeorgian", data: georgian, weight: 700, style: "normal" },
        { name: "NotoLatin", data: latin, weight: 700, style: "normal" }
      ],
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" }
    }
  );
}
