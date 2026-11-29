import { AccountCard } from "@/features/profile/account-card";
import { useCurrentSession } from "@/features/profile/queries";

/** Conta: nome, avatar, senha e aparelhos. */
export function AccountSection() {
  const session = useCurrentSession();
  if (!session) return null;
  return (
    <div className="max-w-2xl">
      <AccountCard session={session} />
    </div>
  );
}
