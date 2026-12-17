import type {DashboardModel} from "./dashboard-model.js";
import { classifyEntityType } from "./entity-identity.js";
import { normalizeName } from "./dashboard-pairs.js";

/** A host persona can use a new profile name while ledger keys stay unchanged. */
export function matchPersonaEntity(
  personaName: string | undefined,
  entities: readonly { name: string; displayName?: string; aliases?: string[] }[],
  override: string | null,
): string | null {
  if (override !== null) return override;
  const target = normalizeName(personaName);
  if (!target) return null;
  return entities.find(entity => normalizeName(entity.name) === target)?.name
    ?? entities.find(entity => normalizeName(entity.displayName) === target)?.name
    ?? entities.find(entity => entity.aliases?.some(alias => normalizeName(alias) === target))?.name
    ?? null;
}

export function dashboardPersonNames(data:DashboardModel,selectedId?:string):Set<string> {
  const normalize=(value:unknown)=>String(value ?? '').normalize('NFKC').trim().toLocaleLowerCase();
  const people=dashboardPeople(data),persona=normalize(data.personaEntity);
  const person=selectedId ? people.find(person=>String(person.id)===selectedId) : people.find(person=>[person.name,person.displayName,person.internalName].some(name=>normalize(name)===persona));
  return new Set(person ? [person.name,person.displayName,person.internalName,...(person.aliases ?? [])].map(normalize) : []);
}
export function dashboardPeople(data:DashboardModel):any[] {
  const calibration = data.initialCalibration ?? {entities:[]};
  const calibrationById = new Map((calibration.entities ?? []).map((item: any) => [String(item.id), item]));
  const calibrationByName = new Map((calibration.entities ?? []).flatMap((item: any) => [item.internalName, item.displayName]
    .filter(Boolean).map((value) => [String(value).normalize("NFKC").trim().toLocaleLowerCase(), item])));
  const seen = new Set<string>();
  return [...data.entities.map((entity: any) => {
    const initial = (calibrationById.get(String(entity.id))
      ?? calibrationByName.get(String(entity.name ?? entity.displayName ?? "").normalize("NFKC").trim().toLocaleLowerCase())) as any;
    if (initial) seen.add(String(initial.id));
    return {
      ...entity, ...initial, type: entity.type,
      displayName: initial?.displayName || entity.displayName || entity.name,
      internalName: initial?.internalName || entity.name,
      aliases: initial?.aliases ?? entity.aliases ?? [],
      prominence: initial?.prominence || entity.setupProminence || entity.prominence || entity.tier || "supporting",
    };
  }), ...(calibration.entities ?? []).filter((item: any) => !seen.has(String(item.id)))].filter((person: any) => classifyEntityType(person.type) !== "place_object");
}
