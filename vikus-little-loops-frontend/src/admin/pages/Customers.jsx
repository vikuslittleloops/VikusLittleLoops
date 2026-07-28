import { useQuery } from "@tanstack/react-query";
import { getCustomers } from "@/admin/lib/adminApi";
import { PageTitle, Panel, Spinner, EmptyState, Th, Td } from "@/admin/components/AdminUI";

export default function Customers() {
  const { data, isLoading } = useQuery({ queryKey: ["customers"], queryFn: getCustomers });
  return (
    <>
      <PageTitle title="Customers" subtitle="People who love your little loops" />
      {isLoading ? <Spinner /> : !data?.length ? <EmptyState emoji="🌸" text="No customers yet." /> : (
        <Panel className="overflow-x-auto p-0">
          <table className="w-full">
            <thead className="border-b border-white/5">
              <tr><Th>Name</Th><Th>Email</Th><Th>Phone</Th><Th>Address</Th><Th>Verified</Th><Th>Joined</Th></tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data.map((c) => {
                const addr = [c.address, c.city, c.state, c.pincode].filter(Boolean).join(", ");
                return (
                  <tr key={c.id} className="hover:bg-white/5">
                    <Td className="font-medium text-white">{c.name}</Td>
                    <Td className="text-blush-200/60">{c.email}</Td>
                    <Td>{c.phone || "—"}</Td>
                    <Td className="max-w-xs text-blush-200/60">{addr || "—"}</Td>
                    <Td>
                      <span className={`rounded-full px-2.5 py-1 text-xs ${c.is_email_verified ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>
                        {c.is_email_verified ? "Verified" : "Unverified"}
                      </span>
                    </Td>
                    <Td className="text-blush-200/40">{new Date(c.created_at).toLocaleDateString()}</Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      )}
    </>
  );
}
