
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Events from "./pages/Events";
import MyBookings from "./pages/MyBookings";
import AdminDashboard from "./pages/AdminDashboard";

import ProtectedRoute from "./compoenets/ProtectedRoute";
import { useAuth } from "./context/AuthContext";

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
     
      <Route
        path="/login"
        element={
          user
            ? <Navigate to={user.role === "ADMIN" ? "/admin" : "/events"} replace />
            : <Login />
        }
      />

      <Route
        path="/register"
        element={
          user
            ? <Navigate to="/events" replace />
            : <Register />
        }
      />

      
      <Route element={<ProtectedRoute allowedRoles={["USER", "ADMIN"]} />}>
        <Route path="/events" element={<Events />} />
        <Route path="/my-bookings" element={<MyBookings />} />
      </Route>

     
      <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
        <Route path="/admin" element={<AdminDashboard />} />
      </Route>

     
      <Route
        path="/"
        element={
          <Navigate
            to={user ? (user.role === "ADMIN" ? "/admin" : "/events") : "/login"}
            replace
          />
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
