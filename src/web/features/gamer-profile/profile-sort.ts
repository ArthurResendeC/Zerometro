import type { ProfileSort } from "@shared/profile";

/** A ordem dos favoritos no endereço, em português (?por=zerados). */
export const sortParams = { horas: "minutes", zerados: "finished", nota: "rating" } as const;
export type SortParam = keyof typeof sortParams;
export const sortParamOf = Object.fromEntries(
  Object.entries(sortParams).map(([param, sort]) => [sort, param]),
) as Record<ProfileSort, SortParam>;

/** O parâmetro do endereço para uma ordem (a padrão, por horas, some do endereço). */
export function sortParamFor(sort: ProfileSort): SortParam | undefined {
  return sort === "minutes" ? undefined : sortParamOf[sort];
}
