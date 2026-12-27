import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";

// Pages
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import StudentDashboard from "./pages/StudentDashboard";
import MyRoom from "./pages/MyRoom";
import Complaints from "./pages/Complaints";
import Fees from "./pages/Fees";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import ChangePassword from "./pages/ChangePassword";
import AdminDashboard from "./pages/AdminDashboard";
import WardenDashboard from "./pages/WardenDashboard";
import DirectorDashboard from "./pages/DirectorDashboard";
import ParentDashboard from "./pages/ParentDashboard";
import LeaveManagement from "./pages/LeaveManagement";
import VisitorManagement from "./pages/VisitorManagement";
import MessManagement from "./pages/MessManagement";
import StudentAttendance from "./pages/StudentAttendance";
import StudentIdCard from "./pages/StudentIdCard";
import FaceRegistration from "./pages/FaceRegistration";
import FaceAttendance from "./pages/FaceAttendance";
import MotherTeresaGirlsHostel from "./pages/MotherTeresaGirlsHostel";
import ProtectedRoute from "./components/ProtectedRoute";
import StayWiseAssistant from "./components/StayWiseAssistant";
import { ThemeProvider } from "./context/ThemeContext";
import { PwaInstallProvider } from "./context/PwaInstallContext";

function App() {
    return (
        <ThemeProvider>
        <PwaInstallProvider>
        <BrowserRouter>
            <Routes>
                {/* Landing & Public Pages */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<Login />} />
                <Route path="/girls-hostel" element={<MotherTeresaGirlsHostel />} />

                {/* Student Pages (Protected) */}
                <Route path="/student" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><StudentDashboard /></ProtectedRoute>} />
                <Route path="/student/room" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><MyRoom /></ProtectedRoute>} />
                <Route path="/student/complaints" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><Complaints /></ProtectedRoute>} />
                <Route path="/student/fees" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><Fees /></ProtectedRoute>} />
                <Route path="/student/leaves" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><LeaveManagement /></ProtectedRoute>} />
                <Route path="/student/visitors" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><VisitorManagement /></ProtectedRoute>} />
                <Route path="/student/mess" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><MessManagement /></ProtectedRoute>} />
                <Route path="/student/attendance" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><StudentAttendance /></ProtectedRoute>} />
                <Route path="/student/face-register" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><FaceRegistration /></ProtectedRoute>} />
                <Route path="/student/face-attendance" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><FaceAttendance /></ProtectedRoute>} />
                <Route path="/student/id-card" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><StudentIdCard /></ProtectedRoute>} />
                <Route path="/student/profile" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><Profile /></ProtectedRoute>} />
                <Route path="/student/settings" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><Settings /></ProtectedRoute>} />
                <Route path="/student/change-password" element={<ProtectedRoute allowedRoles={["student", "warden", "director", "admin"]}><ChangePassword /></ProtectedRoute>} />

                {/* Warden & Director Dedicated Routes (Protected) */}
                <Route path="/warden" element={<ProtectedRoute allowedRoles={["warden", "director", "admin"]}><WardenDashboard /></ProtectedRoute>} />
                <Route path="/director" element={<ProtectedRoute allowedRoles={["director", "admin"]}><DirectorDashboard /></ProtectedRoute>} />
                <Route path="/parent" element={<ProtectedRoute allowedRoles={["parent"]}><ParentDashboard /></ProtectedRoute>} />
                <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin", "director", "warden"]}><AdminDashboard /></ProtectedRoute>} />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <StayWiseAssistant />
        </BrowserRouter>
        </PwaInstallProvider>
        </ThemeProvider>
    );
}

export default App;
