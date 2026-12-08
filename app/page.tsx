import { RequireAdmin } from "@/components/app-shell";
import { Dashboard } from "@/components/dashboard";

export default function Page() {
  return (
    <RequireAdmin>
      <Dashboard />
    </RequireAdmin>
  );
}
