import { PreferencesPanel } from '@/components/PreferencesPanel';

export const dynamic = 'force-static';

/** Préférences publiques (visiteur) : langue et apparence. */
export default function PreferencesPage() {
  return <div className="container" style={{ paddingTop: 18, paddingBottom: 40, maxWidth: 760 }}><PreferencesPanel /></div>;
}
