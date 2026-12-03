import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useApp } from './context.jsx';
import Shell from './components/Shell.jsx';
import Auth from './pages/Auth.jsx';
import Notes from './pages/Notes.jsx';
import Profile from './pages/Profile.jsx';
import UserPosts from './pages/UserPosts.jsx';
import PostFeed from './pages/PostFeed.jsx';
import AdminUsers from './pages/AdminUsers.jsx';
import AdminNotes from './pages/AdminNotes.jsx';
import AdminInterests from './pages/AdminInterests.jsx';
import GroupFeed from './pages/GroupFeed.jsx';

function Guard({ admin, children }) {
  const { user } = useApp(); const loc = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname + loc.search }} replace />;
  if (admin && user.role !== 'admin') return <div className="empty"><h2>Not allowed</h2><p>This area is for admins only.</p></div>;
  return children;
}

export default function App() {
  const { user } = useApp();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Auth mode="login" />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Auth mode="register" />} />
      <Route element={<Shell />}>
        <Route path="/" element={<Guard><Notes /></Guard>} />
        <Route path="/profile" element={<Guard><Profile /></Guard>} />
        <Route path="/u/:id" element={<Guard><UserPosts /></Guard>} />
        <Route path="/feed" element={<Guard><PostFeed /></Guard>} />
        <Route path="/interests" element={<Guard><AdminInterests /></Guard>} />
        <Route path="/groups/:interest" element={<Guard><GroupFeed /></Guard>} />
        <Route path="/admin/users" element={<Guard admin><AdminUsers /></Guard>} />
        <Route path="/admin/notes" element={<Guard admin><AdminNotes /></Guard>} />
        <Route path="/admin/interests" element={<Navigate to="/interests" replace />} />
        <Route path="*" element={<div className="empty"><h2>Page not found</h2></div>} />
      </Route>
    </Routes>
  );
}
