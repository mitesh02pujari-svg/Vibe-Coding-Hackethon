import { useCallback, useEffect, useRef, useState } from 'react';
import { CampusPulseProvider } from './hooks/useCampusPulse';
import type { NavigationView } from './types/academic';
import { AppShell } from './components/layout/AppShell';
import { DashboardView } from './components/dashboard/DashboardView';
import { SubjectsView } from './components/subjects/SubjectsView';
import { PlannerView } from './components/planner/PlannerView';
import { InsightsView } from './components/insights/InsightsView';
import { SettingsView } from './components/settings/SettingsView';
import { QuickLogModal } from './components/subjects/QuickLogModal';
import { SubjectDetailModal } from './components/subjects/SubjectDetailModal';
import { SubjectFormModal } from './components/subjects/SubjectFormModal';

function CampusPulseWorkspace() {
  const [activeView, setActiveView] = useState<NavigationView>('dashboard');
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [inspectedSubjectId, setInspectedSubjectId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <AppShell
      activeView={activeView}
      onNavigate={setActiveView}
      onOpenQuickLog={() => setQuickLogOpen(true)}
      toastMessage={toastMessage}
      onDismissToast={() => setToastMessage(null)}
    >
      {activeView === 'dashboard' ? (
        <DashboardView
          onNavigate={setActiveView}
          onSelectSubject={(id) => setInspectedSubjectId(id)}
          onOpenAddSubject={() => setAddSubjectOpen(true)}
          onNotify={showToast}
        />
      ) : null}

      {activeView === 'subjects' ? (
        <SubjectsView
          onSelectSubject={(id) => setInspectedSubjectId(id)}
          onNotify={showToast}
        />
      ) : null}

      {activeView === 'planner' ? (
        <PlannerView
          onSelectSubject={(id) => setInspectedSubjectId(id)}
          onNotify={showToast}
        />
      ) : null}

      {activeView === 'insights' ? (
        <InsightsView onSelectSubject={(id) => setInspectedSubjectId(id)} />
      ) : null}

      {activeView === 'settings' ? <SettingsView onNotify={showToast} /> : null}

      <QuickLogModal
        open={quickLogOpen}
        onClose={() => setQuickLogOpen(false)}
        onLogged={showToast}
      />

      <SubjectFormModal
        open={addSubjectOpen}
        onClose={() => setAddSubjectOpen(false)}
        onSaved={showToast}
      />

      <SubjectDetailModal
        subjectId={inspectedSubjectId}
        onClose={() => setInspectedSubjectId(null)}
        onNotify={showToast}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <CampusPulseProvider>
      <CampusPulseWorkspace />
    </CampusPulseProvider>
  );
}
