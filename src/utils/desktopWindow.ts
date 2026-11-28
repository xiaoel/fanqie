import { isTauri } from '@tauri-apps/api/core';
import { getCurrentWindow, LogicalSize } from '@tauri-apps/api/window';

export interface WindowDimensions {
  width: number;
  height: number;
}

const MINI_MIN_WIDTH = 300;
const MINI_MIN_HEIGHT = 190;
const MINI_WIDTH = 340;
const MINI_HEIGHT = 224;
const DEFAULT_FULL_WIDTH = 1280;
const DEFAULT_FULL_HEIGHT = 820;

export function isDesktopRuntime(): boolean {
  try {
    return isTauri();
  } catch {
    return false;
  }
}

export async function getWindowAlwaysOnTop(): Promise<boolean> {
  if (!isDesktopRuntime()) return false;
  try {
    const appWindow = getCurrentWindow();
    return await appWindow.isAlwaysOnTop();
  } catch {
    return false;
  }
}

export async function setWindowAlwaysOnTop(pinned: boolean): Promise<boolean> {
  if (!isDesktopRuntime()) {
    return pinned;
  }
  try {
    const appWindow = getCurrentWindow();
    await appWindow.setAlwaysOnTop(pinned);
    return await appWindow.isAlwaysOnTop();
  } catch {
    return pinned;
  }
}

export async function enterMiniCompanionWindow(
  savedSizeRef?: { current: WindowDimensions | null }
): Promise<WindowDimensions | null> {
  if (!isDesktopRuntime()) {
    return savedSizeRef?.current ?? null;
  }

  let captured: WindowDimensions | null = savedSizeRef?.current ?? null;
  try {
    const appWindow = getCurrentWindow();
    const physical = await appWindow.innerSize();
    const dpr = typeof window !== 'undefined' && window.devicePixelRatio > 0 ? window.devicePixelRatio : 1;
    const logicalWidth = Math.round(physical.width / dpr);
    const logicalHeight = Math.round(physical.height / dpr);

    // Only capture when currently in full desk size so repeated calls don't overwrite with mini dimensions
    if (logicalWidth >= 480 && logicalHeight >= 360) {
      captured = { width: logicalWidth, height: logicalHeight };
      if (savedSizeRef) {
        savedSizeRef.current = captured;
      }
    }

    await appWindow.setMinSize(new LogicalSize(MINI_MIN_WIDTH, MINI_MIN_HEIGHT));
    await appWindow.setSize(new LogicalSize(MINI_WIDTH, MINI_HEIGHT));
  } catch {
    // Gracefully ignore window errors if platform restricts resize
  }
  return captured;
}

export async function restoreFullDeskWindow(
  previousSize?: WindowDimensions | null
): Promise<void> {
  if (!isDesktopRuntime()) return;
  try {
    const appWindow = getCurrentWindow();
    const targetW =
      previousSize && previousSize.width >= 640 ? previousSize.width : DEFAULT_FULL_WIDTH;
    const targetH =
      previousSize && previousSize.height >= 480 ? previousSize.height : DEFAULT_FULL_HEIGHT;
    await appWindow.setSize(new LogicalSize(targetW, targetH));
  } catch {
    // Gracefully ignore
  }
}

export async function startWindowDrag(): Promise<void> {
  if (!isDesktopRuntime()) return;
  try {
    const appWindow = getCurrentWindow();
    await appWindow.startDragging();
  } catch {
    // Ignore drag errors silently
  }
}
