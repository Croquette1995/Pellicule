import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { PlatformService } from '@services/platform';
import { ToastService } from '@services/toast.service';
import {
  SUPPORTED_VIDEO_EXTENSIONS,
  isVideoFilename,
} from '../utils/filename-parser.util';

const VIDEO_ACCEPT = [...SUPPORTED_VIDEO_EXTENSIONS, 'video/*'].join(',');

interface InputPickerOptions {
  multiple?: boolean;
  webkitdirectory?: boolean;
  accept?: string;
}

@Injectable({
  providedIn: 'root',
})
export class FileSystemService {
  private readonly platform = inject(PlatformService);
  private readonly toast = inject(ToastService);
  private readonly document = inject(DOCUMENT);

  contents: string[] = [];

  async openFilePicker(): Promise<string[]> {
    if (!this.platform.isNative && this.supportsOpenFilePicker()) {
      try {
        const [fileHandle] = await (window as unknown as {
          showOpenFilePicker: (options?: unknown) => Promise<FileSystemFileHandle[]>;
        }).showOpenFilePicker({
          types: [
            {
              description: 'JSON Files',
              accept: { 'application/json': ['.json'] },
            },
          ],
        });
        const file = await fileHandle.getFile();
        return this.parseJsonFileContent(await file.text());
      } catch (err) {
        if (this.isAbortError(err)) {
          return [];
        }
        console.error('Erreur Picker:', err);
        return [];
      }
    }

    try {
      const files = await this.pickRawFilesWithInput({
        accept: '.json,application/json',
      });
      if (files.length === 0) {
        return [];
      }
      const content = await files[0].text();
      return this.parseJsonFileContent(content);
    } catch (err) {
      console.error('Erreur Picker JSON:', err);
      return [];
    }
  }

  async openDirectoryPicker(): Promise<string[]> {
    this.contents = [];

    if (this.platform.isNative) {
      this.contents = await this.openNativeVideoLibrary();
      return this.contents;
    }

    if (this.supportsDirectoryPicker()) {
      try {
        const directoryHandle: FileSystemDirectoryHandle =
          await window.showDirectoryPicker();
        const collected: string[] = [];
        await this.collectVideoFilesFromDirectory(directoryHandle, collected);
        this.contents = collected;
        return this.contents;
      } catch (err) {
        if (this.isAbortError(err)) {
          return [];
        }
        throw err;
      }
    }

    // Fallback Web universel (Firefox / Safari)
    const files = await this.pickRawFilesWithInput({
      webkitdirectory: true,
      multiple: true,
    });
    this.contents = files
      .map((file) => file.name)
      .filter((name) => isVideoFilename(name));
    return this.contents;
  }

  async saveFile(contents: string[]): Promise<void> {
    const jsonContents = JSON.stringify(contents, null, 2);

    if (this.platform.isNative) {
      await this.saveFileNative(jsonContents);
      return;
    }

    if (this.supportsSaveFilePicker()) {
      try {
        const fileHandle = await window.showSaveFilePicker({
          suggestedName: 'liste_films',
          types: [
            {
              description: 'Fichier json',
              accept: { 'application/json': ['.json'] },
            },
          ],
        });
        const writable = await fileHandle.createWritable();
        await writable.write(jsonContents);
        await writable.close();
        return;
      } catch (err) {
        if (this.isAbortError(err)) {
          return;
        }
        throw err;
      }
    }

    // Fallback Web universel (Firefox / Safari)
    this.downloadJsonBlob(jsonContents, 'liste_films.json');
  }

  private async openNativeVideoLibrary(): Promise<string[]> {
    const granted = await this.ensureNativeStoragePermission();
    if (granted) {
      try {
        const collected: string[] = [];
        await this.collectCapacitorDirectory(Directory.Documents, '', collected);
        if (collected.length > 0) {
          return collected;
        }
      } catch (err) {
        console.warn('Scan Capacitor Documents indisponible:', err);
      }
    } else {
      this.toast.show(
        'Permission stockage requise',
        'Autorisez le stockage ou sélectionnez vos vidéos manuellement.',
        'ARCHIVAGE',
        'warning'
      );
    }

    try {
      const files = await this.pickRawFilesWithInput({
        multiple: true,
        accept: VIDEO_ACCEPT,
      });
      return files
        .map((file) => file.name)
        .filter((name) => isVideoFilename(name));
    } catch {
      this.toast.show(
        'Sélection indisponible',
        'Impossible d’ouvrir le sélecteur de fichiers sur cet appareil.',
        'ARCHIVAGE',
        'error'
      );
      return [];
    }
  }

