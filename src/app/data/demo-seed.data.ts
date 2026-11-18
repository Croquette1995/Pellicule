import { Genre } from '@models/common';
import { Movie } from '@models/movie';
import { MovieEntity } from '@models/entities/movie.entity';
import { TvMetadata, TvWatchStatus } from '@models/entities/tv-metadata';
import { TvShowEntity } from '@models/entities/tv-show.entity';
import { UnresolvedMovieEntity } from '@models/entities/unresolved-movie.entity';
import { UserMetadata } from '@models/entities/user-metadata';

export interface DemoMovieSeed {
  movie: Omit<MovieEntity, 'id'>;
  metadata: Omit<UserMetadata, 'id' | 'addedAt'> & { addedDaysAgo: number };
}

export interface DemoTvSeed {
  tvShow: Omit<TvShowEntity, 'id'>;
  metadata: Omit<TvMetadata, 'id' | 'addedAt'> & { addedDaysAgo: number };
}

export const DEMO_GENRES: Genre[] = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Aventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comédie' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentaire' },
  { id: 18, name: 'Drame' },
  { id: 10751, name: 'Familial' },
  { id: 14, name: 'Fantastique' },
  { id: 36, name: 'Histoire' },
  { id: 27, name: 'Horreur' },
  { id: 10402, name: 'Musique' },
  { id: 9648, name: 'Mystère' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Science-Fiction' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'Guerre' },
  { id: 37, name: 'Western' },
  { id: 10759, name: 'Action & Aventure' },
  { id: 10765, name: 'Science-Fiction & Fantastique' },
  { id: 10768, name: 'Guerre & Politique' },
];

