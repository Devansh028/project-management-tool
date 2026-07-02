import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from 'components/common/ProtectedRoute';
import { ErrorBoundary } from 'components/common/ErrorBoundary';
import { Spinner } from 'components/ui/Spinner';
import './styles/App.css';

// Lazy load route components for performance (Code Splitting)
const Login = React.lazy(() => import('./pages/Auth/Login'));
const Signup = React.lazy(() => import('./pages/Auth/Signup'));

const Home = React.lazy(() => import('./pages/Dashboard/Home'));
const AddProject = React.lazy(() => import('./pages/Dashboard/AddProject'));
const Projects = React.lazy(() => import('./pages/Dashboard/Projects'));
const KanbanBoard = React.lazy(() => import('./pages/Dashboard/KanbanBoard'));
const BoardAdd = React.lazy(() => import('./pages/Dashboard/BoardAdd'));
const List = React.lazy(() => import('./pages/Dashboard/List'));
const Profile = React.lazy(() => import('./pages/Dashboard/Profile'));
const Users = React.lazy(() => import('./pages/Dashboard/Users'));
const Calendar = React.lazy(() => import('./pages/Dashboard/Calendar'));
const GanttChart = React.lazy(() => import('./pages/Dashboard/GanttChart'));
const TimeTracking = React.lazy(() => import('./pages/Dashboard/TimeTracking'));
const Timesheets = React.lazy(() => import('./pages/Dashboard/Timesheets'));
const WorkloadDashboard = React.lazy(() => import('./pages/Dashboard/WorkloadDashboard'));
const EmployeePerformance = React.lazy(() => import('./pages/Dashboard/EmployeePerformance'));
const Chat = React.lazy(() => import('./pages/Dashboard/Chat'));

// Legacy Edit forms (assuming these are still functionally needed for edit flows)
const UserEdit = React.lazy(() => import('./pages/Dashboard/UserEdit'));
const ProjectEdit = React.lazy(() => import('./pages/Dashboard/ProjectEdit'));
const ListEdit = React.lazy(() => import('./pages/Dashboard/ListEdit'));

// Fallback loader for Suspense
const PageLoader = () => (
  <div className="flex h-screen w-screen items-center justify-center bg-background">
    <Spinner size={48} className="text-primary" />
  </div>
);

function App() {
  return (
    <div className="App min-h-screen bg-background text-foreground">
      <BrowserRouter>
        <AuthProvider>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Public Auth Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />

              {/* Protected Dashboard Routes */}
              <Route element={<ProtectedRoute />}>
                <Route path="/home" element={<ErrorBoundary><Home /></ErrorBoundary>} />
                <Route path="/dashboard" element={<ErrorBoundary><Home /></ErrorBoundary>} />
                <Route path="/addproject" element={<ErrorBoundary><AddProject /></ErrorBoundary>} />
                <Route path="/projects" element={<ErrorBoundary><Projects /></ErrorBoundary>} />
                <Route path="/board" element={<KanbanBoard />} />
                <Route path="/chat" element={<Chat />} />
                <Route path="/boardadd" element={<BoardAdd />} />
                <Route path="/calendar" element={<Calendar />} />
                <Route path="/gantt" element={<GanttChart />} />
                <Route path="/time-tracking" element={<TimeTracking />} />
                <Route path="/timesheets" element={<Timesheets />} />
                <Route path="/workload" element={<WorkloadDashboard />} />
                <Route path="/performance" element={<EmployeePerformance />} />
                <Route path="/list" element={<List />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/users" element={<Users />} />
                
                {/* Edit Routes */}
                <Route path="/useredit/:id" element={<UserEdit />} />
                <Route path="/projectedit/:id" element={<ProjectEdit />} />
                <Route path="/listedit/:id" element={<ListEdit />} />
              </Route>
              
              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/home" replace />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
