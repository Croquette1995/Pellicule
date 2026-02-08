import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class FileSystemService {
  
  contents : string[] = [];

  async openFilePicker(): Promise<string[]> {
    try {
      const [fileHandle] = await (window as any).showOpenFilePicker({
        types: [{
          description: 'JSON Files',
          accept: { 'application/json': ['.json'] }
        }]
      });
      const file = await fileHandle.getFile();
      const content = await file.text();
      return JSON.parse(content);
    } catch (err) {
      console.error("Erreur Picker:", err);
      return [];
    }
  }

  async openDirectoryPicker(): Promise<string[]> {
    this.contents = [];
    const directoryHandle: FileSystemDirectoryHandle = await window.showDirectoryPicker();

    for await (const [name, handle] of directoryHandle.entries()) {
      if (handle.kind === 'file') {
        const fileHandle = handle as FileSystemFileHandle;
        const file = await fileHandle.getFile();
        this.contents.push(file.name);
      }

      if (handle.kind === 'directory') {
        const subDirectoryHandle = handle as FileSystemDirectoryHandle;
        for await (const [name] of subDirectoryHandle.entries()) {
          this.contents.push(name);
        }
      }
    }

    return this.contents;
  }

  async saveFile(contents: string[]): Promise<void> {
    const jsonContents = JSON.stringify(contents, null, 2);
    const fileHandle = await window.showSaveFilePicker({
      suggestedName: "liste_films",
      types: [{
        description: 'Fichier json',
        accept: { 'application/json': ['.json'] }
      }]
    });
    const writable = await fileHandle.createWritable();
    await writable.write(jsonContents);
    await writable.close();
  }
}

