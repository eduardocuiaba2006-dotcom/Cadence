import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export interface ExportFile {
  content: string;
  filename: string;
  mimeType: string;
  title: string;
}

export type ExportOutcome = 'shared' | 'downloaded' | 'cancelled';

export interface FileExportDeps {
  isNative: () => boolean;
  writeTempFile: (filename: string, content: string) => Promise<string>;
  shareFile: (uri: string, title: string) => Promise<void>;
  download: (file: ExportFile) => void;
}

const realDeps: FileExportDeps = {
  isNative: () => Capacitor.isNativePlatform(),
  writeTempFile: async (filename, content) => {
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    return uri;
  },
  shareFile: async (uri, title) => {
    await Share.share({ title, files: [uri] });
  },
  download: (file) => {
    const url = URL.createObjectURL(new Blob([file.content], { type: file.mimeType }));
    const a = document.createElement('a');
    a.href = url;
    a.download = file.filename;
    a.click();
    URL.revokeObjectURL(url);
  },
};

/**
 * Hands a generated file to the user. Android WebViews ignore <a download>, so inside the APK
 * the file goes through the system share sheet instead.
 */
export async function deliverFile(
  file: ExportFile,
  deps: FileExportDeps = realDeps,
): Promise<ExportOutcome> {
  if (!deps.isNative()) {
    deps.download(file);
    return 'downloaded';
  }
  const uri = await deps.writeTempFile(file.filename, file.content);
  try {
    await deps.shareFile(uri, file.title);
    return 'shared';
  } catch (error) {
    if (error instanceof Error && /cancell?ed/i.test(error.message)) return 'cancelled';
    throw error;
  }
}
