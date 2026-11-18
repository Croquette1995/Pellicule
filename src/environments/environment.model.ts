export interface AppEnvironment {
  production: boolean;
  /** URL du proxy Edge TMDB (ex. Cloudflare Worker) sans slash final. */
  tmdbProxyUrl: string;
  /**
   * Optionnel (auto-hébergement / dev local sans proxy) : Read Access Token TMDB v4.
   * Ne jamais commiter de vrai token ici.
   */
  tmdbApiToken: string;
}
