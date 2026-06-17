export function extractJsonObject(text: string) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("LLM response did not include a JSON object.");
  }

  return JSON.parse(text.slice(start, end + 1)) as unknown;
}

export function toJsonContent(value: unknown) {
  return JSON.stringify(value);
}
