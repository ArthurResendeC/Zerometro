import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import {
  type GroupSection,
  groupSectionsByTab,
  groupTabs,
  isSectionShared,
} from "@shared/group-sections";
import type { Settings } from "@shared/settings";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useUpdateSettings } from "@/features/settings/queries";
import { sessionQuery } from "@/lib/auth";
import { tNs } from "@/lib/i18n";

/** "Aparecer no grupo" e, seção por seção, o que os amigos veem no seu perfil do grupo. */
export function GroupSettingsCard({ settings }: { settings: Settings }) {
  const { t } = useTranslation("library");
  const update = useUpdateSettings();
  const { data: session } = useQuery(sessionQuery());
  const id = useId();
  const friendThemesId = useId();
  const handle = session?.handle;

  return (
    <Card className="gap-3">
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor={id}>{t("ajs.group.title")}</Label>
        <Switch
          id={id}
          checked={settings.shareWithGroup}
          disabled={update.isPending}
          onCheckedChange={(checked) => update.mutate({ shareWithGroup: checked })}
        />
      </div>
      <p className="text-sm text-muted-foreground">{t("ajs.group.help")}</p>

      <div className="flex items-center justify-between gap-4">
        <Label htmlFor={friendThemesId} className="font-normal">
          {t("ajs.group.friendThemes")}
        </Label>
        <Switch
          id={friendThemesId}
          checked={settings.showFriendThemes}
          disabled={update.isPending}
          onCheckedChange={(checked) => update.mutate({ showFriendThemes: checked })}
        />
      </div>

      {settings.shareWithGroup && (
        <details open>
          <summary className="cursor-pointer text-sm font-medium">
            {t("ajs.group.sections")}
          </summary>
          <div className="mt-3 space-y-4">
            {groupTabs.map((tab) => (
              <fieldset key={tab} className="space-y-2">
                {/* Flutuando, a legenda aceita margem como um bloco comum. */}
                <legend className="display-xs float-left w-full pt-2 pb-2 text-muted-foreground">
                  {tNs("groupSettings", `tab.${tab}`)}
                </legend>
                {groupSectionsByTab[tab].map((section) => (
                  <SectionSwitch
                    key={section}
                    section={section}
                    checked={isSectionShared(settings.groupSections, section)}
                    disabled={update.isPending}
                    onChange={(checked) =>
                      update.mutate({
                        groupSections: { ...settings.groupSections, [section]: checked },
                      })
                    }
                  />
                ))}
              </fieldset>
            ))}
            {handle && (
              <Link
                to="/friend/$handle"
                params={{ handle }}
                className="inline-block text-sm text-info underline"
              >
                {t("ajs.group.seeAsFriends")}
              </Link>
            )}
          </div>
        </details>
      )}
    </Card>
  );
}

/** As seções que têm uma explicação além do nome. */
const HINTED_SECTIONS: ReadonlySet<string> = new Set([
  "totals",
  "ratings",
  "heatmap",
  "rhythm",
  "purchases",
  "personality",
  "criteria",
]);

function SectionSwitch({
  section,
  checked,
  disabled,
  onChange,
}: {
  section: GroupSection;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  const hint = HINTED_SECTIONS.has(section)
    ? tNs("groupSettings", `section.${section}.hint`)
    : null;
  return (
    <div className="clear-both flex items-center justify-between gap-4">
      <div className="min-w-0">
        <Label htmlFor={id} className="font-normal">
          {tNs("groupSettings", `section.${section}`)}
        </Label>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </div>
  );
}