export const DEMO_MOVIES: DemoMovieSeed[] = [
  {
    movie: {
      tmdbId: 539,
      title: 'Psychose',
      poster_path: null,
      release_date: '1960-06-22',
      overview:
        'Marion Crane, jeune employée de bureau, détourne une importante somme d’argent et fuit sous une pluie battante jusqu’au motel isolé de Norman Bates.',
      votes: 8.4,
      genreIds: [27, 53, 9648],
      runtime: 109,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 539,
      isOwned: true,
      isWatched: true,
      personalRating: 9,
      filePath: 'Psycho.1960.1080p.BluRay.x264.mkv',
      addedDaysAgo: 45,
    },
  },
  {
    movie: {
      tmdbId: 62,
      title: '2001 : L’Odyssée de l’espace',
      poster_path: null,
      release_date: '1968-04-02',
      overview:
        'À l’aube de l’humanité puis en 2001, un mystérieux monolithe noir guide l’évolution humaine jusqu’à une mission vers Jupiter menée par le supercalculateur HAL 9000.',
      votes: 8.1,
      genreIds: [878, 9648, 12],
      runtime: 149,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 62,
      isOwned: true,
      isWatched: true,
      personalRating: 10,
      filePath: '2001.A.Space.Odyssey.1968.2160p.UHD.BluRay.mkv',
      addedDaysAgo: 42,
    },
  },
  {
    movie: {
      tmdbId: 238,
      title: 'Le Parrain',
      poster_path: null,
      release_date: '1972-03-14',
      overview:
        'En 1945, à New York, les Corleone forment l’une des cinq familles de la mafia. Don Vito prépare difficilement sa succession au sein de l’empire familial.',
      votes: 8.7,
      genreIds: [18, 80],
      runtime: 175,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 238,
      isOwned: true,
      isWatched: true,
      personalRating: 9.5,
      filePath: 'The.Godfather.1972.Remastered.4K.mkv',
      addedDaysAgo: 39,
    },
  },
  {
    movie: {
      tmdbId: 694,
      title: 'Shining',
      poster_path: null,
      release_date: '1980-05-23',
      overview:
        'Jack Torrance accepte un poste de gardien d’hiver à l’hôtel Overlook, isolé dans les montagnes du Colorado, avec sa femme Wendy et son fils Danny.',
      votes: 8.2,
      genreIds: [27, 53],
      runtime: 144,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 694,
      isOwned: true,
      isWatched: true,
      personalRating: 9,
      filePath: 'The.Shining.1980.1080p.BluRay.mkv',
      addedDaysAgo: 35,
    },
  },
  {
    movie: {
      tmdbId: 78,
      title: 'Blade Runner',
      poster_path: null,
      release_date: '1982-06-25',
      overview:
        'Dans un Los Angeles crépusculaire de 2019, l’ancien policier Rick Deckard est chargé de traquer quatre réplicants revenus illégalement sur Terre.',
      votes: 7.9,
      genreIds: [878, 18, 53],
      runtime: 117,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 78,
      isOwned: true,
      isWatched: true,
      personalRating: 9.5,
      filePath: 'Blade.Runner.1982.Final.Cut.2160p.mkv',
      addedDaysAgo: 33,
    },
  },
  {
    movie: {
      tmdbId: 278,
      title: 'Les Évadés',
      poster_path: null,
      release_date: '1994-09-23',
      overview:
        'Condamné à tort au pénitencier de Shawshank, Andy Dufresne tisse au fil des décennies une amitié indéfectible avec Red.',
      votes: 8.7,
      genreIds: [18, 80],
      runtime: 142,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 278,
      isOwned: false,
      isWatched: true,
      personalRating: 9,
      addedDaysAgo: 31,
    },
  },
  {
    movie: {
      tmdbId: 680,
      title: 'Pulp Fiction',
      poster_path: null,
      release_date: '1994-09-10',
      overview:
        'L’odyssée sanglante et burlesque de petits malfrats dans la jungle d’Hollywood, entre deux tueurs philosophes, un boxeur et la femme d’un parrain.',
      votes: 8.5,
      genreIds: [53, 80],
      runtime: 154,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 680,
      isOwned: true,
      isWatched: true,
      personalRating: 9,
      filePath: 'Pulp.Fiction.1994.1080p.BluRay.mkv',
      addedDaysAgo: 28,
    },
  },
  {
    movie: {
      tmdbId: 550,
      title: 'Fight Club',
      poster_path: null,
      release_date: '1999-10-15',
      overview:
        'Un employé insomniaque et un vendeur de savon charismatique fondent un club de combat clandestin qui échappe rapidement à tout contrôle.',
      votes: 8.4,
      genreIds: [18],
      runtime: 139,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 550,
      isOwned: true,
      isWatched: true,
      personalRating: 8.5,
      filePath: 'Fight.Club.1999.1080p.BluRay.mkv',
      addedDaysAgo: 26,
    },
  },
  {
    movie: {
      tmdbId: 129,
      title: 'Le Voyage de Chihiro',
      poster_path: null,
      release_date: '2001-07-20',
      overview:
        'Égarée dans un monde peuplé d’esprits et de divinités, la jeune Chihiro doit travailler dans un établissement de bains pour libérer ses parents.',
      votes: 8.5,
      genreIds: [16, 10751, 14],
      runtime: 125,
      originalLanguage: 'ja',
    },
    metadata: {
      tmdbId: 129,
      isOwned: true,
      isWatched: true,
      personalRating: 10,
      filePath: 'Spirited.Away.2001.1080p.VOSTFR.mkv',
      addedDaysAgo: 24,
    },
  },
  {
    movie: {
      tmdbId: 194,
      title: 'Le Fabuleux Destin d’Amélie Poulain',
      poster_path: null,
      release_date: '2001-04-25',
      overview:
        'À Montmartre, Amélie décide d’intervenir discrètement dans la vie des gens qui l’entourent pour semer le bonheur autour d’elle.',
      votes: 7.9,
      genreIds: [35, 10749],
      runtime: 122,
      originalLanguage: 'fr',
    },
    metadata: {
      tmdbId: 194,
      isOwned: true,
      isWatched: false,
      personalRating: null,
      filePath: 'Amelie.Poulain.2001.1080p.BluRay.mkv',
      addedDaysAgo: 21,
    },
  },
  {
    movie: {
      tmdbId: 155,
      title: 'The Dark Knight : Le Chevalier noir',
      poster_path: null,
      release_date: '2008-07-16',
      overview:
        'Avec l’aide du procureur Harvey Dent et du lieutenant Gordon, Batman affronte le chaos méthodique orchestré par le Joker à Gotham City.',
      votes: 8.5,
      genreIds: [18, 28, 80, 53],
      runtime: 152,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 155,
      isOwned: true,
      isWatched: true,
      personalRating: 9,
      filePath: 'The.Dark.Knight.2008.2160p.IMAX.mkv',
      addedDaysAgo: 19,
    },
  },
  {
    movie: {
      tmdbId: 27205,
      title: 'Inception',
      poster_path: null,
      release_date: '2010-07-15',
      overview:
        'Dom Cobb est un voleur expérimenté dans l’art périlleux de l’extraction : dérober des secrets enfouis au cœur du subconscient pendant le rêve.',
      votes: 8.4,
      genreIds: [28, 878, 12],
      runtime: 148,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 27205,
      isOwned: true,
      isWatched: true,
      personalRating: 8.5,
      filePath: 'Inception.2010.1080p.BluRay.mkv',
      addedDaysAgo: 17,
    },
  },
  {
    movie: {
      tmdbId: 77338,
      title: 'Intouchables',
      poster_path: null,
      release_date: '2011-11-02',
      overview:
        'À la suite d’un accident de parapente, Philippe, riche aristocrate tétraplégique, engage Driss comme auxiliaire de vie.',
      votes: 8.3,
      genreIds: [18, 35],
      runtime: 112,
      originalLanguage: 'fr',
    },
    metadata: {
      tmdbId: 77338,
      isOwned: false,
      isWatched: true,
      personalRating: 8,
      addedDaysAgo: 15,
    },
  },
  {
    movie: {
      tmdbId: 157336,
      title: 'Interstellar',
      poster_path: null,
      release_date: '2014-11-05',
      overview:
        'Alors que la Terre devient inhabitable, un groupe d’explorateurs franchit un trou de ver près de Saturne pour trouver un nouveau foyer à l’humanité.',
      votes: 8.4,
      genreIds: [12, 18, 878],
      runtime: 169,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 157336,
      isOwned: true,
      isWatched: true,
      personalRating: 9.5,
      filePath: 'Interstellar.2014.2160p.UHD.BluRay.mkv',
      addedDaysAgo: 13,
    },
  },
  {
    movie: {
      tmdbId: 329865,
      title: 'Premier Contact',
      poster_path: null,
      release_date: '2016-11-10',
      overview:
        'Lorsque de mystérieux vaisseaux extraterrestres se posent à travers le monde, la linguiste Louise Banks est recrutée pour déchiffrer leur langage.',
      votes: 7.6,
      genreIds: [18, 878, 9648],
      runtime: 116,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 329865,
      isOwned: true,
      isWatched: false,
      personalRating: null,
      filePath: 'Arrival.2016.1080p.BluRay.mkv',
      addedDaysAgo: 11,
    },
  },
  {
    movie: {
      tmdbId: 372058,
      title: 'Your Name.',
      poster_path: null,
      release_date: '2016-08-26',
      overview:
        'Mitsuha, lycéenne à la campagne, et Taki, lycéen à Tokyo, découvrent qu’ils échangent mystérieusement leurs corps durant leur sommeil.',
      votes: 8.5,
      genreIds: [16, 10749, 18],
      runtime: 106,
      originalLanguage: 'ja',
    },
    metadata: {
      tmdbId: 372058,
      isOwned: false,
      isWatched: false,
      personalRating: null,
      addedDaysAgo: 9,
    },
  },
  {
    movie: {
      tmdbId: 335984,
      title: 'Blade Runner 2049',
      poster_path: null,
      release_date: '2017-10-04',
      overview:
        'L’officier K, un Blade Runner du LAPD, met au jour un secret enfoui depuis trente ans et part sur les traces de Rick Deckard.',
      votes: 7.6,
      genreIds: [878, 18],
      runtime: 164,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 335984,
      isOwned: true,
      isWatched: true,
      personalRating: 9,
      filePath: 'Blade.Runner.2049.2017.2160p.HDR.mkv',
      addedDaysAgo: 8,
    },
  },
  {
    movie: {
      tmdbId: 496243,
      title: 'Parasite',
      poster_path: null,
      release_date: '2019-05-30',
      overview:
        'Toute la famille de Ki-taek est au chômage jusqu’au jour où son fils intègre la demeure bourgeoise de la famille Park.',
      votes: 8.5,
      genreIds: [35, 53, 18],
      runtime: 132,
      originalLanguage: 'ko',
    },
    metadata: {
      tmdbId: 496243,
      isOwned: true,
      isWatched: true,
      personalRating: 9.5,
      filePath: 'Parasite.2019.VOSTFR.1080p.BluRay.mkv',
      addedDaysAgo: 6,
    },
  },
  {
    movie: {
      tmdbId: 438631,
      title: 'Dune',
      poster_path: null,
      release_date: '2021-09-15',
      overview:
        'Paul Atréides, jeune homme brillant promis à un destin hors du commun, doit se rendre sur la planète la plus dangereuse de l’univers : Arrakis.',
      votes: 7.8,
      genreIds: [878, 12],
      runtime: 155,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 438631,
      isOwned: true,
      isWatched: true,
      personalRating: 8.5,
      filePath: 'Dune.2021.2160p.UHD.BluRay.mkv',
      addedDaysAgo: 5,
    },
  },
  {
    movie: {
      tmdbId: 545611,
      title: 'Everything Everywhere All at Once',
      poster_path: null,
      release_date: '2022-03-24',
      overview:
        'Evelyn Wang, propriétaire d’une laverie au bord du gouffre, se retrouve projetée à travers le multivers pour sauver la réalité.',
      votes: 7.8,
      genreIds: [28, 12, 878],
      runtime: 139,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 545611,
      isOwned: false,
      isWatched: false,
      personalRating: null,
      addedDaysAgo: 4,
    },
  },
  {
    movie: {
      tmdbId: 693134,
      title: 'Dune : Deuxième Partie',
      poster_path: null,
      release_date: '2024-02-27',
      overview:
        'Paul Atréides s’unit à Chani et aux Fremen pour mener la révolte contre les conspirateurs qui ont détruit sa famille.',
      votes: 8.2,
      genreIds: [878, 12],
      runtime: 166,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 693134,
      isOwned: true,
      isWatched: false,
      personalRating: null,
      filePath: 'Dune.Part.Two.2024.2160p.BluRay.mkv',
      addedDaysAgo: 2,
    },
  },
  {
    movie: {
      tmdbId: 120467,
      title: 'The Grand Budapest Hotel',
      poster_path: null,
      release_date: '2014-02-26',
      overview:
        'Les aventures rocambolesques de Gustave H., concierge légendaire d’un grand hôtel européen de l’entre-deux-guerres, et de son jeune protégé Zero.',
      votes: 8.1,
      genreIds: [35, 18],
      runtime: 100,
      originalLanguage: 'en',
    },
    metadata: {
      tmdbId: 120467,
      isOwned: false,
      isWatched: false,
      personalRating: null,
      addedDaysAgo: 1,
    },
  },
];

