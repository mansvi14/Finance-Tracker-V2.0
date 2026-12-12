import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { authAPI } from "../api/apiClient";
import { isAuthenticated } from "../utils/auth";

export default function ProtectedRoute() {
  const hasToken = isAuthenticated();
  const [sessionStatus, setSessionStatus] = useState("checking");

  useEffect(() => {
    if (!hasToken) return;

    const controller = new AbortController();
    authAPI.getMe(controller.signal)
      .then(() => setSessionStatus("verified"))
      .catch(() => {
        if (!controller.signal.aborted) setSessionStatus("unavailable");
      });

    return () => controller.abort();
  }, [hasToken]);

  if (!hasToken) {
    return <Navigate to="/login" replace />;
  }

  if (sessionStatus === "verified") return <Outlet />;

  return (
    <p role="status" className="p-6 text-center">
      {sessionStatus === "checking"
        ? "Checking your session…"
        : "Could not verify your session. Refresh the page to try again."}
    </p>
  );
}
