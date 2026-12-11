import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, allowedRoles }) {
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    if (!token || !storedUser) {
        return <Navigate to="/login" replace />;
    }

    try {
        const user = JSON.parse(storedUser);
        if (allowedRoles && !allowedRoles.includes(user.role)) {
            // Redirect to appropriate dashboard for their role
            if (user.role === "student") return <Navigate to="/student" replace />;
            if (user.role === "warden") return <Navigate to="/warden" replace />;
            if (user.role === "director") return <Navigate to="/director" replace />;
            if (user.role === "parent") return <Navigate to="/parent" replace />;
            return <Navigate to="/login" replace />;
        }
        return children;
    } catch (e) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        return <Navigate to="/login" replace />;
    }
}

export default ProtectedRoute;
