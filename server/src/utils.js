// Small helpers shared by the routes.

// Create an error that the central error handler turns into an HTTP response.
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Read a required piece of text from user input, or throw a 400 error.
export function requiredText(value, label, maxLength = 200) {
  const text = String(value ?? '').trim();
  if (!text) throw httpError(400, `${label} is required`);
  if (text.length > maxLength) throw httpError(400, `${label} must be at most ${maxLength} characters`);
  return text;
}

// Read an optional piece of text (for example a note). Empty input becomes ''.
export function optionalText(value, label, maxLength = 200) {
  const text = String(value ?? '').trim();
  if (text.length > maxLength) throw httpError(400, `${label} must be at most ${maxLength} characters`);
  return text;
}

// Read page and limit from the query string for paginated lists.
export function paging(q, defaultLimit = 10) {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(q.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

// Escape special characters so user input is searched as plain text, not as a regex pattern.
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
