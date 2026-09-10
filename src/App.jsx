import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState } from 'react'; // Removed useEffect as it was unused
import AdminDashboard from './pages/AdminDashboard';
import MemberDashboard from './pages/MemberDashboard';
import Signup from './pages/Signup';
import Login from './pages/Login';

// Main App Component
function App() {
  // States to manage authentication and user roles
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);

  return (
    <Router>
      <Routes>
        {/* Public Routes for Authentication */}
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login setUser={setUser} setRole={setRole} />} />

        {/* Protected Route: Only accessible if logged in as admin */}
        <Route 
          path="/admin" 
          element={user && role === 'admin' ? <AdminDashboard /> : <Navigate to="/login" />} 
        />

        {/* Protected Route: Only accessible if logged in as member */}
        <Route 
          path="/member" 
          element={user && role === 'member' ? <MemberDashboard /> : <Navigate to="/login" />} 
        />

        {/* Redirect root path to login page by default */}
        <Route path="/" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;