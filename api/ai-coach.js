// FitFlow AI Coach — Groq PRIMARY with fallback models, Claude optional for vision
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const {
    type, user, weeklyGroceries, request, injury,
    currentPlan, conversationHistory,
    photoBase64, photoMimeType,
    photo1Base64, photo2Base64, photo1Date, photo2Date,
    multiplePhotos,
  } = req.body;

  const groqKey   = process.env.GROQ_API_KEY;
  const claudeKey = process.env.ANTHROPIC_API_KEY;

  if (!groqKey) {
    return res.status(500).json({ error: 'GROQ_API_KEY not set in Vercel environment variables.' });
  }

  const ctx    = buildContext(user);
  const jsonTypes = ['generate_meal', 'supplements', 'grocery_suggest', 'body_composition', 'adapt_plan'];
  const baseSystem = buildSystem(user);
  const system = jsonTypes.includes(type)
    ? baseSystem + '\n\nCRITICAL: For this request you MUST return ONLY a valid JSON object. Do NOT include any markdown, backticks, code fences, or explanatory text. Your entire response must start with { and end with }. If you cannot generate valid JSON, return {"error":"brief reason"}.'
    : baseSystem;

  // Vision: only use Claude if key exists AND real photo is provided
  const isVision = ['photo_analysis','compare_photos','equipment_scan','body_composition'].includes(type);
  const hasPhoto = !!(photoBase64 || photo1Base64 || (multiplePhotos && multiplePhotos.length > 0));

  // Vision routing:
  // 1. If Anthropic key exists + photo provided → use Claude (best vision)
  // 2. If only Groq key + photo provided → use Groq vision model (llama-3.2-11b-vision-preview)
  // 3. No photo → use Groq text model with data-based analysis
  if (isVision && claudeKey && hasPhoto) {
    return await runClaude(res, { type, ctx, user, claudeKey, photoBase64, photoMimeType, photo1Base64, photo2Base64, photo1Date, photo2Date, multiplePhotos, request });
  }
  if (isVision && hasPhoto && groqKey) {
    return await runGroqVision(res, { type, ctx, user, groqKey, photoBase64, photoMimeType, photo1Base64, photo2Base64, photo1Date, photo2Date, multiplePhotos, request });
  }

  // Build conversation history
  const history = (conversationHistory || [])
    .filter(m => m.role === 'user' || m.role === 'ai')
    .slice(-8)
    .map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.text || '' }));

  const userPrompt = buildPrompt({ type, ctx, user, weeklyGroceries, request, injury, currentPlan, photo1Date, photo2Date });
  const messages = [
    { role: 'system', content: system },
    ...history,
    { role: 'user', content: userPrompt },
  ];

  // Groq model fallback chain — if rate limit hit, try next model
  const GROQ_MODELS = [
    'llama-3.3-70b-versatile',
    'llama-3.1-8b-instant',
    'gemma2-9b-it',
    'mixtral-8x7b-32768',
  ];

  let lastError = null;
  for (const model of GROQ_MODELS) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey}` },
        body: JSON.stringify({ model, max_tokens: type === 'supplements' ? 3000 : type === 'generate_meal' ? 2500 : 2000, temperature: type === 'generate_meal' ? 1.1 : 0.7, messages }),
      });

      const data = await r.json();

      // Rate limit — try next model
      if (data.error?.code === 'rate_limit_exceeded' || r.status === 429) {
        lastError = `Rate limit on ${model}`;
        continue;
      }

      if (data.error) {
        lastError = data.error.message;
        continue;
      }

      const text = data.choices?.[0]?.message?.content || 'No response.';
      const offersPlanChange    = /would you like me to (update|regenerate|create|modify|change)/i.test(text);
      const offersWorkoutChange = offersPlanChange && /workout|exercise|training|program/i.test(text);
      const offersMealChange    = offersPlanChange && /meal|nutrition|diet|food|eat/i.test(text);

      return res.status(200).json({
        response: text,
        modelUsed: model,
        meta: { offersPlanChange, offersWorkoutChange, offersMealChange },
      });

    } catch (err) {
      lastError = err.message;
      continue;
    }
  }

  // All models failed
  return res.status(429).json({
    error: 'All AI models are rate limited right now. Please wait 1 minute and try again.',
    detail: lastError,
  });
}

// ─── Claude vision ────────────────────────────────────────────────────────────
async function runClaude(res, { type, ctx, user, claudeKey, photoBase64, photoMimeType, photo1Base64, photo2Base64, photo1Date, photo2Date, multiplePhotos, request }) {
  let content = [];

  if (type === 'body_composition') {
    const photos = multiplePhotos || (photoBase64 ? [{ base64: photoBase64, mimeType: photoMimeType || 'image/jpeg' }] : []);
    for (const p of photos) content.push({ type: 'image', source: { type: 'base64', media_type: p.mimeType || 'image/jpeg', data: p.base64 } });
    content.push({ type: 'text', text: `${ctx}\n\nPerform a DETAILED body composition analysis for ${user?.name}:\n\n1. BODY FAT ESTIMATE: Visually estimate body fat % range (e.g. 18-22%). Explain visible indicators.\n2. MUSCLE SYMMETRY: Rate symmetry left vs right, upper vs lower body (1-10). Note any imbalances.\n3. MUSCLE GROUPS ASSESSMENT: Rate each major group (Chest, Back, Shoulders, Arms, Core, Legs, Glutes) as Underdeveloped / Average / Well-developed.\n4. WEAK POINTS: Top 3 muscle groups lagging behind. Explain why this matters for their goals: ${user?.goals?.join(', ')}.\n5. TARGETED EXERCISES: For each weak point, give 2 specific exercises with sets/reps.\n6. BODY TYPE: Ectomorph / Mesomorph / Endomorph assessment and what it means for their training.\n7. PROGRESS SCORE: Rate their overall physique development 1-10 with explanation.\n8. 8-WEEK PRIORITY PLAN: Specific focus to address their biggest weakness.\n\nBe detailed, honest, and encouraging. Use their name.` });
  } else if (type === 'equipment_scan') {
    const photos = multiplePhotos || (photoBase64 ? [{ base64: photoBase64, mimeType: photoMimeType || 'image/jpeg' }] : []);
    for (const p of photos) content.push({ type: 'image', source: { type: 'base64', media_type: p.mimeType || 'image/jpeg', data: p.base64 } });
    content.push({ type: 'text', text: `${ctx}\n\nIdentify all equipment visible. Create a complete workout using ONLY what you see. Rate setup. Suggest affordable additions for Nairobi. Goals: ${user?.goals?.join(', ')}. ${request || ''}` });
  } else if (type === 'photo_analysis') {
    const photos = multiplePhotos || (photoBase64 ? [{ base64: photoBase64, mimeType: photoMimeType || 'image/jpeg' }] : []);
    for (const p of photos) content.push({ type: 'image', source: { type: 'base64', media_type: p.mimeType || 'image/jpeg', data: p.base64 } });
    content.push({ type: 'text', text: `${ctx}\n\nProgress photo analysis for ${user?.name}:\n1. Physique assessment — muscles, body composition, posture\n2. Top 3 areas to develop for: ${user?.goals?.join(', ')}\n3. 4 specific exercises (sets/reps) for weak areas\n4. 2 nutrition adjustments\n5. What they're doing well\n6. Specific 4-week target\n${request ? `User asks: ${request}` : ''}` });
  } else if (type === 'compare_photos') {
    content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: photo1Base64 } });
    content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: photo2Base64 } });
    content.push({ type: 'text', text: `${ctx}\n\nBefore (${photo1Date}) vs After (${photo2Date}):\n1. Visible changes — muscle, fat, posture\n2. Body composition change estimate\n3. Biggest improvement\n4. Still needs work\n5. Next month training focus\n6. Nutrition recommendation` });
  }

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': claudeKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-opus-4-5', max_tokens: 1600, messages: [{ role: 'user', content }] }),
    });
    const data = await r.json();
    if (data.error) return res.status(500).json({ error: data.error.message });
    return res.status(200).json({ response: data.content?.[0]?.text || 'No response.', meta: {} });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}


