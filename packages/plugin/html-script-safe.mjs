// RisuAI API v3 inlines the plugin source inside an HTML <script> element
// (iframe srcdoc). The HTML tokenizer treats `<!--`, `<script` and `</script`
// inside script text specially: `<!--` followed by `<script` enters the
// "double escaped" state, where the host's own closing </script> no longer
// ends the element, so the whole plugin fails to parse and never starts.
// These sequences only occur inside string, template and regex literals, where
// a hex or `\/` escape keeps the value identical, so rewrite them in the
// emitted bundle and refuse to ship a bundle that still contains one.
// String.raw templates would keep the escape text literally; none of them
// contain these sequences, and assertHtmlScriptSafe checks the result anyway.

const hex = (char) => `\\x${char.charCodeAt(0).toString(16).padStart(2, "0")}`;

export function makeHtmlScriptSafe(code) {
  return code
    .replace(/<!--/g, `<${hex("!")}--`)
    .replace(/<\/(script)/gi, "<\\/$1")
    .replace(/<(s)(cript)/gi, (_match, s, rest) => `<${hex(s)}${rest}`);
}

export function htmlScriptHazards(code) {
  const hazards = [];
  for (const match of code.matchAll(/<!--|<\/?script/gi)) {
    hazards.push({ index: match.index, text: match[0], context: code.slice(Math.max(0, match.index - 40), match.index + 40) });
  }
  return hazards;
}

export function assertHtmlScriptSafe(code, label = "plugin bundle") {
  const hazards = htmlScriptHazards(code);
  if (hazards.length) {
    throw new Error(`${label} is not safe to inline in an HTML <script>: ${hazards.slice(0, 3).map((hazard) => JSON.stringify(hazard.context)).join(", ")}`);
  }
}
