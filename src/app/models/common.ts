// ============ GENRE ============
export interface Genre {
  id: number;
  name: string;
}

// ============ COLLECTION ============
export interface Collection {
  id: number;
  name: string;
  poster_path: string | null;
  backdrop_path: string | null;
}

// ============ PRODUCTION COMPANY ============
export interface ProductionCompany {
  id: number;
  logo_path: string | null;
  name: string;
  origin_country: string;
}

// ============ PRODUCTION COUNTRY ============
export interface ProductionCountry {
  iso_3166_1: string;
  name: string;
}

// ============ SPOKEN LANGUAGE ============
export interface SpokenLanguage {
  english_name: string;
  iso_639_1: string;
  name: string;
}

export interface Keywords {
  id: number;
  keywords: Keyword[];
}

export interface Keyword {
  id: number;
  name: string;
}