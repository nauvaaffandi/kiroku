import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import type { FileEntry } from '../types';
import { useLogger } from '@/composables/useLogger'
import { isDev } from '@/utils/env'

const logger = useLogger()

const DATA_DIR = isDev() ? Directory.Data : Directory.Documents;
const APP_PREFIX = 'Kiroku';

function log(action: string, path: string, detail?: unknown) {
  logger.debug(`[FilesystemAdapter] ${action} path=${path}`, detail ?? '');
}

function fullPath(path: string): string {
  return `${APP_PREFIX}/${path}`;
}

export class FilesystemAdapter {
  private readonly directory = DATA_DIR;

  async ensureDir(path: string): Promise<void> {
    log('ensureDir', path);
    await Filesystem.mkdir({ path: fullPath(path), directory: this.directory, recursive: true });
  }

  async writeFile(path: string, data: string): Promise<void> {
    log('writeFile', path, { dataLength: data.length });
    await Filesystem.writeFile({ path: fullPath(path), data, directory: this.directory, encoding: Encoding.UTF8 });
  }

  async readFile(path: string): Promise<string> {
    log('readFile', path);
    const result = await Filesystem.readFile({ path: fullPath(path), directory: this.directory, encoding: Encoding.UTF8 });
    return result.data as string;
  }

  async deleteFile(path: string): Promise<void> {
    log('deleteFile', path);
    await Filesystem.deleteFile({ path: fullPath(path), directory: this.directory });
  }

  async fileExists(path: string): Promise<boolean> {
    log('fileExists', path);
    try {
      await Filesystem.stat({ path: fullPath(path), directory: this.directory });
      return true;
    } catch {
      return false;
    }
  }

  async readDir(path: string): Promise<FileEntry[]> {
    log('readDir', path);
    try {
      const result = await Filesystem.readdir({ path: fullPath(path), directory: this.directory });
      return (result.files ?? []).map((f) => ({
        path: `${fullPath(path)}/${f.name}`,
        uri: f.uri ?? '',
        name: f.name,
        type: f.type === 'file' ? 'file' : 'directory',
        size: f.size ?? 0,
        lastModified: f.mtime ?? 0,
      }));
    } catch (err: any) {
      const msg = err?.message ?? '';
      if (/directory does not exist|not found|ENOENT/i.test(msg)) {
        logger.debug(`[FilesystemAdapter] readDir: dir tidak ada, otomatis buat path=${path}`, { error: msg });
        await Filesystem.mkdir({ path: fullPath(path), directory: this.directory, recursive: true });
        return [];
      }
      logger.error(`[FilesystemAdapter] readDir error path=${path}`, err);
      throw err;
    }
  }

  async rename(from: string, to: string): Promise<void> {
    log('rename', from, { to });
    await Filesystem.rename({ from: fullPath(from), to: fullPath(to), directory: this.directory });
  }
}

export const filesystem = new FilesystemAdapter();
