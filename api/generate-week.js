export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const {
    user, weekNumber, previousWeek, injury, request: userRequest,
    splitName, splitStructure, trainingDays, daysPerWeek,
  } = req.body;

  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) return res.status(500).json({ error: 'GROQ_API_KEY not set' });

  const equipment  = user?.equipment?.join(', ') || 'barbell, dumbbells, cables';
  const goals      = user?.goals?.join(', ') || 'general fitness';
  const training   = user?.training?.join(', ') || 'gym';
  const name       = user?.name || 'User';
  const weight     = user?.currentWeight || user?.weight || 70;
  const targetWeight = user?.targetWeight || weight;
  const country    = user?.country || 'Kenya';
  const days       = parseInt(daysPerWeek) || 3;
  const isDeload   = weekNumber === 5;

  // Build the actual training days list
  const actualDays = trainingDays?.length
    ? trainingDays
    : days === 2 ? ['Monday','Thursday']
    : days === 3 ? ['Monday','Wednesday','Friday']
    : days === 4 ? ['Monday','Tuesday','Thursday','Friday']
    : days === 5 ? ['Monday','Tuesday','Wednesday','Friday','Saturday']
    : days === 6 ? ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
    : ['Monday','Wednesday','Friday'];

  const splitDesc = splitName
    ? `${splitName} (${splitStructure}) — ${days} days/week on: ${actualDays.join(', ')}`
    : `Full Body — ${days} days/week on: ${actualDays.join(', ')}`;

  const weekLabels = ['Foundation','Progressive','Intensify','Peak'];
  const weekLabel  = weekLabels[weekNumber - 1] || `Week ${weekNumber}`;

  const progressNote = weekNumber === 1
    ? 'Week 1: establish baseline weights — perfect form priority'
    : `Week ${weekNumber}: increase all compound lifts by 2.5kg from week ${weekNumber - 1}`;

  const prevNote = previousWeek
    ? 'Previous week: ' + previousWeek.map(d => d.day + ': ' + (d.exercises || []).map(e => e.name + ' ' + e.weight).join(', ')).join(' | ')
    : '';

  const prompt = isDeload
    ? `Create a deload/recovery week for ${name}. Equipment: ${equipment}. Goals: ${goals}. Days: ${actualDays.join(', ')}.
Return ONLY a valid JSON object — no markdown, no backticks, no explanation:
{"week":5,"label":"Deload Week","description":"Reduce all weights by 40%, focus on form and recovery.","days":[{"day":"Monday","type":"Active Recovery","emoji":"🔄","focus":"Light movement","durationMin":35,"exercises":[{"name":"Light Goblet Squat","sets":2,"reps":"10","weight":"light","rest":60,"muscles":["Quads","Glutes"],"emoji":"🦵","howTo":["Hold light weight at chest","Squat to parallel","Stand slowly"],"mistakes":["Going too heavy"],"tips":["Recovery week — feel the movement"],"notes":"50% of normal weight"}]}]}`
    : `You are a professional strength & conditioning coach. Build week ${weekNumber} of a 4-week progressive overload program.

ATHLETE: ${name}
GOALS: ${goals}
TRAINING: ${training}
EQUIPMENT: ${equipment}
SPLIT: ${splitDesc}
BODY: ${weight}kg → Target ${targetWeight}kg
COUNTRY: ${country}
${injury ? 'INJURY — AVOID: ' + injury : ''}
${userRequest ? 'SPECIAL REQUEST: ' + userRequest : ''}
${prevNote}
PROGRESSION: ${progressNote}

CRITICAL RULES:
1. Generate EXACTLY ${days} day objects — one for EACH of these days: ${actualDays.join(', ')}
2. Each day MUST match the split (e.g. if 4-day Upper/Lower: Mon=Upper, Tue=Lower, Thu=Upper, Fri=Lower)
3. Each day needs 4-6 exercises with sets, reps, weight, rest, muscles, emoji, howTo (4 steps), mistakes (2-3), tips (2-3)
4. Progressive overload: increase weights by 2.5kg each week on compound lifts
5. Return ONLY valid JSON — no markdown, no backticks, no explanation before or after

JSON format (follow this structure exactly, with ${days} day objects):
{"week":${weekNumber},"label":"${weekLabel}","days":[{"day":"${actualDays[0]}","type":"[split type]","emoji":"💪","focus":"[muscle groups]","durationMin":55,"exercises":[{"name":"[Exercise]","sets":3,"reps":"8","weight":"[Xkg]","rest":90,"muscles":["Primary","Secondary"],"emoji":"🏋️","howTo":["step 1","step 2","step 3","step 4"],"mistakes":["mistake 1","mistake 2"],"tips":["tip 1","tip 2"],"notes":"[progression note]"}]}]}`;

  const MODELS = [
    'llama-3.3-70b-versatile',
    'llama-3.1-70b-versatile',
    'llama-3.1-8b-instant',
    'gemma2-9b-it',
  ];

  // Try all models in parallel — use whichever responds first successfully
  const tryModel = async (model) => {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
      body: JSON.stringify({
        model,
        max_tokens: 4000,
        temperature: 0.2,
        messages: [
          { role: 'system', content: `You are a fitness program generator. Output ONLY valid JSON. No markdown. No backticks. No text before or after the JSON. The user wants EXACTLY ${days} training days.` },
          { role: 'user', content: prompt },
        ],
      }),
    });
    const data = await r.json();
    if (data.error || r.status === 429) throw new Error(data.error?.message || 'rate limited');
    const text = data.choices?.[0]?.message?.content || '';
    return parseJSON(text);
  };

  // Try models sequentially but with fast fallback
  for (const model of MODELS) {
    try {
      const week = await Promise.race([
        tryModel(model),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 25000)),
      ]);

      if (week && Array.isArray(week.days)) {
        // Validate day count matches what was requested
        if (week.days.length < days) {
          // AI returned fewer days than requested — pad with the missing days
          const existingDays = week.days.map(d => d.day);
          const missingDays = actualDays.filter(d => !existingDays.includes(d));
          for (const missing of missingDays) {
            week.days.push(buildFallbackDay(missing, week.days.length, days, weekNumber));
          }
        }
        return res.status(200).json({ week, modelUsed: model });
      }
    } catch (e) {
      console.log(`[generate-week] Model ${model} failed: ${e.message}`);
      continue;
    }
  }

  // All models failed — return a proper fallback with the correct number of days
  return res.status(200).json({
    week: buildFallbackWeek(weekNumber, weekLabel, actualDays, days),
    modelUsed: 'fallback',
    fallback: true,
  });
}

