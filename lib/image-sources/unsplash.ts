import type { ImageSource, ImageFetchParams, FetchedImage } from "./index";

const KEY = process.env.UNSPLASH_ACCESS_KEY ?? "";

export const unsplashSource: ImageSource = {
  name: "unsplash",
  available: !!KEY,
  async fetchForCity({ city, country, count }: ImageFetchParams): Promise<FetchedImage[]> {
    if (!KEY) return [];
    const url = new URL("https://api.unsplash.com/search/photos");
    url.searchParams.set("query", `${city} ${country} street`);
    url.searchParams.set("per_page", String(count));
    url.searchParams.set("orientation", "landscape");
    url.searchParams.set("content_filter", "high");

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Client-ID ${KEY}` },
    });
    if (!res.ok) {
      console.warn(`[unsplash] ${city}: HTTP ${res.status}`);
      return [];
    }
    const json = (await res.json()) as {
      results?: Array<{ id: string; urls?: { regular?: string }; user?: { name?: string; username?: string } }>;
    };
    const items = json.results ?? [];
    return items
      .filter((i) => !!i.urls?.regular)
      .slice(0, count)
      .map((i) => ({
        imageUrl: i.urls!.regular!,
        sourceId: i.id,
        attribution: i.user?.name ? `Photo by ${i.user.name} on Unsplash` : "Unsplash",
      }));
  },
};
