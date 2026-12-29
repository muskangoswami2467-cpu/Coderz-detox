export async function downloadSingleFileSite(
  onProgress?: (label: string) => void
): Promise<{ ok: boolean; sizeBytes?: number; error?: string }> {
  try {
    onProgress?.('Preparing index.html...');
    const response = await fetch('/api/download-site', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `Download blocked (${response.status}). Please refresh the preview and try again.`,
      };
    }

    const blob = await response.blob();
    if (blob.size < 200_000) {
      return {
        ok: false,
        error: 'Received incomplete file. Please refresh the preview and retry.',
      };
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'index.html';
    document.body.appendChild(a);
    a.click();
    a.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    return { ok: true, sizeBytes: blob.size };
  } catch {
    return {
      ok: false,
      error: 'Download failed. Please refresh the preview and try again.',
    };
  }
}
