/**
 * Sanitize text content for safe rendering.
 * Prevents XSS by escaping HTML entities.
 * Used primarily for LLM-generated content before display.
 */

const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#x27;",
  "/": "&#x2F;"
};

/**
 * Escape HTML special characters in a string.
 * This ensures content from LLM or user input is rendered as text, not HTML.
 */
export function escapeHtml(input: string): string {
  return input.replace(/[&<>"'/]/g, (char) => HTML_ENTITIES[char] ?? char);
}

/**
 * Strip any HTML tags from a string.
 * Useful as a secondary defense for LLM output.
 */
export function stripHtmlTags(input: string): string {
  return input.replace(/<[^>]*>/g, "");
}

/**
 * Sanitize LLM-generated message content.
 * Strips HTML tags and trims whitespace.
 * The output should be rendered as plain text (no dangerouslySetInnerHTML).
 */
export function sanitizeLLMOutput(input: string): string {
  return stripHtmlTags(input).trim();
}