export const DEMO_TV_SHOWS: DemoTvSeed[] = [
  {
    tvShow: {
      tmdbId: 1396,
      name: 'Breaking Bad',
      poster_path: null,
      first_air_date: '2008-01-20',
      overview:
        'Walter White, professeur de chimie surqualifié et atteint d’un cancer incurable, s’associe à un ancien élève pour fabriquer de la méthamphétamine.',
      votes: 8.9,
      genreIds: [18, 80],
      numberOfSeasons: 5,
      numberOfEpisodes: 62,
    },
    metadata: {
      tmdbId: 1396,
      isOwned: true,
      status: 'completed' as TvWatchStatus,
      watchedEpisodes: ['S01E01', 'S01E02', 'S05E14', 'S05E16'],
      personalRating: 10,
      addedDaysAgo: 20,
    },
  },
  {
    tvShow: {
      tmdbId: 95396,
      name: 'Severance',
      poster_path: null,
      first_air_date: '2022-02-17',
      overview:
        'Chez Lumon Industries, les employés subissent une dissociation chirurgicale séparant totalement leurs souvenirs professionnels de leur vie privée.',
      votes: 8.4,
      genreIds: [18, 9648, 10765],
      numberOfSeasons: 2,
      numberOfEpisodes: 19,
    },
    metadata: {
      tmdbId: 95396,
      isOwned: false,
      status: 'watching' as TvWatchStatus,
      watchedEpisodes: ['S01E01', 'S01E02', 'S01E03'],
      personalRating: 9,
      addedDaysAgo: 7,
    },
  },
  {
    tvShow: {
      tmdbId: 60574,
      name: 'Peaky Blinders',
      poster_path: null,
      first_air_date: '2013-09-12',
      overview:
        'Dans le Birmingham d’après-guerre, la famille Shelby règne sur les paris clandestins sous l’impulsion de l’ambitieux Tommy Shelby.',
      votes: 8.5,
      genreIds: [18, 80],
      numberOfSeasons: 6,
      numberOfEpisodes: 36,
    },
    metadata: {
      tmdbId: 60574,
      isOwned: true,
      status: 'to_watch' as TvWatchStatus,
      watchedEpisodes: [],
      personalRating: null,
      addedDaysAgo: 3,
    },
  },
];