  private async saveFileNative(jsonContents: string): Promise<void> {
    const granted = await this.ensureNativeStoragePermission();
    if (!granted) {
      this.toast.show(
        'Permission refusée',
        "Impossible d'enregistrer liste_films.json sans accès au stockage.",
        'ARCHIVAGE',
        'error'
      );
      return;
    }

    try {
      await Filesystem.writeFile({
        path: 'liste_films.json',
        data: jsonContents,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
      });
      this.toast.show(
        'Export enregistré',
        'Liste exportée dans Documents/liste_films.json.',
        'ARCHIVAGE'
      );
    } catch (err) {
      console.error('Erreur écriture Capacitor Filesystem:', err);
      this.toast.show(
        'Erreur d’export',
        "Impossible d'écrire liste_films.json dans Documents.",
        'ARCHIVAGE',
        'error'
      );
    }
  }

  private async ensureNativeStoragePermission(): Promise<boolean> {
    try {
      const status = await Filesystem.checkPermissions();
      if (status.publicStorage === 'granted') {
        return true;
      }
      const requested = await Filesystem.requestPermissions();
      return requested.publicStorage === 'granted';
    } catch {
      return false;
    }
  }

  private async collectCapacitorDirectory(
    directory: Directory,
    path: string,
    target: string[]
  ): Promise<void> {
    const result = await Filesystem.readdir({ path, directory });
    for (const entry of result.files) {
      const entryPath = path ? `${path}/${entry.name}` : entry.name;
      if (entry.type === 'directory') {
        await this.collectCapacitorDirectory(directory, entryPath, target);
      } else if (entry.type === 'file' && isVideoFilename(entry.name)) {
        target.push(entry.name);
      }
    }
  }

  private async collectVideoFilesFromDirectory(
    directoryHandle: FileSystemDirectoryHandle,
    target: string[]
  ): Promise<void> {
    for await (const [name, handle] of directoryHandle.entries()) {
      if (handle.kind === 'file') {
        const fileHandle = handle as FileSystemFileHandle;
        const file = await fileHandle.getFile();
        if (isVideoFilename(file.name)) {
          target.push(file.name);
        }
      } else if (handle.kind === 'directory') {
        await this.collectVideoFilesFromDirectory(
          handle as FileSystemDirectoryHandle,
          target
        );
      } else if (isVideoFilename(name)) {
        target.push(name);
      }
    }
  }

  private pickRawFilesWithInput(options: InputPickerOptions): Promise<File[]> {
    return new Promise((resolve) => {
      const input = this.document.createElement('input');
      input.type = 'file';
      input.style.display = 'none';

      if (options.multiple) {
        input.multiple = true;
      }

      if (options.webkitdirectory) {
        if (typeof (input as Partial<HTMLInputElement>).webkitdirectory === 'boolean') {
          input.webkitdirectory = true;
        } else {
          input.multiple = true;
          input.accept = VIDEO_ACCEPT;
        }
      } else if (options.accept) {
        input.accept = options.accept;
      }

      let settled = false;
      let focusTimer: ReturnType<typeof setTimeout> | null = null;
      const defaultView = this.document.defaultView;

      const cleanup = () => {
        if (focusTimer !== null) {
          clearTimeout(focusTimer);
          focusTimer = null;
        }
        input.removeEventListener('change', onChange);
        input.removeEventListener('cancel', onCancel);
        defaultView?.removeEventListener('focus', onWindowFocus);
        input.remove();
      };

      const finish = (files: File[]) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(files);
      };

      const onChange = () => {
        finish(input.files ? Array.from(input.files) : []);
      };

      const onCancel = () => {
        finish([]);
      };

      const onWindowFocus = () => {
        if (focusTimer !== null) {
          clearTimeout(focusTimer);
        }
        focusTimer = setTimeout(() => {
          finish(input.files ? Array.from(input.files) : []);
        }, 300);
      };

      input.addEventListener('change', onChange, { once: true });
      input.addEventListener('cancel', onCancel, { once: true });
      defaultView?.addEventListener('focus', onWindowFocus, { once: true });

      this.document.body.appendChild(input);
      input.click();
    });
  }

  private downloadJsonBlob(jsonContents: string, filename: string): void {
    const blob = new Blob([jsonContents], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = this.document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    this.document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  private parseJsonFileContent(content: string): string[] {
    const parsed: unknown = JSON.parse(content);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === 'string');
  }

  private supportsDirectoryPicker(): boolean {
    return (
      typeof window !== 'undefined' &&
      'showDirectoryPicker' in window &&
      typeof window.showDirectoryPicker === 'function'
    );
  }

  private supportsOpenFilePicker(): boolean {
    return (
      typeof window !== 'undefined' &&
      'showOpenFilePicker' in window &&
      typeof (window as unknown as { showOpenFilePicker?: unknown })
        .showOpenFilePicker === 'function'
    );
  }

  private supportsSaveFilePicker(): boolean {
    return (
      typeof window !== 'undefined' &&
      'showSaveFilePicker' in window &&
      typeof window.showSaveFilePicker === 'function'
    );
  }

  private isAbortError(err: unknown): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'name' in err &&
      (err as { name?: string }).name === 'AbortError'
    );
  }
}
