/**
 * Lightweight Network Information API helper to adapt asset preloading
 * gracefully for Slow 2G / 2G / 3G / Data Saver mobile connections.
 */
interface NetworkInformationLike {
  effectiveType?: string;
  saveData?: boolean;
  downlink?: number;
}

function getConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection;
}

export function isConstrainedNetwork(): boolean {
  const c = getConnection();
  if (!c) return false;
  if (c.saveData) return true;
  if (c.effectiveType === 'slow-2g' || c.effectiveType === '2g' || c.effectiveType === '3g') {
    return true;
  }
  if (typeof c.downlink === 'number' && c.downlink > 0 && c.downlink < 1.8) {
    return true;
  }
  return false;
}

export function getImageConcurrency(): number {
  return isConstrainedNetwork() ? 2 : 4;
}

export function getAudioLookaheadCount(): number {
  // Never choke a slow link by downloading 3 songs at once!
  return isConstrainedNetwork() ? 1 : 2;
}
