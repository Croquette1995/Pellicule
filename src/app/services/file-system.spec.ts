import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

const { mockFilesystem } = vi.hoisted(() => ({
  mockFilesystem: {
    checkPermissions: vi.fn(),
    requestPermissions: vi.fn(),
    readdir: vi.fn(),
    writeFile: vi.fn(),
  },
}));

vi.mock('@capacitor/filesystem', () => ({
  Directory: { Documents: 'DOCUMENTS' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: mockFilesystem,
}));

import { FileSystemService } from './file-system';
import { PlatformService } from '@services/platform';
import { ToastService } from '@services/toast.service';

describe('FileSystemService', () => {
  let service: FileSystemService;
  let mockPlatform: {
    platform: string;
    isNative: boolean;
    isIos: boolean;
    isAndroid: boolean;
  };
  let toastShowSpy: ReturnType<typeof vi.spyOn>;

  let originalShowDirectoryPicker: unknown;
  let originalShowOpenFilePicker: unknown;
  let originalShowSaveFilePicker: unknown;
  let originalCreateObjectURL: typeof URL.createObjectURL;
  let originalRevokeObjectURL: typeof URL.revokeObjectURL;

  beforeEach(() => {
    originalShowDirectoryPicker = (window as unknown as Record<string, unknown>)[
      'showDirectoryPicker'
    ];
    originalShowOpenFilePicker = (window as unknown as Record<string, unknown>)[
      'showOpenFilePicker'
    ];
    originalShowSaveFilePicker = (window as unknown as Record<string, unknown>)[
      'showSaveFilePicker'
    ];
    originalCreateObjectURL = URL.createObjectURL;
    originalRevokeObjectURL = URL.revokeObjectURL;

    mockPlatform = {
      platform: 'web',
      isNative: false,
      isIos: false,
      isAndroid: false,
    };

    mockFilesystem.checkPermissions.mockReset();
    mockFilesystem.requestPermissions.mockReset();
    mockFilesystem.readdir.mockReset();
    mockFilesystem.writeFile.mockReset();

    TestBed.configureTestingModule({
      providers: [{ provide: PlatformService, useValue: mockPlatform }],
    });

    service = TestBed.inject(FileSystemService);
    const toast = TestBed.inject(ToastService);
    toastShowSpy = vi.spyOn(toast, 'show');
  });

  afterEach(() => {
    const win = window as unknown as Record<string, unknown>;
    if (originalShowDirectoryPicker === undefined) {
      delete win['showDirectoryPicker'];
    } else {
      win['showDirectoryPicker'] = originalShowDirectoryPicker;
    }

    if (originalShowOpenFilePicker === undefined) {
      delete win['showOpenFilePicker'];
    } else {
      win['showOpenFilePicker'] = originalShowOpenFilePicker;
    }

    if (originalShowSaveFilePicker === undefined) {
      delete win['showSaveFilePicker'];
    } else {
      win['showSaveFilePicker'] = originalShowSaveFilePicker;
    }

    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    vi.restoreAllMocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('openDirectoryPicker', () => {
    it('uses showDirectoryPicker on Chromium Desktop, recurses, and filters non-video files', async () => {
      const makeFileHandle = (name: string) => ({
        kind: 'file',
        getFile: vi.fn().mockResolvedValue({ name }),
      });

      const subDirHandle = {
        kind: 'directory',
        entries: async function* () {
          yield ['Parasite.2019.mp4', makeFileHandle('Parasite.2019.mp4')];
          yield ['Parasite.2019.srt', makeFileHandle('Parasite.2019.srt')];
        },
      };

      const rootHandle = {
        kind: 'directory',
        entries: async function* () {
          yield ['Inception.2010.mkv', makeFileHandle('Inception.2010.mkv')];
          yield ['movie.nfo', makeFileHandle('movie.nfo')];
          yield ['poster.jpg', makeFileHandle('poster.jpg')];
          yield ['.DS_Store', makeFileHandle('.DS_Store')];
          yield ['Subfolder', subDirHandle];
        },
      };

      (window as unknown as Record<string, unknown>)['showDirectoryPicker'] = vi
        .fn()
        .mockResolvedValue(rootHandle);

      const files = await service.openDirectoryPicker();
      expect(files).toEqual(['Inception.2010.mkv', 'Parasite.2019.mp4']);
    });

    it('returns empty array cleanly when user cancels showDirectoryPicker (AbortError)', async () => {
      const abortErr = new DOMException('Aborted', 'AbortError');
      (window as unknown as Record<string, unknown>)['showDirectoryPicker'] = vi
        .fn()
        .mockRejectedValue(abortErr);

      await expect(service.openDirectoryPicker()).resolves.toEqual([]);
    });

    it('falls back to <input type="file" webkitdirectory> on Firefox/Safari and filters non-videos', async () => {
      delete (window as unknown as Record<string, unknown>)['showDirectoryPicker'];

      const clickSpy = vi
        .spyOn(HTMLInputElement.prototype, 'click')
        .mockImplementation(function (this: HTMLInputElement) {
          Object.defineProperty(this, 'files', {
            value: [
              new File([''], 'Dune.2021.mkv'),
              new File([''], 'Dune.2021.srt'),
              new File([''], 'cover.jpg'),
              new File([''], 'Clip.mov'),
            ],
            configurable: true,
          });
          this.dispatchEvent(new Event('change'));
        });

      const files = await service.openDirectoryPicker();
      expect(clickSpy).toHaveBeenCalled();
      expect(files).toEqual(['Dune.2021.mkv', 'Clip.mov']);
    });

    it('uses @capacitor/filesystem on native Android when permission is granted', async () => {
      mockPlatform.platform = 'android';
      mockPlatform.isNative = true;
      mockPlatform.isAndroid = true;

      mockFilesystem.checkPermissions.mockResolvedValue({ publicStorage: 'prompt' });
      mockFilesystem.requestPermissions.mockResolvedValue({ publicStorage: 'granted' });
      mockFilesystem.readdir.mockResolvedValue({
        files: [
          { name: 'Blade.Runner.2049.2017.mkv', type: 'file', size: 100, mtime: 0, uri: '' },
          { name: 'notes.nfo', type: 'file', size: 10, mtime: 0, uri: '' },
        ],
      });

      const files = await service.openDirectoryPicker();
      expect(mockFilesystem.checkPermissions).toHaveBeenCalled();
      expect(mockFilesystem.requestPermissions).toHaveBeenCalled();
      expect(mockFilesystem.readdir).toHaveBeenCalledWith({
        path: '',
        directory: 'DOCUMENTS',
      });
      expect(files).toEqual(['Blade.Runner.2049.2017.mkv']);
    });

    it('shows warning toast and falls back to file input on native when storage permission is denied', async () => {
      mockPlatform.platform = 'android';
      mockPlatform.isNative = true;
      mockPlatform.isAndroid = true;

      mockFilesystem.checkPermissions.mockResolvedValue({ publicStorage: 'denied' });
      mockFilesystem.requestPermissions.mockResolvedValue({ publicStorage: 'denied' });

      vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (
        this: HTMLInputElement
      ) {
        Object.defineProperty(this, 'files', {
          value: [new File([''], 'Picked.mp4')],
          configurable: true,
        });
        this.dispatchEvent(new Event('change'));
      });

      const files = await service.openDirectoryPicker();
      expect(toastShowSpy).toHaveBeenCalledWith(
        'Permission stockage requise',
        expect.any(String),
        'ARCHIVAGE',
        'warning'
      );
      expect(files).toEqual(['Picked.mp4']);
    });
  });

  describe('openFilePicker', () => {
    it('falls back to <input type="file" accept=".json,application/json"> when showOpenFilePicker is unavailable', async () => {
      delete (window as unknown as Record<string, unknown>)['showOpenFilePicker'];

      vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (
        this: HTMLInputElement
      ) {
        const fakeFile = {
          name: 'liste_films.json',
          text: vi.fn().mockResolvedValue('["Matrix.1999.mkv", "Dune.2021.mp4"]'),
        } as unknown as File;

        Object.defineProperty(this, 'files', {
          value: [fakeFile],
          configurable: true,
        });
        this.dispatchEvent(new Event('change'));
      });

      const result = await service.openFilePicker();
      expect(result).toEqual(['Matrix.1999.mkv', 'Dune.2021.mp4']);
    });

    it('returns empty array on AbortError in showOpenFilePicker', async () => {
      (window as unknown as Record<string, unknown>)['showOpenFilePicker'] = vi
        .fn()
        .mockRejectedValue(new DOMException('Cancelled', 'AbortError'));

      await expect(service.openFilePicker()).resolves.toEqual([]);
    });
  });

  describe('saveFile', () => {
    it('falls back to Blob + createObjectURL + <a download="liste_films.json"> when showSaveFilePicker is unavailable', async () => {
      delete (window as unknown as Record<string, unknown>)['showSaveFilePicker'];

      URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
      URL.revokeObjectURL = vi.fn();
      const anchorClickSpy = vi
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(() => {});

      await service.saveFile(['Film1.mkv', 'Film2.mp4']);

      expect(URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
      expect(anchorClickSpy).toHaveBeenCalled();
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });

    it('handles AbortError cleanly in showSaveFilePicker', async () => {
      (window as unknown as Record<string, unknown>)['showSaveFilePicker'] = vi
        .fn()
        .mockRejectedValue(new DOMException('Cancelled', 'AbortError'));

      await expect(service.saveFile(['Film1.mkv'])).resolves.toBeUndefined();
    });

    it('writes to Documents/liste_films.json via @capacitor/filesystem on native Android', async () => {
      mockPlatform.platform = 'android';
      mockPlatform.isNative = true;
      mockPlatform.isAndroid = true;

      mockFilesystem.checkPermissions.mockResolvedValue({ publicStorage: 'granted' });
      mockFilesystem.writeFile.mockResolvedValue({ uri: 'file:///Documents/liste_films.json' });

      await service.saveFile(['Film1.mkv']);

      expect(mockFilesystem.writeFile).toHaveBeenCalledWith({
        path: 'liste_films.json',
        data: JSON.stringify(['Film1.mkv'], null, 2),
        directory: 'DOCUMENTS',
        encoding: 'utf8',
      });
      expect(toastShowSpy).toHaveBeenCalledWith(
        'Export enregistré',
        expect.stringContaining('liste_films.json'),
        'ARCHIVAGE'
      );
    });
  });
});
