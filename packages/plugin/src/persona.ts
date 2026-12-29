type Persona = { id?: unknown; name?: unknown; personaPrompt?: unknown };
type PersonaDatabase = { personas?: unknown; selectedPersona?: unknown };
type PersonaChat = { bindedPersona?: unknown };

export { matchPersonaEntity } from "@rcm/shared";

export function resolveUserPersona(database: PersonaDatabase | undefined, chat: PersonaChat | undefined) {
  const personas = Array.isArray(database?.personas) ? database.personas as Persona[] : [];
  const boundPersona = typeof chat?.bindedPersona === "string"
    ? personas.find((persona) => persona?.id === chat.bindedPersona)
    : undefined;
  const selectedPersona = typeof database?.selectedPersona === "number"
    ? personas[database.selectedPersona]
    : personas.find((persona) => persona?.id === database?.selectedPersona);
  return {
    name: String(boundPersona?.name ?? selectedPersona?.name ?? "").trim() || undefined,
    prompt: String((boundPersona ?? selectedPersona)?.personaPrompt ?? ""),
  };
}

export function resolveUserPersonaName(database: PersonaDatabase | undefined, chat: PersonaChat | undefined): string | undefined {
  return resolveUserPersona(database, chat).name;
}
