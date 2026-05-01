import type { ImageSource, ImageFetchParams, FetchedImage } from "./index";

const TOKEN = process.env.MAPILLARY_ACCESS_TOKEN ?? "";
const BASE = "https://graph.mapillary.com/images";

function bbox(lat: number, lng: number, deltaDeg = 0.05) {
  return [lng - deltaDeg, lat - deltaDeg, lng + deltaDeg, lat + deltaDeg].join(",");
}

export const mapillarySource: ImageSource = {
  name: "mapillary",
  available: !!TOKEN,
  async fetchForCity({ city, lat, lng, count }: ImageFetchParams): Promise<FetchedImage[]> {
    if (!TOKEN) return [];
    const url = new URL(BASE);
    url.searchParams.set("access_token", TOKEN);
    url.searchParams.set("fields", "id,thumb_2048_url,creator");
    url.searchParams.set("bbox", bbox(lat, lng));
    url.searchParams.set("limit", String(Math.max(count * 2, 20)));
    url.searchParams.set("is_pano", "false");

    const res = await fetch(url.toString());
    if (!res.ok) {
      console.warn(`[mapillary] ${city}: HTTP ${res.status}`);
      return [];
    }
    const json = (await res.json()) as { data?: Array<{ id: string; thumb_2048_url?: string; creator?: { username?: string } }> };
    const items = json.data ?? [];
    return items
      .filter((i) => !!i.thumb_2048_url)
      .slice(0, count)
      .map((i) => ({
        imageUrl: i.thumb_2048_url!,
        sourceId: i.id,
        attribution: i.creator?.username ? `Mapillary / ${i.creator.username}` : "Mapillary",
      }));
  },
};
