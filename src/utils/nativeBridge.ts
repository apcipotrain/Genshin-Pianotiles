import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

export const isNativeApp = (): boolean => {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
};

export async function initNativeEnvironment(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    // Safe fallback if status bar plugin unavailable
  }
}

export function triggerTileHaptic(): void {
  if (isNativeApp()) {
    Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
    return;
  }
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(8);
    } catch {
      // Ignore on unsupported browsers
    }
  }
}

export function triggerErrorHaptic(): void {
  if (isNativeApp()) {
    Haptics.notification({ type: NotificationType.Error }).catch(() => undefined);
    return;
  }
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([30, 30, 60]);
    } catch {
      // Ignore
    }
  }
}

export function triggerMilestoneHaptic(): void {
  if (isNativeApp()) {
    Haptics.impact({ style: ImpactStyle.Medium }).catch(() => undefined);
    return;
  }
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(18);
    } catch {
      // Ignore
    }
  }
}
