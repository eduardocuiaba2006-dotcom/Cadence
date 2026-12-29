import { useEffect, useRef } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { createBackStack } from '../utils/backStack';

const backStack = createBackStack();

/** While `active`, the Android back button calls `onBack` instead of leaving the app. */
export function useBackHandler(active: boolean, onBack: () => void): void {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });
  useEffect(() => {
    if (!active) return;
    return backStack.push(() => latest.current());
  }, [active]);
}

/** Connects the Android back button to the open layers. Mount once, at the app root. */
export function useAndroidBackButton(): void {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listener = CapacitorApp.addListener('backButton', () => {
      if (!backStack.handleBack()) void CapacitorApp.minimizeApp();
    });
    return () => {
      void listener.then((handle) => handle.remove());
    };
  }, []);
}
