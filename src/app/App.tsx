import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { ThemeManager } from './ThemeManager';
import { WorkoutsPage } from '../features/workouts/WorkoutsPage';
import { ExercisesPage } from '../features/exercises/ExercisesPage';
import { WorkoutExecutionPage } from '../features/execution/WorkoutExecutionPage';
import { HistoryPage } from '../features/history/HistoryPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { HelpPage } from '../features/help/HelpPage';

export function App() {
  return (
    <HashRouter>
      <ThemeManager />
      <Routes>
        <Route path="/execucao/:workoutId" element={<WorkoutExecutionPage />} />
        <Route
          path="/"
          element={
            <AppShell>
              <WorkoutsPage />
            </AppShell>
          }
        />
        <Route
          path="/exercicios"
          element={
            <AppShell>
              <ExercisesPage />
            </AppShell>
          }
        />
        <Route
          path="/historico"
          element={
            <AppShell>
              <HistoryPage />
            </AppShell>
          }
        />
        <Route
          path="/perfil"
          element={
            <AppShell>
              <ProfilePage />
            </AppShell>
          }
        />
        <Route
          path="/ajuda"
          element={
            <AppShell>
              <HelpPage />
            </AppShell>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