function createSuggestionStub(
  id: number,
  title: string,
  original_title: string,
  release_date: string,
  overview: string,
  genre_ids: number[],
  vote_average: number
): Movie {
  return {
    adult: false,
    backdrop_path: null,
    genre_ids,
    id,
    original_language: 'en',
    original_title,
    overview,
    popularity: 50,
    poster_path: null,
    release_date,
    title,
    video: false,
    vote_average,
    vote_count: 1000,
  };
}

export const DEMO_UNRESOLVED_MOVIES: Omit<UnresolvedMovieEntity, 'id'>[] = [
  {
    filename: 'Solaris.Remastered.Criterion.1080p.mkv',
    title: 'Solaris',
    year: null,
    suggestions: [
      createSuggestionStub(
        593,
        'Solaris',
        'Солярис',
        '1972-03-20',
        'Le psychologue Kris Kelvin est envoyé en mission sur la station spatiale en orbite autour de la planète Solaris.',
        [18, 878, 9648],
        7.8
      ),
      createSuggestionStub(
        2103,
        'Solaris',
        'Solaris',
        '2002-11-27',
        'Un psychologue troublé est dépêché pour enquêter sur le comportement étrange de l’équipage d’une station spatiale.',
        [18, 878, 9648, 10749],
        6.0
      ),
    ],
  },
  {
    filename: 'Suspiria.Directors.Cut.2160p.UHD.mkv',
    title: 'Suspiria',
    year: null,
    suggestions: [
      createSuggestionStub(
        11906,
        'Suspiria',
        'Suspiria',
        '1977-02-01',
        'Une jeune danseuse américaine intègre une prestigieuse académie de ballet en Allemagne, théâtre de meurtres occultes.',
        [27, 9648],
        7.5
      ),
      createSuggestionStub(
        399057,
        'Suspiria',
        'Suspiria',
        '2018-10-11',
        'À Berlin en 1977, Susie Bannion rejoint une troupe de danse contemporaine dirigée par une mystérieuse chorégraphe.',
        [27, 9648, 53],
        7.0
      ),
    ],
  },
  {
    filename: 'Dune.Archive.Edition.1080p.BluRay.mkv',
    title: 'Dune',
    year: null,
    suggestions: [
      createSuggestionStub(
        841,
        'Dune',
        'Dune',
        '1984-12-14',
        'Adaptation de David Lynch du roman de Frank Herbert sur la lutte pour l’épice sur la planète Arrakis.',
        [28, 878, 12],
        6.2
      ),
      createSuggestionStub(
        438631,
        'Dune',
        'Dune',
        '2021-09-15',
        'Paul Atréides doit se rendre sur Arrakis pour assurer l’avenir de sa famille et de son peuple.',
        [878, 12],
        7.8
      ),
    ],
  },
];

/**
 * Liste fictive de fichiers pour démontrer `MovieService.syncLocalLibrary` en 1 clic.
 * Les 2 derniers comportent volontairement une année introuvable pour alimenter "À identifier".
 */
export const DEMO_SCAN_FILENAMES: string[] = [
  'Chinatown.1974.1080p.BluRay.x264.mkv',
  'Mulholland.Drive.2001.Remastered.1080p.mkv',
  'Akira.1988.2160p.UHD.BluRay.mkv',
  'Mad.Max.Fury.Road.2015.4K.HDR.mkv',
  'Whiplash.2014.BluRay.1080p.mkv',
  'Her.2013.WEB-DL.1080p.mkv',
  'Memories.of.Murder.2003.VOSTFR.1080p.mkv',
  'Oldboy.2003.1080p.BluRay.mkv',
  'Les.Tontons.Flingueurs.1963.1080p.mkv',
  'Seven.1995.1080p.BluRay.x265.mkv',
  'Blade.Runner.2099.Directors.Cut.1080p.mkv',
  'Solaris.2098.Criterion.1080p.BluRay.mkv',
];