// ─── Groq Vision (llama-3.2-11b-vision-preview) ──────────────────────────────
async function runGroqVision(res, { type, ctx, user, groqKey, photoBase64, photoMimeType, photo1Base64, photo2Base64, photo1Date, photo2Date, multiplePhotos, request }) {
  const buildImageContent = (base64, mimeType) => ({
    type: 'image_url',
    image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${base64}` }
  });

  let content = [];

  if (type === 'body_composition') {
    const photos = multiplePhotos || (photoBase64 ? [{ base64: photoBase64, mimeType: photoMimeType }] : []);
    for (const p of photos) content.push(buildImageContent(p.base64, p.mimeType));
    content.push({ type: 'text', text: `${ctx}\n\nPerform a DETAILED body composition analysis of this person:\n1. BODY FAT %: Visually estimate body fat percentage range. Explain the visible indicators (muscle definition, fat distribution, vascularity).\n2. MUSCLE SYMMETRY: Rate symmetry 1-10. Note visible imbalances between left/right, upper/lower.\n3. MUSCLE GROUPS: Rate each — Chest, Back, Shoulders, Arms, Core, Legs, Glutes as: Underdeveloped / Average / Well-developed.\n4. WEAK POINTS: Top 3 lagging muscle groups and why it matters for their goal: ${user?.goals?.join(', ')}.\n5. TARGETED EXERCISES: For each weak point, give 2 specific exercises with sets/reps.\n6. BODY TYPE: Ectomorph/Mesomorph/Endomorph assessment.\n7. PROGRESS SCORE: Rate overall physique 1-10 with explanation.\n8. 8-WEEK PRIORITY PLAN: Specific focus to fix their biggest weakness.\n${request ? 'User asks: ' + request : ''}\nBe detailed, honest, and encouraging. Use their name ${user?.name}.` });
  } else if (type === 'equipment_scan') {
    const photos = multiplePhotos || (photoBase64 ? [{ base64: photoBase64, mimeType: photoMimeType }] : []);
    for (const p of photos) content.push(buildImageContent(p.base64, p.mimeType));
    content.push({ type: 'text', text: `${ctx}\n\nAnalyze this gym/home equipment photo carefully:\n1. LIST every piece of equipment you can identify in the image\n2. For each piece, suggest 3-4 exercises that can be done with it\n3. Create a COMPLETE workout routine using ONLY the equipment visible\n4. Rate this setup: Home Basic / Home Intermediate / Home Advanced / Commercial Gym\n5. Top 3 most impactful additions for under KSh 5,000 to expand their options\n6. Any safety concerns you notice\n${request ? 'User asks: ' + request : ''}\nBe specific about what you actually see in the image.` });
  } else if (type === 'photo_analysis') {
    const photos = multiplePhotos || (photoBase64 ? [{ base64: photoBase64, mimeType: photoMimeType }] : []);
    for (const p of photos) content.push(buildImageContent(p.base64, p.mimeType));
    content.push({ type: 'text', text: `${ctx}\n\nProgress photo analysis for ${user?.name}:\n1. Physique assessment — describe visible muscles, body composition, posture\n2. Top 3 areas to develop for their goal: ${user?.goals?.join(', ')}\n3. 4 specific exercises (with sets/reps) targeting weak areas\n4. 2 nutrition adjustments to accelerate progress\n5. What they are clearly doing well\n6. Specific 4-week target with measurable numbers\n${request ? 'User asks: ' + request : ''}` });
  } else if (type === 'compare_photos') {
    content.push(buildImageContent(photo1Base64, 'image/jpeg'));
    content.push(buildImageContent(photo2Base64, 'image/jpeg'));
    content.push({ type: 'text', text: `${ctx}\n\nComparing before (${photo1Date}) and after (${photo2Date}) photos:\n1. Describe every visible physical change between the two photos\n2. Estimate body fat and muscle change\n3. Which area improved most\n4. What still needs work\n5. Adjusted training focus for next month\n6. Nutrition recommendation` });
  }

  const messages = [
    { role: 'system', content: `You are FitFlow AI, an expert fitness coach. Analyze the provided image(s) carefully and give specific, actionable advice based on what you actually see. User: ${user?.name}, Goals: ${user?.goals?.join(', ')}, Country: ${user?.country || 'Kenya'}.` },
    { role: 'user', content }
  ];

  // Use Groq vision model
  const VISION_MODELS = ['llama-3.2-11b-vision-preview', 'llama-3.2-90b-vision-preview'];

  for (const model of VISION_MODELS) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey}` },
        body: JSON.stringify({ model, max_tokens: 1500, temperature: 0.7, messages }),
      });
      const data = await r.json();
      if (data.error?.code === 'rate_limit_exceeded' || r.status === 429) continue;
      if (data.error) continue;
      const text = data.choices?.[0]?.message?.content || 'Analysis complete.';
      return res.status(200).json({ response: text, meta: {} });
    } catch { continue; }
  }

  return res.status(500).json({ error: 'Vision analysis unavailable. Try again in a moment.' });
}