function parseJSON(text) {
  const clean = text.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
  try { return JSON.parse(clean); } catch {}
  const start = clean.indexOf('{');
  const end   = clean.lastIndexOf('}');
  if (start !== -1 && end !== -1) {
    try { return JSON.parse(clean.slice(start, end + 1)); } catch {}
  }
  return null;
}

function buildFallbackDay(day, index, totalDays, weekNumber) {
  const multiplier = 1 + (weekNumber - 1) * 0.05;
  const splitTypes = {
    2: ['Full Body A', 'Full Body B'],
    3: ['Push', 'Pull', 'Legs'],
    4: ['Upper A', 'Lower A', 'Upper B', 'Lower B'],
    5: ['Push A', 'Pull A', 'Legs', 'Upper', 'Full Body'],
    6: ['Push A', 'Pull A', 'Legs A', 'Push B', 'Pull B', 'Legs B'],
  };
  const types = splitTypes[totalDays] || splitTypes[3];
  const type  = types[index % types.length];

  const exerciseSets = {
    'Push': [
      { name:'Bench Press', sets:3, reps:'8', weight: Math.round(50*multiplier)+'kg', rest:90, muscles:['Chest','Triceps'], emoji:'🏋️' },
      { name:'Overhead Press', sets:3, reps:'10', weight: Math.round(30*multiplier)+'kg', rest:90, muscles:['Shoulders'], emoji:'💪' },
      { name:'Incline Dumbbell Press', sets:3, reps:'12', weight: Math.round(18*multiplier)+'kg', rest:75, muscles:['Upper Chest'], emoji:'📈' },
      { name:'Lateral Raises', sets:3, reps:'15', weight: Math.round(8*multiplier)+'kg', rest:60, muscles:['Side Delts'], emoji:'🦾' },
      { name:'Tricep Pushdown', sets:3, reps:'15', weight: Math.round(20*multiplier)+'kg', rest:60, muscles:['Triceps'], emoji:'💥' },
    ],
    'Pull': [
      { name:'Barbell Row', sets:3, reps:'8', weight: Math.round(55*multiplier)+'kg', rest:90, muscles:['Lats','Biceps'], emoji:'🏋️' },
      { name:'Lat Pulldown', sets:3, reps:'10', weight: Math.round(45*multiplier)+'kg', rest:90, muscles:['Lats'], emoji:'⬇️' },
      { name:'Face Pulls', sets:3, reps:'15', weight:'15kg', rest:60, muscles:['Rear Delts'], emoji:'🎯' },
      { name:'Bicep Curls', sets:3, reps:'12', weight: Math.round(12*multiplier)+'kg', rest:60, muscles:['Biceps'], emoji:'💪' },
    ],
    'Legs': [
      { name:'Barbell Squat', sets:3, reps:'8', weight: Math.round(70*multiplier)+'kg', rest:120, muscles:['Quads','Glutes'], emoji:'👑' },
      { name:'Romanian Deadlift', sets:3, reps:'10', weight: Math.round(60*multiplier)+'kg', rest:90, muscles:['Hamstrings'], emoji:'🔥' },
      { name:'Leg Press', sets:3, reps:'12', weight: Math.round(100*multiplier)+'kg', rest:90, muscles:['Quads'], emoji:'💪' },
      { name:'Leg Curl', sets:3, reps:'12', weight: Math.round(35*multiplier)+'kg', rest:60, muscles:['Hamstrings'], emoji:'🦿' },
      { name:'Calf Raises', sets:4, reps:'15', weight:'bodyweight', rest:45, muscles:['Calves'], emoji:'👟' },
    ],
    'Upper A': [
      { name:'Bench Press', sets:4, reps:'6', weight: Math.round(55*multiplier)+'kg', rest:120, muscles:['Chest'], emoji:'🏋️' },
      { name:'Barbell Row', sets:4, reps:'6', weight: Math.round(55*multiplier)+'kg', rest:120, muscles:['Back'], emoji:'💪' },
      { name:'Overhead Press', sets:3, reps:'8', weight: Math.round(32*multiplier)+'kg', rest:90, muscles:['Shoulders'], emoji:'🏆' },
      { name:'Lat Pulldown', sets:3, reps:'10', weight: Math.round(45*multiplier)+'kg', rest:90, muscles:['Lats'], emoji:'⬇️' },
    ],
    'Upper B': [
      { name:'Incline Press', sets:4, reps:'8', weight: Math.round(45*multiplier)+'kg', rest:90, muscles:['Upper Chest'], emoji:'📈' },
      { name:'Cable Row', sets:4, reps:'10', weight: Math.round(50*multiplier)+'kg', rest:90, muscles:['Mid Back'], emoji:'🔙' },
      { name:'Dumbbell Shoulder Press', sets:3, reps:'10', weight: Math.round(20*multiplier)+'kg', rest:75, muscles:['Shoulders'], emoji:'💪' },
      { name:'Bicep Curls', sets:3, reps:'12', weight: Math.round(12*multiplier)+'kg', rest:60, muscles:['Biceps'], emoji:'💥' },
      { name:'Tricep Dips', sets:3, reps:'12', weight:'bodyweight', rest:60, muscles:['Triceps'], emoji:'🦾' },
    ],
    'Lower A': [
      { name:'Barbell Squat', sets:4, reps:'6', weight: Math.round(75*multiplier)+'kg', rest:120, muscles:['Quads','Glutes'], emoji:'👑' },
      { name:'Romanian Deadlift', sets:3, reps:'8', weight: Math.round(65*multiplier)+'kg', rest:90, muscles:['Hamstrings'], emoji:'🔥' },
      { name:'Leg Press', sets:3, reps:'10', weight: Math.round(110*multiplier)+'kg', rest:90, muscles:['Quads'], emoji:'💪' },
      { name:'Calf Raises', sets:4, reps:'15', weight:'bodyweight', rest:45, muscles:['Calves'], emoji:'👟' },
    ],
    'Lower B': [
      { name:'Deadlift', sets:4, reps:'5', weight: Math.round(80*multiplier)+'kg', rest:150, muscles:['Hamstrings','Glutes','Back'], emoji:'🏋️' },
      { name:'Leg Curl', sets:3, reps:'12', weight: Math.round(35*multiplier)+'kg', rest:60, muscles:['Hamstrings'], emoji:'🦿' },
      { name:'Bulgarian Split Squat', sets:3, reps:'10', weight: Math.round(20*multiplier)+'kg', rest:90, muscles:['Quads','Glutes'], emoji:'🦵' },
      { name:'Calf Raises', sets:4, reps:'15', weight:'bodyweight', rest:45, muscles:['Calves'], emoji:'👟' },
    ],
    'Full Body': [
      { name:'Barbell Squat', sets:3, reps:'8', weight: Math.round(70*multiplier)+'kg', rest:90, muscles:['Quads','Glutes'], emoji:'👑' },
      { name:'Bench Press', sets:3, reps:'8', weight: Math.round(50*multiplier)+'kg', rest:90, muscles:['Chest'], emoji:'🏋️' },
      { name:'Barbell Row', sets:3, reps:'8', weight: Math.round(55*multiplier)+'kg', rest:90, muscles:['Back'], emoji:'💪' },
      { name:'Overhead Press', sets:3, reps:'10', weight: Math.round(30*multiplier)+'kg', rest:75, muscles:['Shoulders'], emoji:'🏆' },
      { name:'Romanian Deadlift', sets:3, reps:'10', weight: Math.round(60*multiplier)+'kg', rest:90, muscles:['Hamstrings'], emoji:'🔥' },
    ],
    'Full Body A': [
      { name:'Squat', sets:3, reps:'8', weight: Math.round(70*multiplier)+'kg', rest:90, muscles:['Quads'], emoji:'👑' },
      { name:'Bench Press', sets:3, reps:'8', weight: Math.round(50*multiplier)+'kg', rest:90, muscles:['Chest'], emoji:'🏋️' },
      { name:'Lat Pulldown', sets:3, reps:'10', weight: Math.round(45*multiplier)+'kg', rest:75, muscles:['Lats'], emoji:'⬇️' },
      { name:'Overhead Press', sets:3, reps:'10', weight: Math.round(30*multiplier)+'kg', rest:75, muscles:['Shoulders'], emoji:'💪' },
    ],
    'Full Body B': [
      { name:'Deadlift', sets:3, reps:'6', weight: Math.round(80*multiplier)+'kg', rest:120, muscles:['Posterior Chain'], emoji:'🏋️' },
      { name:'Incline Dumbbell Press', sets:3, reps:'10', weight: Math.round(20*multiplier)+'kg', rest:75, muscles:['Upper Chest'], emoji:'📈' },
      { name:'Cable Row', sets:3, reps:'10', weight: Math.round(50*multiplier)+'kg', rest:75, muscles:['Back'], emoji:'🔙' },
      { name:'Bulgarian Split Squat', sets:3, reps:'10', weight: Math.round(20*multiplier)+'kg', rest:75, muscles:['Quads','Glutes'], emoji:'🦵' },
    ],
  };

  const exList = exerciseSets[type] || exerciseSets['Full Body'];
  const focusMap = {
    'Push':'Chest · Shoulders · Triceps', 'Pull':'Back · Biceps · Rear Delts',
    'Legs':'Quads · Glutes · Hamstrings', 'Upper A':'Chest · Back · Shoulders',
    'Upper B':'Upper Chest · Mid Back · Arms', 'Lower A':'Quads · Glutes · Hamstrings',
    'Lower B':'Hamstrings · Glutes · Posterior Chain', 'Full Body':'Full Body Compound',
    'Full Body A':'Squat pattern · Push · Pull', 'Full Body B':'Hinge · Push · Pull · Single leg',
  };

  const withDetails = exList.map(ex => ({
    ...ex,
    howTo: ['Set up properly with correct stance', 'Brace core and take a breath', 'Execute the movement with full range', 'Return to start with control'],
    mistakes: ['Using too much weight too soon', 'Rushing through reps'],
    tips: ['Focus on mind-muscle connection', 'Progressive overload is the key to growth'],
    notes: weekNumber > 1 ? '+2.5kg from last week' : 'Establish your baseline weight',
  }));

  return {
    day,
    type,
    emoji: ['Push','Upper A','Upper B'].includes(type) ? '💪' : ['Pull'].includes(type) ? '🔙' : ['Legs','Lower A','Lower B'].includes(type) ? '🦵' : '⚡',
    focus: focusMap[type] || 'Full Body',
    durationMin: type.includes('Legs') || type.includes('Lower') ? 65 : 55,
    exercises: withDetails,
  };
}

function buildFallbackWeek(weekNumber, weekLabel, actualDays, days) {
  return {
    week: weekNumber,
    label: weekLabel,
    days: actualDays.map((day, i) => buildFallbackDay(day, i, days, weekNumber)),
  };
}
