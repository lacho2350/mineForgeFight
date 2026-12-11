import Constants from 'expo-constants';

/** Which build this is: its number, the commit it was built from and when (app.config.js; "dev build" outside a built APK). */
export function buildLabel(): string {
  const b = Constants.expoConfig?.extra?.build as { sha?: string; number?: number; at?: string } | undefined;
  if (!b || !b.sha || b.sha === 'dev') return 'dev build';
  return `build ${String(b.number)} · ${b.sha}${b.at ? ` · ${b.at}` : ''}`;
}
