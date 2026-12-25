import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/admin/context/AuthContext";
import { Problem, Spinner } from "@/admin/components/AdminUI";
import { LoginBox } from "@/admin/pages/Login";

/** The pages inside are only for someone who is signed in. */
export default function ProtectedRoute() {
  const { admin, token, check, ended } = useAuth();
  const location = useLocation();

  if (admin) {
    return (
      <>
        <Outlet />
        {ended && (
          <div role="dialog" aria-modal="true" aria-label="Sign in again" className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black/70 p-4">
            <LoginBox note="Your sign-in has ended. Sign in again to carry on: this page stays as it is." />
          </div>
        )}
      </>
    );
  }
  if (!token) return <Navigate to="/admin/login" state={{ from: location }} replace />;
  return (
    <div className="grid min-h-screen place-items-center">
      {check.isError ? <Problem error={check.error} onRetry={() => check.refetch()} busy={check.isFetching} /> : <Spinner label="Opening the admin…" />}
    </div>
  );
}
