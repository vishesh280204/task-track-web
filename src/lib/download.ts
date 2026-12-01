export function parseContentDispositionFilename(
  headerValue?: string
): string | null {
  if (!headerValue) {
    return null;
  }
  const match = /filename="?([^";]+)"?/i.exec(headerValue);
  return match?.[1]?.trim() || null;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}
