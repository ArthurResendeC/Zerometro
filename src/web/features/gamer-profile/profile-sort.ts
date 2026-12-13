import { z } from "zod";
import type { ProfileSort } from "@shared/profile";

/** A ordem dos favoritos no endereço (?by=finished), com horas no lugar de minutos. */
export const sortParams = { hours: "minutes", finished: "finished", rating: "rating" } as const;
export type SortParam = keyof typeof sortParams;
export const sortParamSchema = z.enum(Object.keys(sortParams) as [SortParam, ...SortParam[]]);
const sortParamOf = Object.fromEntries(
  Object.entries(sortParams).map(([param, sort]) => [sort, param]),
) as Record<ProfileSort, SortParam>;

/** O parâmetro do endereço para uma ordem (a padrão, por horas, some do endereço). */
export function sortParamFor(sort: ProfileSort): SortParam | undefined {
  return sort === "minutes" ? undefined : sortParamOf[sort];
}
