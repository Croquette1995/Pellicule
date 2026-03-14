export interface WatchProvider {
  "logo_path": string,
  "provider_id": number,
  "provider_name": string,
  "display_priority": number
}

export interface CountryWatchProvider {
  "link": string,
  "flatrate": WatchProvider[],
  "buy": WatchProvider[],
  "rent": WatchProvider[],
}

export interface MovieWatchProvidersResponse {
  "id": number,
  "results": {
    [countryCode: string]: CountryWatchProvider
  }
}
