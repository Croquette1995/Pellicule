export const SUPPORTED_VIDEO_EXTENSIONS = [
  '.mkv',
  '.mp4',
  '.avi',
  '.mov',
  '.m4v',
  '.webm',
  '.ts',
] as const;

export interface ParsedMediaFilename {
  title: string;
  year: string | null;
}

const VIDEO_EXTENSION_REGEX = /\.(?:mkv|mp4|avi|mov|m4v|webm|ts)$/i;

const STRICT_TECH_TOKEN_REGEX =
  /^(?:2160p|1080p|720p|480p|576p|4k|uhd|fhd|bluray|blu-ray|bdrip|brrip|webrip|web-dl|webdl|hdrip|dvdrip|hdtv|remux|x264|x265|h264|h265|hevc|avc|xvid|divx|10bit|8bit|hdr|hdr10|hdr10\+|dts|dts-hd|truehd|atmos|ac3|aac|ddp\d*(?:_\d+)?|vostfr|subfrench|truefrench|vff|vfq|remastered|unrated|proper|repack|extended)(?:-[a-z0-9]+)?$/i;

const YEAR_TOKEN_REGEX = /^[\[(]?((?:19|20)\d{2})[\])]?$/;
const ENCLOSED_YEAR_REGEX = /^[\[(]((?:19|20)\d{2})[\])]$/;
const BRACKET_TAG_REGEX = /^\[.*\]$/;

/**
 * Vérifie si un nom de fichier possède une extension vidéo supportée.
 */
export function isVideoFilename(filename: string): boolean {
  const base = extractBasename(filename);
  if (!base) return false;
  const lower = base.toLowerCase();
  return SUPPORTED_VIDEO_EXTENSIONS.some(
    (ext) => lower.endsWith(ext) && lower.length > ext.length
  );
}

/**
 * Extrait le titre nettoyé et l'année éventuelle (1900–2099) depuis un nom de fichier vidéo
 * (formats standards et formats scène / NAS).
 */
export function parseMediaFilename(filename: string): ParsedMediaFilename {
  const base = extractBasename(filename);
  if (!base) {
    return { title: '', year: null };
  }

  const withoutExtension = base.replace(VIDEO_EXTENSION_REGEX, '');
  const protectedTokens = withoutExtension
    .replace(/\bH\.(26[45])\b/gi, 'H$1')
    .replace(/\b(WEB[-.]?DL|WEB[-.]?RIP|BLU[-.]?RAY|DTS[-.]?HD)\b/gi, (m) =>
      m.replace('.', '-')
    );

  const normalized = protectedTokens
    .replace(/[._]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) {
    return { title: base, year: null };
  }

  const tokens = normalized.split(' ').filter(Boolean);
  const strictTechIndex = findFirstStrictTechIndex(tokens);

  const searchLimit = strictTechIndex === -1 ? tokens.length : strictTechIndex;
  let detectedYear: string | null = null;
  let yearIndex = -1;

  for (let i = 0; i < searchLimit; i++) {
    const token = tokens[i];
    const enclosedMatch = token.match(ENCLOSED_YEAR_REGEX);
    if (enclosedMatch) {
      detectedYear = enclosedMatch[1];
      yearIndex = i;
      continue;
    }

    const bareMatch = token.match(YEAR_TOKEN_REGEX);
    if (bareMatch && i > 0) {
      detectedYear = bareMatch[1];
      yearIndex = i;
    }
  }

  let cutIndex = tokens.length;
  if (yearIndex !== -1 && strictTechIndex !== -1) {
    cutIndex = Math.min(yearIndex, strictTechIndex);
  } else if (yearIndex !== -1) {
    cutIndex = yearIndex;
  } else if (strictTechIndex !== -1) {
    cutIndex = strictTechIndex;
  }

  const titleTokens = tokens.slice(0, cutIndex);
  const rawTitle = (titleTokens.length > 0 ? titleTokens : tokens).join(' ');
  const cleanedTitle = rawTitle
    .replace(/^[-–—\s]+|[-–—\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    title: cleanedTitle || withoutExtension,
    year: detectedYear,
  };
}

function extractBasename(filename: string): string {
  return filename.split(/[/\\]/).pop()?.trim() ?? '';
}

function findFirstStrictTechIndex(tokens: string[]): number {
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (ENCLOSED_YEAR_REGEX.test(token)) {
      continue;
    }
    if (BRACKET_TAG_REGEX.test(token)) {
      return i;
    }
    const stripped = token.replace(/^[\[(]+|[\])]+$/g, '');
    if (STRICT_TECH_TOKEN_REGEX.test(stripped)) {
      return i;
    }
  }
  return -1;
}
