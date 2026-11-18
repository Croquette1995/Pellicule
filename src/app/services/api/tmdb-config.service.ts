import { InjectionToken, Injectable, computed, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AppEnvironment } from '../../../environments/environment.model';

export const APP_ENVIRONMENT = new InjectionToken<AppEnvironment>('APP_ENVIRONMENT', {
  providedIn: 'root',
  factory: () => environment,
});

export type TmdbConnectionMode = 'proxy' | 'token' | 'unconfigured';

const DEFAULT_TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export class TmdbNotConfiguredError extends Error {
  constructor() {
    super(
      'Configuration TMDB manquante : définissez tmdbProxyUrl ou tmdbApiToken dans environment.'
    );
    this.name = 'TmdbNotConfiguredError';
  }
}

/**
 * Résout de manière réactive la source d'accès à l'API TMDB (proxy Edge en priorité,
 * ou jeton local si aucun proxy n'est configuré).
 */
@Injectable({ providedIn: 'root' })
export class TmdbConfigService {
  private readonly env = inject(APP_ENVIRONMENT);

  private readonly proxyUrl = computed(() => this.normalizeProxyUrl(this.env.tmdbProxyUrl));
  private readonly apiToken = computed(() => this.normalizeToken(this.env.tmdbApiToken));

  readonly mode = computed<TmdbConnectionMode>(() => {
    if (this.proxyUrl()) {
      return 'proxy';
    }
    if (this.apiToken()) {
      return 'token';
    }
    return 'unconfigured';
  });

  readonly isConfigured = computed(() => this.mode() !== 'unconfigured');
  readonly usesProxy = computed(() => this.mode() === 'proxy');

  readonly baseUrl = computed<string>(() => {
    const proxy = this.proxyUrl();
    if (!proxy) {
      return DEFAULT_TMDB_BASE_URL;
    }
    return proxy.endsWith('/3') ? proxy : `${proxy}/3`;
  });

  getHeaders(): Record<string, string> {
    const currentMode = this.mode();
    if (currentMode === 'unconfigured') {
      throw new TmdbNotConfiguredError();
    }
    if (currentMode === 'proxy') {
      return {
        accept: 'application/json',
      };
    }
    return {
      Authorization: `Bearer ${this.apiToken()}`,
      accept: 'application/json',
    };
  }

  private normalizeProxyUrl(rawUrl: string | undefined): string {
    const trimmed = rawUrl?.trim() ?? '';
    return trimmed.replace(/\/+$/, '');
  }

  private normalizeToken(rawToken: string | undefined): string {
    const trimmed = rawToken?.trim() ?? '';
    return trimmed.replace(/^Bearer\s+/i, '').trim();
  }
}