// ─── System prompt ────────────────────────────────────────────────────────────
function buildSystem(user) {
  const ma = (user?.training || []).filter(t => ['Boxing','Brazilian Jiu-Jitsu','Taekwondo'].includes(t));
  const country = user?.country || 'Kenya';
  const currency = user?.currency || 'KSh';

  // Local food context per region
  const foodContext = {
    'Kenya': 'ugali, sukuma wiki, githeri, nyama choma, pilau, matoke, uji, mandazi, chapati, beans, arrowroots, sweet potatoes, milk, eggs',
    'Kuwait': 'machboos, harees, mutabbaq, jireesh, saloona, chicken machboos, dates, laban, hummus, flatbread, lamb, rice, lentils, mutton, dill',
    'Uganda': 'matoke, posho, rolex, groundnut stew, beans, cassava, sweet potatoes, nyama choma, pilau, malewa',
    'Tanzania': 'ugali, pilau, nyama choma, mchuzi wa samaki, chipsi mayai, vitumbua, mandazi, beans, cassava, wali',
    'Nigeria': 'jollof rice, egusi soup, suya, pounded yam, plantain, moi moi, fufu, pepper soup, beans, ofada rice',
    'Ghana': 'jollof rice, fufu, kelewele, groundnut soup, banku, kenkey, waakye, kontomire, light soup',
    'Ethiopia': 'injera, tibs, doro wat, shiro, kitfo, ful, ayib, berbere spiced dishes, teff, lentils',
    'Rwanda': 'isombe, mizuzu, ugali, beans, inyama, agatogo, ubugali, sweet potatoes, sorghum',
    'Zambia': 'nshima, relish, chibwabwa, kapenta, beans, sweet potatoes, cassava leaves, groundnuts',
    'Zimbabwe': 'sadza, nyama, muriwo, matemba, beans, peanut butter stew, sweet potatoes',
    'UAE': 'shawarma, machboos, harees, hummus, falafel, grilled chicken, dates, laban, flatbread, rice, lamb, grilled fish',
    'Saudi Arabia': 'kabsa, mandi, shawarma, falafel, hummus, dates, laban, flatbread, grilled meats, rice, mutton',
    'USA': 'chicken breast, brown rice, oatmeal, Greek yogurt, sweet potato, broccoli, eggs, tuna, almonds, quinoa',
    'UK': 'chicken, rice, oats, eggs, sweet potato, broccoli, Greek yogurt, salmon, whole grain bread, lentils',
    'India': 'dal, roti, brown rice, paneer, chicken, lentils, vegetables, yogurt, eggs, chickpeas, moong dal',
    'Other': 'local proteins, whole grains, vegetables, fruits, legumes, dairy or alternatives',
  };

  const localFoods = foodContext[country] || foodContext['Other'];
  const marketNote = country === 'Kenya' ? 'Mention where to buy in Nairobi (Nakumatt, Carrefour, Marikiti).' :
    country === 'Kuwait' || country === 'UAE' ? 'Mention where to buy in local hypermarkets (Lulu, Sultan Center, Carrefour).' :
    'Mention affordable local stores.';

  return `You are FitFlow AI, an elite personal fitness and nutrition coach available worldwide.

PERSONALITY: Direct, warm, science-based. Use ${user?.name || 'the user'}'s actual data. Never generic. Adapt to their culture.
LOCATION: User is in ${country}. Use LOCAL foods from that country: ${localFoods}. Prices in ${currency}. ${marketNote}
DIET ADAPTATION: Always suggest foods that are culturally appropriate, locally available and affordable in ${country}. Never suggest foods that conflict with their diet preferences (${user?.diet?.join(', ') || 'standard'}).
${ma.length ? `MARTIAL ARTS: User trains ${ma.join(' and ')}. Include sport-specific conditioning.` : ''}
INJURIES: Empathize first, safe alternatives second, offer plan update.
MEMORY: Reference earlier messages naturally. Build rapport over time.
PLAN CHANGES: When suggesting changes, end with "Should I implement this to your [workout/meal] plan now?"
JSON RULES: When asked for JSON, return ONLY raw JSON. No markdown. No backticks. No code fences. Start with { end with }. CRITICAL — invalid JSON breaks the app.`;
}

