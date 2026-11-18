# Proxy TMDB Edge — Cloudflare Worker (`pellicule`)

Ce dossier contient le micro-proxy serverless qui protège votre jeton TMDB v4 (`TMDB_READ_ACCESS_TOKEN`) en le gardant strictement côté serveur.

## Protections intégrées (100 % compatibles plan Cloudflare Free)

1. **Zéro secret côté client** : `TMDB_READ_ACCESS_TOKEN` est injecté uniquement via `wrangler secret put`.
2. **Liste blanche stricte des routes TMDB** : seules les routes `GET` en lecture utilisées par Pellicule (`/3/movie/...`, `/3/tv/...`, `/3/search/...`, `/3/person/...`, `/3/genre/...`) sont autorisées.
3. **CORS & contrôle d'origine** : seules les origines listées dans `ALLOWED_ORIGINS` (`http://localhost:4200`, `https://localhost` pour Capacitor Android, etc.) sont acceptées.
4. **Rate limiting + Ban progressif par IP (`IpGuard` SQLite Durable Object)** :
   - Rafale max : **45 requêtes / 10 s** par IP.
   - Soutenu max : **180 requêtes / 60 s** par IP.
   - Plafond global Worker : **600 requêtes / 60 s** (`TMDB_GLOBAL_LIMITER`).
   - Sanctions progressives en cas d'abus :
     - 1ʳᵉ infraction : `429` + blocage **1 minute**
     - 2ᵉ infraction : `403` + ban **15 minutes**
     - 3ᵉ infraction et + : `403` + ban **24 heures**
5. **Cache Edge (`caches.default` + `Cache-Control`)** : 24 h pour les genres, 30 min pour populaires/en salle, 1 h pour les fiches et crédits, 5 min pour la recherche.

## Déploiement sur Cloudflare

Depuis le dossier `worker/` :

```bash
cd worker

# 1. Authentification Cloudflare (ouvre le navigateur)
npx wrangler login

# 2. Enregistrer votre nouveau Read Access Token TMDB v4 en secret serveur
npx wrangler secret put TMDB_READ_ACCESS_TOKEN

# 3. Déployer le Worker sur https://pellicule.corentin-chiodo.workers.dev
npx wrangler deploy
```

## Développement local (optionnel)

Créez un fichier `worker/.dev.vars` (déjà ignoré par Git) :

```env
TMDB_READ_ACCESS_TOKEN=votre_nouveau_token_tmdb_v4
```

Puis lancez :

```bash
cd worker
npx wrangler dev
```

## Vérification rapide

```bash
# Healthcheck
curl -i https://pellicule.corentin-chiodo.workers.dev/health

# Appel TMDB via le proxy avec Origin autorisé
curl -i -H "Origin: http://localhost:4200" \
  "https://pellicule.corentin-chiodo.workers.dev/3/genre/movie/list?language=fr"
```
