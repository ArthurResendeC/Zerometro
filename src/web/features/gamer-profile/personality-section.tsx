import type { GamerPersonality } from "@shared/personality";
import { PersonalityCard } from "./personality-card";
import { TraitList } from "./trait-list";

/** A personalidade e, ao lado no PC, os traços. */
export function PersonalitySection({
  personality,
  person,
}: {
  personality: GamerPersonality;
  person?: string;
}) {
  const { main, traits } = personality;
  if (traits.length === 0) return <PersonalityCard main={main} person={person} />;
  return (
    <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <PersonalityCard main={main} person={person} />
      <TraitList traits={traits} />
    </div>
  );
}