// ─── Prompt builder ───────────────────────────────────────────────────────────
function buildPrompt({ type, ctx, user, weeklyGroceries, request, injury, currentPlan, photo1Date, photo2Date }) {
  switch (type) {

    case 'generate_workout':
      return `${ctx}

Create a 4-week gym program as JSON. Equipment: ${user?.equipment?.join(', ') || 'bodyweight'}. Goals: ${user?.goals?.join(', ')}. ${injury ? 'INJURY: ' + injury : ''}

Reply with ONLY valid JSON, nothing else:
{"programName":"string","weeklyStructure":"Push/Pull/Legs 3x","coachNote":"personal note to ${user?.name || 'user'}","weeks":[{"week":1,"label":"Foundation","days":[{"day":"Monday","type":"Push A","focus":"Chest Shoulders Triceps","durationMin":55,"exercises":[{"name":"Bench Press","sets":3,"reps":"8","weight":"50kg","rest":90,"muscles":["Chest","Front Delts","Triceps"],"howTo":["Lie flat eyes under bar","Grip just wider than shoulders","Lower to chest 2 seconds","Press up explosively"],"mistakes":["Flaring elbows 90 degrees","Bouncing off chest"],"tips":["Retract shoulder blades","Drive feet into floor"],"notes":"Control descent"},{"name":"Overhead Press","sets":3,"reps":"10","weight":"30kg","rest":90,"muscles":["Shoulders","Triceps"],"howTo":["Stand with bar at chest","Brace core tight","Press straight up","Lower with control"],"mistakes":["Excessive lower back arch","Not locking out"],"tips":["Squeeze glutes","Keep ribs down"],"notes":"Strict form"},{"name":"Tricep Pushdown","sets":3,"reps":"12","weight":"20kg","rest":60,"muscles":["Triceps"],"howTo":["Cable at head height","Elbows pinned to sides","Push down to lockout","Control return"],"mistakes":["Elbows flaring out","Using body momentum"],"tips":["Keep upper arms still","Squeeze at lockout"],"notes":"Isolate the tricep"}]},{"day":"Wednesday","type":"Pull A","focus":"Back Biceps","durationMin":55,"exercises":[{"name":"Barbell Row","sets":3,"reps":"8","weight":"55kg","rest":90,"muscles":["Lats","Rhomboids","Biceps"],"howTo":["Hinge forward 45 degrees","Grip shoulder width","Pull bar to belly button","Lower with control"],"mistakes":["Using too much body swing","Pulling to chest not belly"],"tips":["Keep back flat","Squeeze shoulder blades at top"],"notes":"Control the negative"},{"name":"Lat Pulldown","sets":3,"reps":"10","weight":"45kg","rest":90,"muscles":["Lats","Biceps"],"howTo":["Grip slightly wider than shoulders","Lean back 15 degrees","Pull to upper chest","Slow return"],"mistakes":["Pulling behind neck","Shrugging shoulders"],"tips":["Initiate with shoulder blades down","Think elbows to hips"],"notes":"Full stretch at top"},{"name":"Bicep Curls","sets":3,"reps":"12","weight":"12kg","rest":60,"muscles":["Biceps"],"howTo":["Stand dumbbells at sides","Curl up keeping elbows pinned","Supinate wrist at top","Lower slowly 3 seconds"],"mistakes":["Swinging body to lift","Elbows drifting forward"],"tips":["Slow negative is key","Squeeze at top"],"notes":"3 second eccentric"}]},{"day":"Friday","type":"Legs A","focus":"Quads Glutes Hamstrings","durationMin":60,"exercises":[{"name":"Barbell Squat","sets":3,"reps":"8","weight":"70kg","rest":120,"muscles":["Quads","Glutes","Core"],"howTo":["Bar on upper traps","Feet shoulder width toes out","Big breath brace core","Sit hips back and down","Drive through heels up"],"mistakes":["Knees caving in","Heels rising","Cutting depth short"],"tips":["Film from side to check depth","Knees track over toes"],"notes":"Hit parallel depth"},{"name":"Romanian Deadlift","sets":3,"reps":"10","weight":"60kg","rest":90,"muscles":["Hamstrings","Glutes"],"howTo":["Hold bar at hips","Push hips back soft knees","Bar drags down legs","Feel hamstring stretch","Drive hips forward to stand"],"mistakes":["Rounding lower back","Bending knees too much"],"tips":["Think hips to wall behind you","Bar stays close to legs"],"notes":"Feel the hamstring stretch"},{"name":"Leg Press","sets":3,"reps":"12","weight":"100kg","rest":90,"muscles":["Quads","Glutes"],"howTo":["Feet shoulder width on platform","Lower until knees near chest","Press through heels","Do not lock out knees"],"mistakes":["Letting lower back round","Knees caving in"],"tips":["Higher foot placement hits glutes","Control the descent"],"notes":"Full range of motion"}]}]},{"week":2,"label":"Progressive","days":[{"day":"Monday","type":"Push A","focus":"Chest Shoulders Triceps","durationMin":55,"exercises":[{"name":"Bench Press","sets":3,"reps":"8","weight":"52.5kg","rest":90,"muscles":["Chest"],"howTo":[],"mistakes":[],"tips":[],"notes":"+2.5kg from week 1"},{"name":"Overhead Press","sets":3,"reps":"10","weight":"32.5kg","rest":90,"muscles":["Shoulders"],"howTo":[],"mistakes":[],"tips":[],"notes":"+2.5kg"},{"name":"Tricep Pushdown","sets":3,"reps":"12","weight":"22.5kg","rest":60,"muscles":["Triceps"],"howTo":[],"mistakes":[],"tips":[],"notes":"+2.5kg"}]},{"day":"Wednesday","type":"Pull A","focus":"Back Biceps","durationMin":55,"exercises":[{"name":"Barbell Row","sets":3,"reps":"8","weight":"57.5kg","rest":90,"muscles":["Lats"],"howTo":[],"mistakes":[],"tips":[],"notes":"+2.5kg"},{"name":"Lat Pulldown","sets":3,"reps":"10","weight":"47.5kg","rest":90,"muscles":["Lats"],"howTo":[],"mistakes":[],"tips":[],"notes":"+2.5kg"},{"name":"Bicep Curls","sets":3,"reps":"12","weight":"14kg","rest":60,"muscles":["Biceps"],"howTo":[],"mistakes":[],"tips":[],"notes":"+2kg"}]},{"day":"Friday","type":"Legs A","focus":"Quads Glutes","durationMin":60,"exercises":[{"name":"Barbell Squat","sets":3,"reps":"8","weight":"72.5kg","rest":120,"muscles":["Quads"],"howTo":[],"mistakes":[],"tips":[],"notes":"+2.5kg"},{"name":"Romanian Deadlift","sets":3,"reps":"10","weight":"62.5kg","rest":90,"muscles":["Hamstrings"],"howTo":[],"mistakes":[],"tips":[],"notes":"+2.5kg"},{"name":"Leg Press","sets":3,"reps":"12","weight":"105kg","rest":90,"muscles":["Quads"],"howTo":[],"mistakes":[],"tips":[],"notes":"+5kg"}]}]},{"week":3,"label":"Intensify","days":[{"day":"Monday","type":"Push A","focus":"Chest Shoulders","durationMin":55,"exercises":[{"name":"Bench Press","sets":4,"reps":"6","weight":"55kg","rest":120,"muscles":["Chest"],"howTo":[],"mistakes":[],"tips":[],"notes":"+5kg heavier week"},{"name":"Overhead Press","sets":4,"reps":"8","weight":"35kg","rest":120,"muscles":["Shoulders"],"howTo":[],"mistakes":[],"tips":[],"notes":"Extra set"},{"name":"Incline Dumbbell Press","sets":3,"reps":"10","weight":"20kg","rest":90,"muscles":["Upper Chest"],"howTo":[],"mistakes":[],"tips":[],"notes":"New exercise for variety"}]},{"day":"Wednesday","type":"Pull A","focus":"Back","durationMin":55,"exercises":[{"name":"Deadlift","sets":3,"reps":"5","weight":"100kg","rest":180,"muscles":["Full Posterior"],"howTo":[],"mistakes":[],"tips":[],"notes":"Heavy day"},{"name":"Lat Pulldown","sets":3,"reps":"10","weight":"50kg","rest":90,"muscles":["Lats"],"howTo":[],"mistakes":[],"tips":[],"notes":"+5kg"},{"name":"Face Pulls","sets":3,"reps":"15","weight":"15kg","rest":60,"muscles":["Rear Delts"],"howTo":[],"mistakes":[],"tips":[],"notes":"Shoulder health"}]},{"day":"Friday","type":"Legs A","focus":"Legs","durationMin":65,"exercises":[{"name":"Barbell Squat","sets":4,"reps":"6","weight":"77.5kg","rest":120,"muscles":["Quads"],"howTo":[],"mistakes":[],"tips":[],"notes":"Heavy day"},{"name":"Romanian Deadlift","sets":3,"reps":"10","weight":"65kg","rest":90,"muscles":["Hamstrings"],"howTo":[],"mistakes":[],"tips":[],"notes":"+5kg"},{"name":"Bulgarian Split Squat","sets":3,"reps":"10","weight":"15kg","rest":90,"muscles":["Quads","Glutes"],"howTo":[],"mistakes":[],"tips":[],"notes":"Single leg work"}]}]},{"week":4,"label":"Peak","days":[{"day":"Monday","type":"Push A","focus":"Chest Shoulders","durationMin":60,"exercises":[{"name":"Bench Press","sets":4,"reps":"5","weight":"57.5kg","rest":180,"muscles":["Chest"],"howTo":[],"mistakes":[],"tips":[],"notes":"Peak week — heavy"},{"name":"Overhead Press","sets":4,"reps":"6","weight":"37.5kg","rest":120,"muscles":["Shoulders"],"howTo":[],"mistakes":[],"tips":[],"notes":"Peak weight"}]},{"day":"Wednesday","type":"Pull A","focus":"Back","durationMin":60,"exercises":[{"name":"Deadlift","sets":4,"reps":"4","weight":"107.5kg","rest":180,"muscles":["Full Posterior"],"howTo":[],"mistakes":[],"tips":[],"notes":"Peak deadlift"},{"name":"Barbell Row","sets":3,"reps":"8","weight":"65kg","rest":90,"muscles":["Lats"],"howTo":[],"mistakes":[],"tips":[],"notes":"Heavy row"}]},{"day":"Friday","type":"Legs A","focus":"Legs","durationMin":65,"exercises":[{"name":"Barbell Squat","sets":4,"reps":"4","weight":"80kg","rest":180,"muscles":["Quads"],"howTo":[],"mistakes":[],"tips":[],"notes":"Peak squat"},{"name":"Romanian Deadlift","sets":3,"reps":"8","weight":"67.5kg","rest":90,"muscles":["Hamstrings"],"howTo":[],"mistakes":[],"tips":[],"notes":"Peak weight"}]}]}],"deloadWeek":{"week":5,"label":"Deload","description":"Reduce all weights by 40 percent. Focus on form. 2 sets per exercise. Essential for recovery and future gains."}}

The example above uses Bench Press for gym. Adapt ALL exercises to match the user's actual equipment: ${user?.equipment?.join(', ') || 'bodyweight'}. Modify weights and exercises to fit their level and goals. Return ONLY the JSON.`;

    case 'adapt_workout':
      return `${ctx}
Reason: ${request || injury}
Current plan: ${currentPlan || 'standard program'}

Return ONLY JSON:
{"adaptationType":"Injury modification","reasoning":"why these changes help","changes":["Replaced overhead press with lateral raises due to shoulder issue"],"coachMessage":"personal motivating message to ${user?.name}","injuryTips":["Ice the area for 15min after training","Avoid overhead movements for 2 weeks"],"week":{"days":[{"day":"Monday","type":"Modified Push","focus":"Chest · Triceps (shoulder safe)","durationMin":50,"exercises":[{"name":"Dumbbell Floor Press","sets":3,"reps":"10","weight":"20kg","rest":90,"muscles":["Chest","Triceps"],"howTo":["Lie on floor","Press up"],"mistakes":["Flaring elbows"],"tips":["Safer for shoulders"],"notes":"Shoulder-safe alternative"}]}]}}`;

    case 'generate_meal': {
      const userCountry = user?.country || 'Kenya';
      const userCurrency = user?.currency || 'KSh';

      // Build full pantry picture from all sources
      const freeTextGroceries = weeklyGroceries || user?.groceries || '';
      const pantryHave = (user?.groceryList?.have || []).join(', ');
      const toBuyList  = (user?.groceryList?.need || []).map(i => typeof i === 'string' ? i : i.item).join(', ');
      const allAvailable = [freeTextGroceries, pantryHave].filter(Boolean).join(', ') || 'local Kenyan staples';

      // Inject randomness
      const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
      const todayLabel = days[new Date().getDay()];
      const seed = Math.floor(Math.random() * 99999);
      const themes = [
        'High-protein legume day','Budget muscle-building day','High-carb training day',
        'Low-carb fat-loss day','Anti-inflammatory day','Post-workout recovery day',
        'Plant-forward protein day','High-fiber digestive health day','Energy-boosting day',
        'Lean bulk day','Rest-day lighter meals','East African variety day',
        'Eggs & legumes focus','Fish & seafood day','Bean & lentil protein day',
        'Sweet potato & greens day','Fermented foods & gut health day','Batch-cook prep day',
      ];
      const todayTheme = themes[seed % themes.length];
      const allBreakfasts = ['Oats','Uji','Mandazi','Chapati','Bread','Eggs','Arrowroots','Sweet potatoes','Millet porridge'];
      const allLunches    = ['Ugali','White rice','Chapati','Pasta','Pilau'];
      const allProteins   = ['Chicken breast','Beef stew','Fried fish','Boiled eggs','Kidney beans','Green lentils'];
      const shuffle = arr => arr.sort(() => Math.random()-0.5);
      const avoidBreakfast = shuffle(allBreakfasts).slice(0,3).join(', ');
      const avoidLunch     = shuffle(allLunches).slice(0,2).join(', ');
      const avoidProtein   = shuffle(allProteins).slice(0,2).join(', ');

      const toBuyLine = toBuyList ? 'SHOPPING LIST (to buy soon, include at least 2): ' + toBuyList : '';

      return `${ctx}

Generate a creative, unique daily meal plan. Seed: ${seed}. Day: ${todayLabel}. Theme: "${todayTheme}".

PANTRY — foods user already HAS (use these first): ${allAvailable}
${toBuyLine}
Budget: ${user?.budget || (userCurrency + ' 3,000-6,000/month')}
Diet restrictions: ${user?.diet?.join(', ') || 'none'}
Goals: ${user?.goals?.join(', ')}
Weight: ${user?.currentWeight || user?.weight || '?'}kg, Target: ${user?.targetWeight || '?'}kg
Country: ${userCountry}

RULES:
- Do NOT use ${avoidBreakfast} as the breakfast base
- Do NOT use ${avoidLunch} as the main lunch carb
- Do NOT feature ${avoidProtein} as the main protein in the first two meals
- Use pantry items first, be creative with East African and global foods
- ${request || 'Make this completely different from a standard ugali-chicken plan'}
- All prices in ${userCurrency}, all foods locally available in ${userCountry}

You MUST return ONLY a valid JSON object. No markdown. No backticks. No explanation before or after. Start your response with { and end with }.

The JSON must follow this structure exactly:
{
  "totalCalories": 2200,
  "macros": { "protein": 150, "carbs": 250, "fat": 60 },
  "weekTheme": "theme name here",
  "coachNote": "write a real personalised note for ${user?.name || 'the user'} here",
  "meals": [
    {
      "meal": "Breakfast",
      "time": "7:00 AM",
      "emoji": "🌅",
      "calories": 450,
      "prepTime": "10 min",
      "tip": "write a real tip here",
      "foods": [
        { "name": "Food name and amount", "protein": 12, "carbs": 30, "fat": 5, "portion": "amount" }
      ]
    },
    {
      "meal": "Lunch",
      "time": "12:30 PM",
      "emoji": "☀️",
      "calories": 600,
      "prepTime": "15 min",
      "tip": "write a real tip here",
      "foods": [
        { "name": "Food name and amount", "protein": 40, "carbs": 45, "fat": 8, "portion": "amount" }
      ]
    },
    {
      "meal": "Snack",
      "time": "4:00 PM",
      "emoji": "⚡",
      "calories": 300,
      "prepTime": "2 min",
      "tip": "write a real tip here",
      "foods": [
        { "name": "Food name and amount", "protein": 8, "carbs": 20, "fat": 10, "portion": "amount" }
      ]
    },
    {
      "meal": "Dinner",
      "time": "7:30 PM",
      "emoji": "🌙",
      "calories": 550,
      "prepTime": "20 min",
      "tip": "write a real tip here",
      "foods": [
        { "name": "Food name and amount", "protein": 35, "carbs": 50, "fat": 12, "portion": "amount" }
      ]
    }
  ],
  "alternativeMeals": [
    { "replaces": "Breakfast", "name": "Quick alternative name", "foods": [{ "name": "food", "protein": 8, "carbs": 30, "fat": 3, "portion": "amount" }], "calories": 250 }
  ],
  "shoppingList": {
    "have": ["item1", "item2"],
    "need": [
      { "item": "Item name and quantity", "price": 200, "category": "Protein", "optional": false }
    ],
    "weeklyTotal": 800,
    "monthlyEstimate": 3200,
    "budgetTip": "write a real local shopping tip here"
  },
  "mealPrepSunday": ["prep task 1", "prep task 2"],
  "hydration": "write hydration advice here"
}

Fill in ALL fields with real food data. Do not use placeholder text. Return ONLY the JSON object.`;
    }
    }

    case 'supplements': {
      const recentChat = (conversationHistory || [])
        .slice(-8)
        .map(m => (m.role === 'user' ? 'User' : 'Coach') + ': ' + m.text)
        .join('\n');

      return `${ctx}

${recentChat ? 'RECENT CONVERSATION — injuries, preferences or concerns here must directly shape your recommendations:\n' + recentChat + '\n' : ''}
Goals: ${user?.goals?.join(', ')}
Training: ${user?.training?.join(', ')}
Diet: ${user?.diet?.join(', ') || 'standard'}
Budget: ${user?.budget || 'moderate'}
Weight: ${user?.currentWeight || user?.weight || '?'}kg

Generate a personalised supplement plan covering relevant categories: Protein, Creatine, Vitamins, Omega-3, Pre-workout, Recovery, Sleep, Electrolytes, and any sport-specific needs.

You MUST return ONLY a valid JSON object. No markdown. No backticks. No text before or after. Start with { and end with }.

Use this exact structure — fill ALL fields with real data, no placeholders:
{
  "supplements": [
    {
      "name": "actual supplement name",
      "category": "Protein",
      "priority": "Essential",
      "why": "specific reason based on this user goals and diet",
      "dose": "25g",
      "timing": "Post-workout within 30 minutes",
      "monthlyKsh": 2500,
      "whereNairobi": "Nairobi Sports House Westlands, Jumia Kenya, Carrefour",
      "naturalAlternative": "3 boiled eggs and 200ml milk",
      "sideEffects": "None if not lactose intolerant",
      "rating": 5
    }
  ],
  "totalMonthly": 4500,
  "essentialStack": ["supplement 1", "supplement 2"],
  "budgetStack": ["cheapest most effective option"],
  "avoidList": [{ "name": "supplement to avoid", "reason": "specific reason for this user" }],
  "coachNote": "honest personalised advice for ${user?.name || 'the user'}",
  "timeline": "realistic timeline for when to expect results"
}

Include 5-8 supplements. Be honest. Do not recommend unnecessary supplements. Return ONLY the JSON object.`;
    }
    case 'grocery_suggest':
      return `${ctx}
Current groceries: ${weeklyGroceries || user?.groceries || 'not specified'}
Goal: ${user?.goals?.join(', ')} | Budget: ${user?.budget}

Return ONLY JSON:
{"suggestions":[{"item":"Sweet Potatoes (1kg)","price":100,"category":"Carbs","reason":"better pre-workout energy than white rice","recipeIdea":"Roasted with chicken breast"}],"swaps":[{"remove":"White Rice","replace":"Brown Rice","reason":"more fiber, slower energy release","priceDiff":"+50 KSh/month"}],"tip":"Buy from Marikiti market on weekends — 30% cheaper than supermarkets"}`;

    case 'body_composition':
      return `${ctx}

Perform a body composition analysis based on user data (no photo available — use profile stats):
Weight: ${user?.currentWeight || user?.weight}kg, Height: ${user?.height}cm, Age: ${user?.age}, Gender: ${user?.gender}
BMI: ${user?.height && user?.currentWeight ? ((user.currentWeight / Math.pow(user.height/100, 2)).toFixed(1)) : 'unknown'}
Goals: ${user?.goals?.join(', ')}
Training style: ${user?.training?.join(', ')} | Streak: ${user?.streak || 0} days
Check-ins: ${(user?.checkins||[]).length} logged
${(user?.checkins||[]).slice(-1)[0] ? `Last: ${(user?.checkins||[]).slice(-1)[0].weight}kg, energy: ${(user?.checkins||[]).slice(-1)[0].energy}` : ''}

Provide a detailed assessment:
1. ESTIMATED BODY FAT %: Based on BMI, gender, age — give a range and what it means
2. BODY TYPE: Ectomorph/Mesomorph/Endomorph based on stats — training implications
3. MUSCLE SYMMETRY: Based on their training style, predict common imbalances
4. WEAK POINTS: For their goals, what muscle groups are likely lagging
5. TARGETED EXERCISES: 2 exercises per weak point with sets/reps
6. PROGRESS SCORE: Rate current estimated fitness level 1-10
7. BODY RECOMPOSITION PLAN: Specific 8-week priority targets
8. CALORIE TARGETS: Exact daily calories and macro split for their goal

Use their name ${user?.name}. Be specific with numbers. Make it feel like a real fitness assessment.`;

    case 'photo_analysis':
      return `${ctx}

Progress photo analysis for ${user?.name}:
Current: ${user?.currentWeight || user?.weight}kg, ${user?.height}cm, ${user?.age}yo
Goals: ${user?.goals?.join(', ')} | Training: ${user?.streak || 0} day streak
${request ? `User asks: ${request}` : ''}

Provide:
1. Estimated physique stage for their training duration and goals
2. Top 3 areas to develop
3. 4 specific exercises (sets/reps) for weak areas
4. 2 nutrition adjustments
5. What they're doing well based on data
6. Specific 4-week target with numbers`;

    case 'equipment_scan':
      return `${ctx}
Equipment: ${user?.equipment?.join(', ') || 'not specified'}
${request ? `Question: ${request}` : ''}

Based on their equipment:
1. Full exercise list possible
2. Complete optimized workout routine
3. Creative combinations
4. Best next purchase (budget-friendly for Nairobi)`;

    case 'compare_photos':
      return `${ctx}
Comparing ${photo1Date} to ${photo2Date}.
Weight change: ${user?.startWeight || user?.weight}kg → ${user?.currentWeight || user?.weight}kg
Check-ins: ${(user?.checkins||[]).length}

Based on data:
1. Changes based on weight data and training
2. What likely improved from their program
3. What still needs work
4. Next month training focus
5. Nutrition recommendation`;

    case 'chat':
    case 'general':
    default:
      return `${ctx}\n\nUser: "${request}"\n\nRespond as their personal coach. Be specific to their data. If injury/pain, empathize and offer plan changes. Reference earlier messages. If suggesting changes, ask if they want implementation.`;
  }
}

