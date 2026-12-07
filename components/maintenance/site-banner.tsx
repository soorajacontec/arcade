import { prisma } from "@/lib/prisma";
import { BannerStrip } from "@/components/maintenance/banner-strip";

/** The admin's current message, if one is switched on. */
export async function SiteBanner() {
  const banner = await prisma.banner.findUnique({ where: { id: "banner" } });
  return banner?.active ? <BannerStrip {...banner} /> : null;
}
