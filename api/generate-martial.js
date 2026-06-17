// POST /api/generate-martial
// Generates a personalised martial arts program based on user's selected arts only

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { user, conversationHistory } = req.body;
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) return res.status(500).json({ error: 'GROQ_API_KEY not set' });

  // Detect which martial arts the user has selected
  const training = user?.training || [];
  const hasBoxing = training.some(t => t.toLowerCase().includes('boxing'));
  const hasBJJ    = training.some(t => t.toLowerCase().includes('jiu') || t.toLowerCase().includes('bjj'));
  const hasTKD    = training.some(t => t.toLowerCase().includes('taekwondo') || t.toLowerCase().includes('tae'));

  const selectedArts = [
    hasBoxing && 'Boxing',
    hasBJJ    && 'Brazilian Jiu-Jitsu (BJJ)',
    hasTKD    && 'Taekwondo',
  ].filter(Boolean);

  // If user hasn't selected any martial art, return nothing
  if (selectedArts.length === 0) {
    return res.status(200).json({ programs: {}, noMartialArts: true });
  }

  const name    = user?.name || 'User';
  const goals   = user?.goals?.join(', ') || 'general fitness';
  const level   = user?.fitnessLevel || user?.level || 'intermediate';
  const country = user?.country || 'Kenya';

  // Recent chat context
  const recentChat = (conversationHistory || [])
    .slice(-6)
    .map(m => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.text}`)
    .join('\n');

  const prompt = `You are an elite martial arts conditioning coach. Build a weekly program for ${name}.

MARTIAL ARTS SELECTED (ONLY generate programs for these): ${selectedArts.join(', ')}
DO NOT generate programs for any other martial art.
Level: ${level}
Goals: ${goals}
Country: ${country}
${recentChat ? 'Recent conversation context:\n' + recentChat : ''}

For EACH selected martial art, create a weekly program with 2-3 sessions.
Each session needs 4-8 drills with name, duration, type, description, and tips.

Return ONLY valid JSON — no markdown, no backticks, no text before or after:
{
  "programs": {
    ${hasBoxing ? `"boxing": {
      "name": "Boxing Fitness",
      "color": "#ff5c35",
      "coachNote": "personalised note for ${name}",
      "roundTimer": { "work": 180, "rest": 60 },
      "sessions": [
        {
          "day": "Monday",
          "name": "Technique & Footwork",
          "duration": 60,
          "drills": [
            { "name": "Jump Rope Warmup", "duration": "5 min", "type": "conditioning", "description": "stay light on feet, build rhythm", "tips": ["stay on balls of feet", "rope does the work"] }
          ]
        }
      ]
    }` : ''}
    ${hasBJJ ? `${hasBoxing ? ',' : ''}"bjj": {
      "name": "Brazilian Jiu-Jitsu",
      "color": "#4da6ff",
      "coachNote": "personalised note",
      "roundTimer": { "work": 300, "rest": 60 },
      "sessions": [{ "day": "Tuesday", "name": "Ground Basics", "duration": 60, "drills": [] }]
    }` : ''}
    ${hasTKD ? `${(hasBoxing || hasBJJ) ? ',' : ''}"taekwondo": {
      "name": "Taekwondo Conditioning",
      "color": "#3ddc84",
      "coachNote": "personalised note",
      "roundTimer": { "work": 120, "rest": 30 },
      "sessions": [{ "day": "Wednesday", "name": "Kicks & Footwork", "duration": 60, "drills": [] }]
    }` : ''}
  }
}