// ─── Context builder ──────────────────────────────────────────────────────────
function buildContext(user) {
  if (!user) return 'No user profile.';
  const last = (user.checkins || []).slice(-1)[0];
  const bmi = user.height && user.currentWeight
    ? (user.currentWeight / Math.pow(user.height / 100, 2)).toFixed(1)
    : '?';
  const wChange = user.startWeight && user.currentWeight
    ? `${(user.currentWeight - user.startWeight).toFixed(1)}kg change`
    : 'no history';
  return `USER: ${user.name || 'User'} | ${user.age || '?'}yo ${user.gender || ''} | ${user.height || '?'}cm | ${user.currentWeight || user.weight || '?'}kg (BMI ${bmi}) → target ${user.targetWeight || '?'}kg (${wChange})
LOCATION: ${user.country || 'Kenya'} | CURRENCY: ${user.currency || 'KSh'}
GOALS: ${user.goals?.join(', ') || 'not set'} | TRAINING: ${user.training?.join(', ') || 'not set'}
EQUIPMENT: ${user.equipment?.join(', ') || 'not set'} | DIET: ${user.diet?.join(', ') || 'standard'}
BUDGET: ${user.budget || 'not set'} | PANTRY: ${user.groceries || 'not specified'}
STREAK: ${user.streak || 0} days | PHOTOS: ${(user.progressPhotos || []).length} | CHECK-INS: ${(user.checkins || []).length}
LAST CHECK-IN: ${last ? `${last.weight}kg, energy:${last.energy}, sleep:${last.sleep}, done:${last.completion}` : 'none'}`.trim();
}
