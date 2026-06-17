// Robust AI response parser — extracts JSON from anywhere in the response

export function extractJSON(text) {
  if (!text) return null;

  // Strip markdown code fences
  let clean = text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/gi, '')
    .trim();

  // Try direct parse first
  try { return JSON.parse(clean); } catch {}

  // Find the first { and try to extract balanced JSON
  const start = clean.indexOf('{');
  if (start === -1) return null;

  // Walk forward counting braces to find the matching closing brace
  let depth = 0;
  let inString = false;
  let escape = false;
  let end = -1;

  for (let i = start; i < clean.length; i++) {
    const ch = clean[i];
    if (escape) { escape = false; continue; }
    if (ch === '\\' && inString) { escape = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === '{') depth++;
    if (ch === '}') {
      depth--;
      if (depth === 0) { end = i; break; }
    }
  }

  if (end !== -1) {
    try { return JSON.parse(clean.slice(start, end + 1)); } catch {}
  }

  // Last resort: try each { to } substring
  let pos = 0;
  while (pos < clean.length) {
    const s = clean.indexOf('{', pos);
    if (s === -1) break;
    const e = clean.lastIndexOf('}');
    if (e <= s) break;
    try { return JSON.parse(clean.slice(s, e + 1)); } catch {}
    pos = s + 1;
  }

  return null;
}

export function parseWorkoutPlan(response) {
  const data = extractJSON(response);
  if (data && (data.weeks !== undefined || data.programName)) return data;
  return {
    programName: 'Your AI Program',
    coachNote: '',
    rawText: response?.replace(/```json|```/gi, '').trim() || response,
    weeks: [],
  };
}

export function parseMealPlan(response) {
  const data = extractJSON(response);
  if (data && (data.meals !== undefined || data.totalCalories)) return data;
  return {
    totalCalories: '',
    weekTheme: 'This Week',
    coachNote: '',
    rawText: response?.replace(/```json|```/gi, '').trim() || response,
    meals: [],
    macros: {},
    shoppingList: { have: [], need: [], weeklyTotal: 0 },
  };
}

export function parseSupplements(response) {
  const data = extractJSON(response);
  if (data && data.supplements) return data;
  return { rawText: response?.replace(/```json|```/gi, '').trim() || response, supplements: [] };
}

export function parseAdaptedPlan(response) {
  const data = extractJSON(response);
  if (data) return data;
  return { rawText: response?.replace(/```json|```/gi, '').trim() || response };
}
