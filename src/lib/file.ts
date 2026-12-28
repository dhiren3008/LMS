export interface SelectedFileInfo {
  file: File;
  name: string;
  size: number;
  dataUrl: string;
}

/** Validate a browser File against allowed extensions and max size, then read as a Data URL. */
export function validateAndReadFile(
  file: File,
  allowedExtensions: string[],
  maxSizeMB: number,
): Promise<SelectedFileInfo> {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = allowedExtensions.some((ext) => lowerName.endsWith(ext.toLowerCase()));
  if (!hasValidExt) {
    return Promise.reject(new Error(`Allowed formats: ${allowedExtensions.join(', ')}`));
  }

  const maxBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return Promise.reject(new Error(`File size must be ${maxSizeMB} MB or less.`));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        file,
        name: file.name,
        size: file.size,
        dataUrl: typeof reader.result === 'string' ? reader.result : '',
      });
    };
    reader.onerror = () => {
      reject(new Error('Could not read the selected file.'));
    };
    reader.readAsDataURL(file);
  });
}
