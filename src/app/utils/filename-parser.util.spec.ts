import { isVideoFilename, parseMediaFilename } from './filename-parser.util';

describe('filename-parser.util', () => {
  describe('isVideoFilename', () => {
    it('accepts supported video extensions case-insensitively', () => {
      expect(isVideoFilename('Inception.mkv')).toBe(true);
      expect(isVideoFilename('Matrix.MP4')).toBe(true);
      expect(isVideoFilename('Movie.avi')).toBe(true);
      expect(isVideoFilename('Clip.mov')).toBe(true);
      expect(isVideoFilename('Film.m4v')).toBe(true);
      expect(isVideoFilename('Stream.webm')).toBe(true);
      expect(isVideoFilename('Broadcast.ts')).toBe(true);
      expect(isVideoFilename('folder/sub/Film.mkv')).toBe(true);
    });

    it('rejects subtitles, metadata, images, and dotfiles', () => {
      expect(isVideoFilename('Inception.srt')).toBe(false);
      expect(isVideoFilename('movie.nfo')).toBe(false);
      expect(isVideoFilename('poster.jpg')).toBe(false);
      expect(isVideoFilename('fanart.png')).toBe(false);
      expect(isVideoFilename('.DS_Store')).toBe(false);
      expect(isVideoFilename('.mkv')).toBe(false);
      expect(isVideoFilename('')).toBe(false);
    });
  });

  describe('parseMediaFilename', () => {
    it('parses scene UHD BluRay filename while preserving year in title (Blade Runner 2049)', () => {
      expect(
        parseMediaFilename('Blade.Runner.2049.2017.2160p.UHD.BluRay.x265.mkv')
      ).toEqual({
        title: 'Blade Runner 2049',
        year: '2017',
      });
    });

    it('parses underscore-separated filename with parenthesized year', () => {
      expect(parseMediaFilename('In_The_Mood_For_Love_(2000).avi')).toEqual({
        title: 'In The Mood For Love',
        year: '2000',
      });
    });

    it('parses standard space-separated filename with parenthesized year', () => {
      expect(parseMediaFilename('Dune Part Two (2024).mp4')).toEqual({
        title: 'Dune Part Two',
        year: '2024',
      });
    });

    it('preserves leading year in title when followed by release year', () => {
      expect(
        parseMediaFilename('2001.A.Space.Odyssey.1968.1080p.BluRay.x264.mkv')
      ).toEqual({
        title: '2001 A Space Odyssey',
        year: '1968',
      });
    });

    it('parses numeric-only title followed by release year and WEB-DL/H.264 tags', () => {
      expect(
        parseMediaFilename('1917.2019.WEB-DL.H.264.MULTI.mkv')
      ).toEqual({
        title: '1917',
        year: '2019',
      });
    });

    it('does not mistake a standalone leading year title for a release year', () => {
      expect(parseMediaFilename('1917.mkv')).toEqual({
        title: '1917',
        year: null,
      });
    });

    it('parses filename with bracketed resolution and language tags', () => {
      expect(parseMediaFilename('Parasite (2019) [1080p] [VOSTFR].mkv')).toEqual({
        title: 'Parasite',
        year: '2019',
      });
    });

    it('parses complex remastered HDR Atmos release filename', () => {
      expect(
        parseMediaFilename(
          'The.Matrix.1999.REMASTERED.2160p.UHD.BluRay.x265.10bit.HDR.DTS-HD.MA.5.1-GROUP.mkv'
        )
      ).toEqual({
        title: 'The Matrix',
        year: '1999',
      });
    });

    it('preserves hyphenated words in title and handles .mov extension', () => {
      expect(
        parseMediaFilename('Spider-Man.No.Way.Home.2021.1080p.WEB-DL.mov')
      ).toEqual({
        title: 'Spider-Man No Way Home',
        year: '2021',
      });
    });

    it('handles French release tags and .m4v extension', () => {
      expect(
        parseMediaFilename(
          'Le.Fabuleux.Destin.d.Amelie.Poulain.2001.TRUEFRENCH.BDRip.m4v'
        )
      ).toEqual({
        title: 'Le Fabuleux Destin d Amelie Poulain',
        year: '2001',
      });
    });

    it('handles filename without year and .webm extension', () => {
      expect(parseMediaFilename('Spirited_Away.webm')).toEqual({
        title: 'Spirited Away',
        year: null,
      });
    });

    it('handles directory paths and .ts extension', () => {
      expect(
        parseMediaFilename('/NAS/Films/Old.Classic.1954.HDTV.ts')
      ).toEqual({
        title: 'Old Classic',
        year: '1954',
      });
    });

    it('cuts before technical tags when no year is present', () => {
      expect(parseMediaFilename('Spirited.Away.VOSTFR.1080p.HEVC.mkv')).toEqual({
        title: 'Spirited Away',
        year: null,
      });
    });
  });
});