IMPORTANT: Be creative. Tailor sessions to ${name}'s goals. Include warm-ups, technical work, conditioning and cooldowns. Return ONLY JSON.`;

  const MODELS = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'gemma2-9b-it'];

  for (const model of MODELS) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({
          model,
          max_tokens: 3000,
          temperature: 0.4,
          messages: [
            { role: 'system', content: 'You are a martial arts coach. Output ONLY valid JSON. No markdown. No backticks. No explanations.' },
            { role: 'user', content: prompt },
          ],
        }),
      });
      const data = await r.json();
      if (data.error || r.status === 429) continue;

      const text = data.choices?.[0]?.message?.content || '';
      const clean = text.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
      const start = clean.indexOf('{'), end = clean.lastIndexOf('}');
      if (start === -1 || end === -1) continue;

      try {
        const parsed = JSON.parse(clean.slice(start, end + 1));
        if (parsed.programs) return res.status(200).json({ ...parsed, modelUsed: model });
      } catch { continue; }
    } catch { continue; }
  }

  // Fallback — build static programs only for selected arts
  return res.status(200).json({
    programs: buildFallback(hasBoxing, hasBJJ, hasTKD),
    fallback: true,
  });
}

function buildFallback(boxing, bjj, tkd) {
  const p = {};
  if (boxing) p.boxing = {
    name: 'Boxing Fitness', color: '#ff5c35',
    coachNote: 'Built on the fundamentals — footwork, defence, and power. Consistency beats talent.',
    roundTimer: { work: 180, rest: 60 },
    sessions: [
      { day: 'Monday', name: 'Technique & Footwork', duration: 60, drills: [
        { name: 'Jump Rope Warmup', duration: '5 min', type: 'conditioning', description: 'Stay on the balls of your feet. Build rhythm before speed.', tips: ['Light hands', 'Consistent rhythm'] },
        { name: 'Shadow Boxing — Jab-Cross', duration: '3 × 3 min', type: 'technique', description: 'Jab extends fully — snap back. Cross rotates hips fully. Move head after every combo.', tips: ['Return hands to guard fast', 'Move your feet after punches'] },
        { name: 'Footwork Patterns', duration: '3 × 3 min', type: 'technique', description: 'In-out, side-to-side, pivots. Never cross your feet.', tips: ['Small steps are faster', 'Always return to stance'] },
        { name: 'Heavy Bag Power Combos', duration: '5 × 3 min', type: 'bag', description: '1-2. 1-2-3. 1-2-body-3. Rotate hips on every cross.', tips: ['Breathe out on every punch', 'Step into your shots'] },
        { name: 'Core Circuit', duration: '10 min', type: 'conditioning', description: 'Plank 30s, 20 bicycle crunches, 15 Russian twists. x3.', tips: ['Slow controlled reps', 'Engage core throughout'] },
      ]},
      { day: 'Wednesday', name: 'Conditioning', duration: 50, drills: [
        { name: 'Jump Rope Intervals', duration: '10 min', type: 'conditioning', description: 'Alternate 30s fast / 30s steady. Build fight conditioning.', tips: ['Stay on toes', 'Breathe steadily'] },
        { name: 'Shadow Boxing Full Combos', duration: '5 × 3 min', type: 'technique', description: '1-2-3-2. 1-1-2-3. Hook-cross-hook. Move the whole time.', tips: ['Visualise an opponent', 'Head movement between combos'] },
        { name: 'Burpee-Jab Combo', duration: '4 × 1 min', type: 'conditioning', description: 'Burpee, stand up, throw 1-2 with power. Max output.', tips: ['Drive through the punches', 'This builds fight fitness fast'] },
      ]},
      { day: 'Friday', name: 'Sparring Prep', duration: 70, drills: [
        { name: 'Pad Work Combos', duration: '6 × 3 min', type: 'pad', description: '1-2-3-2. 1-2-body-3. Commit to every shot.', tips: ['Pad holder calls combinations', 'Breathe out on every punch'] },
        { name: 'Defensive Drills', duration: '3 × 3 min', type: 'technique', description: 'Slip outside jab, roll under cross, shoulder roll, parry.', tips: ['Move off centre line', 'Counter immediately after defence'] },
        { name: 'Heavy Bag Finisher', duration: '3 × 3 min', type: 'bag', description: 'All-out effort — every punch you have.', tips: ['Dig deep', 'Stay technical even when tired'] },
      ]},
    ],
  };
  if (bjj) p.bjj = {
    name: 'Brazilian Jiu-Jitsu', color: '#4da6ff',
    coachNote: 'Position before submission. Master the fundamentals and the submissions come naturally.',
    roundTimer: { work: 300, rest: 60 },
    sessions: [
      { day: 'Tuesday', name: 'Ground Mobility & Basics', duration: 60, drills: [
        { name: 'Shrimping (Hip Escape)', duration: '3 × 30 reps', type: 'movement', description: 'Drive hips away and turn to knees. Both directions.', tips: ['Explosive hip drive', 'Keep one arm framing'] },
        { name: 'Bridges & Hip Thrusts', duration: '3 × 20 reps', type: 'movement', description: 'Explosive bridge to create space. Combine with shrimp.', tips: ['Maximum explosion', 'Drive through the shoulder'] },
        { name: 'Armbar from Guard', duration: '15 min drilling', type: 'technique', description: 'Control posture, pivot perpendicular, pinch knees, extend hips. Drill both sides.', tips: ['Control the wrist first', 'Hips ABOVE elbow when extending'] },
        { name: 'Grip Strength Circuit', duration: '10 min', type: 'conditioning', description: 'Towel pull-ups, plate pinches, wrist curls. Grip is fundamental.', tips: ['Gi grips fatigue faster — train them specifically'] },
      ]},
      { day: 'Thursday', name: 'Positional Sparring', duration: 60, drills: [
        { name: 'Mount Escape Drills', duration: '3 × 5 min', type: 'technique', description: 'Elbow-knee escape. Bridge and roll. Trap and roll. Drill all three.', tips: ['Create frames before bridging', 'Timing beats strength'] },
        { name: 'Positional Rounds', duration: '5 × 5 min', type: 'sparring', description: 'Start from specific positions. Attacker finishes. Defender escapes or sweeps.', tips: ['Tap early and learn more', 'Reset often — drill the position'] },
      ]},
    ],
  };
  if (tkd) p.taekwondo = {
    name: 'Taekwondo Conditioning', color: '#3ddc84',
    coachNote: 'Speed and precision over power. Perfect your chambers and the kicks take care of themselves.',
    roundTimer: { work: 120, rest: 30 },
    sessions: [
      { day: 'Monday', name: 'Flexibility & Kicks', duration: 60, drills: [
        { name: 'Dynamic Stretching Warmup', duration: '10 min', type: 'flexibility', description: 'Leg swings, hip circles, ankle rotations. Full hip mobility.', tips: ['Dynamic before training', 'Warm up the hips specifically'] },
        { name: 'Front Kick Drill (Ap Chagi)', duration: '3 × 20 reps each', type: 'technique', description: 'Chamber to waist height. Extend with ball of foot. Snap back.', tips: ['Snap back — not a push', 'Kick with ball of foot'] },
        { name: 'Roundhouse Kick (Dollyo Chagi)', duration: '4 × 10 reps', type: 'technique', description: 'Pivot supporting foot, chamber, rotate hips, strike with instep, snap back.', tips: ['Hip rotation is the power source', 'Supporting foot must pivot 90°'] },
        { name: 'Plyometric Jumps', duration: '3 × 10 reps', type: 'conditioning', description: 'Box jumps, jump squats, explosive bounds. Taekwondo demands explosive legs.', tips: ['Land softly', 'Jump first then kick at the peak'] },
      ]},
      { day: 'Thursday', name: 'Speed & Power', duration: 55, drills: [
        { name: 'Speed Kick Combos', duration: '5 × 2 min', type: 'technique', description: 'Front kick — roundhouse — back kick. Jab — roundhouse to head.', tips: ['Combinations score more than single kicks', 'Chamber transfers between kicks'] },
        { name: 'Poomsae Practice', duration: '15 min', type: 'technique', description: 'Taegeuk 1-4 sequence. Focus on stances, transitions, breath control.', tips: ['Power from correct stance', 'Know the meaning of each movement'] },
        { name: 'Target Kick Drill', duration: '10 min', type: 'technique', description: 'Partner holds pad at different heights. React and kick at full speed.', tips: ['Kick through the pad', 'Recover stance immediately'] },
      ]},
    ],
  };
  return p;
}
