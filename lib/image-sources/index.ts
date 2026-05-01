export interface ImageFetchParams {
  city: string;
  country: string;
  lat: number;
  lng: number;
  count: number;
}

export interface FetchedImage {
  imageUrl: string;
  sourceId: string;
  attribution?: string;
}

export interface ImageSource {
  name: string;
  available: boolean;
  fetchForCity(params: ImageFetchParams): Promise<FetchedImage[]>;
}

import { mapillarySource } from "./mapillary";
import { unsplashSource } from "./unsplash";

export function getSources(): ImageSource[] {
  return [mapillarySource, unsplashSource];
}
