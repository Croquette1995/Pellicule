export interface MovieEntity {
    id?: string;
    tmdbId: number;
    title: string;
    poster_path: string | null;
    release_date: string;
    overview: string;
    votes: number;
    // On stocke les IDs (numbers) pour matcher l'index *genreIds de Dexie
    genreIds: number[];
    runtime?: number;
    directors?: string[];
    originalLanguage?: string;
}
