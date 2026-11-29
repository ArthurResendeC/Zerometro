import { createFileRoute } from "@tanstack/react-router";
import { AccountSettings } from "@/features/settings/account-settings";
import { PreferenceSettings } from "@/features/settings/preference-settings";
import { settingsQuery } from "@/lib/queries";

export const Route = createFileRoute("/ajustes")({
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery()),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="display-lg">Ajustes</h1>
        <p className="mt-2 text-muted-foreground">A sua conta e as preferências do Zerômetro.</p>
      </div>
      {/* No PC, a conta numa coluna e as preferências na outra; no celular, uma embaixo da outra. */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <AccountSettings />
        <PreferenceSettings />
      </div>
    </div>
  );
}
