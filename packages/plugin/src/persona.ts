type Persona = { id?: unknown; name?: unknown };

export { matchPersonaEntity } from "@rcm/shared";

export function resolveUserPersonaName(
  database: { personas?: unknown; selectedPersona?: unknown } | undefined,
  chat: { bindedPersona?: unknown } | undefined,
): string | undefined {
  const personas = Array.isArray(database?.personas) ? database.personas as Persona[] : [];
  const boundPersona = typeof chat?.bindedPersona === "string"
    ? personas.find((persona) => persona?.id === chat.bindedPersona)
    : undefined;
  const selectedPersona = typeof database?.selectedPersona === "number"
    ? personas[database.selectedPersona]
    : personas.find((persona) => persona?.id === database?.selectedPersona);
  return String(boundPersona?.name ?? selectedPersona?.name ?? "").trim() || undefined;
}
