// ═══════════════════════════════════════════════════════════════════════════════
// COMPREHENSIVE FALLBACK EXERCISE LIBRARY
// Used ONLY when AI fails — organised by equipment level + martial arts
// AI still generates freely based on user profile — this is purely the safety net
// ═══════════════════════════════════════════════════════════════════════════════

const base = (name, emoji, muscles, howTo, mistakes, tips) => ({
  name, emoji, muscles,
  howTo: howTo || ['Set up correctly', 'Brace your core', 'Execute with full range of motion', 'Return to start with control'],
  mistakes: mistakes || ['Using too much weight', 'Rushing through reps'],
  tips: tips || ['Mind-muscle connection', 'Progressive overload is the key'],
});

// ── FULL GYM (barbell + cables + machines) ───────────────────────────────────
export const FULL_GYM = {
  push: [
    { ...base('Bench Press','🏋️',['Chest','Front Delts','Triceps'],['Lie flat, eyes under bar','Grip just outside shoulders','Lower to chest — 2 seconds','Press up explosively'],['Flaring elbows 90°','Bouncing bar off chest'],['Retract shoulder blades','Drive feet into floor']), sets:3, reps:'8', weight:'60kg', rest:90 },
    { ...base('Incline Barbell Press','📈',['Upper Chest','Shoulders'],['Set bench 30-45°','Grip just outside shoulders','Lower to upper chest','Press back up in slight arc'],['Bench angle too steep','Losing shoulder blade retraction'],['30° hits upper chest better than 45°']), sets:3, reps:'10', weight:'50kg', rest:90 },
    { ...base('Overhead Press','💪',['Shoulders','Triceps'],['Bar at chest height','Brace core and glutes','Press straight overhead','Lower with control'],['Excessive lower back arch','Not locking out'],['Squeeze glutes while pressing']), sets:3, reps:'10', weight:'40kg', rest:90 },
    { ...base('Cable Fly','🎯',['Chest','Front Delts'],['Set cables at chest height','Slight forward lean','Bring hands together in arc','Squeeze chest at finish'],['Bending elbows too much','Going too heavy'],['Feel the chest stretch on each rep']), sets:3, reps:'12', weight:'15kg', rest:60 },
    { ...base('Lateral Raises','🦾',['Side Delts'],['Raise arms out to sides','Lead with elbows','Raise to shoulder height','Lower slowly — 3 seconds'],['Swinging body','Going above shoulder height'],['Slow negative is the key']), sets:3, reps:'15', weight:'10kg', rest:60 },
    { ...base('Tricep Pushdown','💥',['Triceps'],['Cable at head height','Elbows pinned to sides','Push down to lockout','Control return slowly'],['Elbows flaring out','Using body to push'],['Keep upper arms completely still']), sets:3, reps:'15', weight:'25kg', rest:60 },
  ],
  pull: [
    { ...base('Barbell Row','🏋️',['Lats','Rhomboids','Biceps'],['Hinge forward 45°, back flat','Pull bar to belly button','Squeeze shoulder blades at top','Lower with control'],['Pulling to chest','Using body swing','Rounding lower back'],['Think elbows to back pockets']), sets:3, reps:'8', weight:'70kg', rest:90 },
    { ...base('Lat Pulldown','⬇️',['Lats','Biceps'],['Grip wider than shoulders','Lean back 15°','Pull to upper chest','Full stretch at top'],['Pulling behind neck','Shrugging shoulders'],['Initiate by pulling shoulder blades DOWN']), sets:3, reps:'10', weight:'55kg', rest:90 },
    { ...base('Seated Cable Row','🔙',['Mid Back','Lats','Biceps'],['Sit tall, chest up','Drive elbows back','Squeeze shoulder blades at end','Control return'],['Leaning too far back','Rounding forward'],['Keep torso upright throughout']), sets:3, reps:'12', weight:'50kg', rest:75 },
    { ...base('Face Pulls','🎯',['Rear Delts','External Rotators'],['Cable at face height, rope attachment','Pull to face — elbows high and wide','Finish hands at ears','External rotate — hands pointing up'],['Elbows dropping','Not rotating at end'],['The external rotation IS the whole exercise']), sets:3, reps:'15', weight:'15kg', rest:60 },
    { ...base('Bicep Curls','💪',['Biceps'],['Dumbbells at sides, palms forward','Curl up keeping elbows pinned','Supinate wrist at top','Lower slowly — 3 full seconds'],['Swinging body','Elbows drifting forward'],['3 second eccentric builds more muscle']), sets:3, reps:'12', weight:'16kg', rest:60 },
  ],
  legs: [
    { ...base('Barbell Squat','👑',['Quads','Glutes','Core'],['Bar on upper traps, grip outside shoulders','Feet shoulder width, toes out 15-30°','Big breath — brace core hard','Sit hips back AND down simultaneously','Descend until hips below knees','Drive through whole foot to stand'],['Knees caving in','Heels rising','Cutting depth short'],['Film from side to check depth','Knees track over toes']), sets:3, reps:'8', weight:'80kg', rest:120 },
    { ...base('Romanian Deadlift','🔥',['Hamstrings','Glutes'],['Hold bar at hips, shoulder width','Push hips back — soft knees','Bar drags DOWN your legs','Lower until strong hamstring pull','Drive hips forward to stand'],['Rounding lower back','Bending knees too much'],['Think: push hips to wall behind you']), sets:3, reps:'10', weight:'70kg', rest:90 },
    { ...base('Leg Press','💪',['Quads','Glutes'],['Feet shoulder width on platform','Release safety, lower until knees near chest','Back stays flat on pad','Press through heels to near full extension'],['Lower back rounding off seat','Locking out knees completely'],['Higher feet placement = more glutes']), sets:3, reps:'12', weight:'120kg', rest:90 },
    { ...base('Leg Curl','🦿',['Hamstrings'],['Lying or seated — pad above heels','Curl legs toward glutes','Squeeze hard at full contraction','Lower slowly — 3 seconds down'],['Hips rising off pad','Rushing the return'],['Slow eccentric is key for hamstring growth']), sets:3, reps:'12', weight:'40kg', rest:60 },
    { ...base('Calf Raises','👟',['Calves'],['Stand on edge of step','Rise onto tiptoes as high as possible','Squeeze calves hard — hold 2 seconds','Lower heel below step for full stretch'],['Bouncing — no pause','Partial range'],['3 second hold at peak is the secret']), sets:4, reps:'20', weight:'Bodyweight', rest:45 },
  ],
};

// ── LIMITED GYM (some dumbbells, maybe a barbell, no cables) ─────────────────
export const LIMITED_GYM = {
  push: [
    { ...base('Dumbbell Bench Press','🏋️',['Chest','Triceps'],['Lie on bench, dumbbells at chest','Press up in slight arc','Do not lock out fully','Lower slowly to chest'],['Letting shoulders roll forward','Dropping dumbbells too far'],['Slight arc inward at top activates chest more']), sets:3, reps:'10', weight:'24kg each', rest:90 },
    { ...base('Dumbbell Shoulder Press','💪',['Shoulders','Triceps'],['Sit or stand, dumbbells at ear height','Press overhead in slight arc','Bring slightly together at top','Lower to start with control'],['Excessive arch','Letting head jut forward'],['Core tight throughout']), sets:3, reps:'12', weight:'18kg each', rest:75 },
    { ...base('Dumbbell Lateral Raises','🦾',['Side Delts'],['Stand, dumbbells at sides','Raise arms to shoulder height','Lead with elbows not hands','Lower slowly — 3 seconds'],['Swinging','Going above shoulder height'],['Lean slightly forward for better activation']), sets:3, reps:'15', weight:'8kg each', rest:60 },
    { ...base('Push-ups','🤸',['Chest','Triceps','Shoulders'],['Hands just outside shoulders','Body straight from head to heels','Lower chest to just above floor','Press back up'],['Hips sagging or raised','Elbows flaring 90°'],['Slow it down — 3 seconds down']), sets:3, reps:'15', weight:'Bodyweight', rest:60 },
    { ...base('Tricep Overhead Extension','💥',['Triceps'],['Hold one dumbbell overhead in both hands','Lower behind head — elbows stay in','Press back up to full extension','Keep elbows pointing forward'],['Elbows flaring wide','Arching lower back'],['Keep upper arms completely vertical']), sets:3, reps:'12', weight:'16kg', rest:60 },
  ],
  pull: [
    { ...base('Dumbbell Row','🔙',['Lats','Biceps'],['Knee and hand on bench','Other arm holds dumbbell','Pull to hip — elbow past back','Lower with control'],['Rotating torso excessively','Pulling to shoulder not hip'],['Think elbow to back pocket']), sets:3, reps:'10', weight:'28kg', rest:75 },
    { ...base('Pull-ups','⬆️',['Lats','Biceps'],['Hang with full arm extension','Pull until chin above bar','Lower slowly — 3 seconds','Full hang between reps'],['Kipping or swinging','Partial range'],['Initiate by pulling shoulder blades DOWN']), sets:3, reps:'8', weight:'Bodyweight', rest:90 },
    { ...base('Dumbbell Bicep Curls','💪',['Biceps'],['Stand, dumbbells at sides','Curl up and supinate wrist','Squeeze at top','Lower slowly'],['Swinging','Elbows drifting forward'],['Alternate arms for better control']), sets:3, reps:'12', weight:'14kg each', rest:60 },
    { ...base('Rear Delt Fly','🎯',['Rear Delts'],['Hinge forward 45°','Raise arms out to sides with slight arc','Squeeze rear delts at top','Lower with control'],['Going too heavy','Bending elbows too much'],['Light weight — this is a small muscle']), sets:3, reps:'15', weight:'8kg each', rest:60 },
  ],
  legs: [
    { ...base('Goblet Squat','🥛',['Quads','Glutes','Core'],['Hold dumbbell or KB at chest','Feet shoulder width, toes out','Sit hips back and down between ankles','Drive through heels to stand'],['Heels rising','Chest collapsing forward'],['Elbows inside knees at bottom']), sets:3, reps:'15', weight:'24kg', rest:75 },
    { ...base('Dumbbell Romanian Deadlift','🔥',['Hamstrings','Glutes'],['Dumbbells in front of thighs','Push hips back — soft knees','Lower down legs until hamstring stretch','Drive hips forward to stand'],['Rounding lower back','Squatting instead of hinging'],['Bar stays close to legs']), sets:3, reps:'12', weight:'24kg each', rest:75 },
    { ...base('Bulgarian Split Squat','🦵',['Quads','Glutes'],['Rear foot on bench, front foot forward','Lower back knee toward floor','Keep front shin vertical','Drive through front heel'],['Front knee caving in','Torso too far forward'],['Start light — this is humbling']), sets:3, reps:'10 each', weight:'16kg each', rest:90 },
    { ...base('Calf Raises','👟',['Calves'],['Step edge or flat floor','Rise onto tiptoes','Hold 2 seconds at top','Lower fully for full stretch'],['Bouncing','Partial range'],['Slow and controlled every rep']), sets:4, reps:'20', weight:'Bodyweight', rest:45 },
  ],
};

// ── HOME — BODYWEIGHT ONLY ───────────────────────────────────────────────────
export const BODYWEIGHT = {
  push: [
    { ...base('Push-ups','🤸',['Chest','Triceps','Shoulders'],['Hands just outside shoulders','Body straight from head to heels','Lower chest to just above floor','Explode back up'],['Hips sagging','Elbows flaring 90°'],['3 seconds down = more growth']), sets:4, reps:'15', weight:'Bodyweight', rest:60 },
    { ...base('Diamond Push-ups','💎',['Triceps','Inner Chest'],['Hands form a diamond under chest','Lower chest to hands','Press back up','Elbows stay in'],['Wrists in pain — adjust angle','Hips rising'],['Tuck elbows tight to body']), sets:3, reps:'12', weight:'Bodyweight', rest:60 },
    { ...base('Pike Push-ups','🔺',['Shoulders','Triceps'],['Inverted V position','Lower head toward floor','Press back up','Walk feet in for more shoulder load'],['Rounding back','Head hitting floor'],['The more vertical your body, the harder it is']), sets:3, reps:'10', weight:'Bodyweight', rest:60 },
    { ...base('Dips (Chair)','🪑',['Triceps','Chest'],['Hands on chair edge behind you','Lower until elbows 90°','Press back up','Keep back close to chair'],['Going too deep too soon','Flaring elbows wide'],['Lean forward for chest, upright for triceps']), sets:3, reps:'12', weight:'Bodyweight', rest:60 },
  ],
  pull: [
    { ...base('Pull-ups','⬆️',['Lats','Biceps'],['Hang with full arm extension','Pull until chin above bar','Lower slowly — 3 seconds','Full hang between reps'],['Kipping','Partial range'],['Dead hang start = full range = more growth']), sets:3, reps:'8', weight:'Bodyweight', rest:90 },
    { ...base('Inverted Rows (Table)','🔄',['Lats','Biceps','Rear Delts'],['Lie under table, grip edge','Body straight','Pull chest to table','Lower with control'],['Hips sagging','Pulling with hands not elbows'],['The more horizontal your body, the harder']), sets:3, reps:'12', weight:'Bodyweight', rest:75 },
    { ...base('Superman Hold','🦸',['Lower Back','Rear Delts'],['Lie face down, arms extended','Lift arms and legs simultaneously','Hold 2 seconds at top','Lower with control'],['Jerking up quickly','Not breathing'],['Squeeze glutes throughout']), sets:3, reps:'12', weight:'Bodyweight', rest:60 },
  ],
  legs: [
    { ...base('Bodyweight Squat','🦵',['Quads','Glutes'],['Feet shoulder width','Arms forward for balance','Sit hips back and down','Drive through heels to stand'],['Knees caving in','Heels rising'],['Aim for hip crease below knees']), sets:4, reps:'20', weight:'Bodyweight', rest:45 },
    { ...base('Jump Squat','⚡',['Quads','Glutes','Calves'],['Squat to parallel','Explode upward','Land softly — absorb through knees','Immediately go into next rep'],['Landing stiff-legged','Knees caving on landing'],['Soft landing protects your joints']), sets:3, reps:'15', weight:'Bodyweight', rest:60 },
    { ...base('Reverse Lunges','🔁',['Quads','Glutes','Hamstrings'],['Stand tall','Step back — lower back knee toward floor','Front shin stays vertical','Push through front heel to return'],['Front knee caving','Torso falling forward'],['Control the descent']), sets:3, reps:'12 each', weight:'Bodyweight', rest:60 },
    { ...base('Glute Bridge','🍑',['Glutes','Hamstrings'],['Lie on back, knees bent','Drive hips up — squeeze glutes hard','Hold 2 seconds at top','Lower slowly'],['Not squeezing glutes at top','Arching lower back'],['Posterior pelvic tilt at top for full squeeze']), sets:4, reps:'20', weight:'Bodyweight', rest:45 },
    { ...base('Wall Sit','🧱',['Quads','Glutes'],['Back flat against wall','Thighs parallel to floor','Arms at sides or on thighs','Hold for time'],['Knees past toes','Not going to 90°'],['Breathe steadily — do not hold breath']), sets:3, reps:'45 sec', weight:'Bodyweight', rest:60 },
  ],
  core: [
    { ...base('Plank','🪨',['Core','Shoulders'],['Forearms on floor, body straight','Brace core like absorbing a punch','Hold position','Do not let hips sag or rise'],['Hips sagging','Holding breath'],['Squeeze every muscle — glutes too']), sets:3, reps:'45 sec', weight:'Bodyweight', rest:45 },
    { ...base('Dead Bug','🐛',['Core','Hip Flexors'],['Lie on back, arms up, knees 90°','Lower opposite arm and leg simultaneously','Lower back stays pressed to floor','Return and switch sides'],['Lower back arching off floor','Moving too fast'],['Slow is hard — that is the point']), sets:3, reps:'10 each side', weight:'Bodyweight', rest:45 },
    { ...base('Mountain Climbers','⛰️',['Core','Hip Flexors','Cardio'],['Push-up position','Drive one knee toward chest','Switch rapidly','Keep hips level'],['Hips rising','Rushing without control'],['Start slow to master the pattern']), sets:3, reps:'20 each', weight:'Bodyweight', rest:45 },
  ],
};

// ── IMPROVISED / MINIMAL RESOURCES ──────────────────────────────────────────
export const IMPROVISED = {
  push: [
    { ...base('Book Bag Push-ups','📚',['Chest','Triceps'],['Load a bag with books','Wear it on your back for a push-up','Adds 5-15kg of resistance','Lower chest to floor and press up'],['Bag shifting','Wrists hurting'],['Start light and add books progressively']), sets:3, reps:'12', weight:'Loaded bag', rest:60 },
    { ...base('Wall Push-ups','🧱',['Chest','Shoulders'],['Stand arm length from wall','Hands flat on wall at chest height','Lower chest toward wall','Push back'],['Standing too close','Going too fast'],['Good for beginners or injured']), sets:3, reps:'20', weight:'Bodyweight', rest:45 },
  ],
  pull: [
    { ...base('Door Frame Rows','🚪',['Lats','Biceps'],['Grip both sides of door frame','Lean body back — feet forward','Pull chest to door frame','Lower with control'],['Door frame not sturdy enough','Rushing'],['The more you lean, the harder it gets']), sets:3, reps:'12', weight:'Bodyweight', rest:60 },
    { ...base('Towel Rows (Table)','🧺',['Lats','Biceps'],['Loop towel around table leg','Lie under table','Pull chest up using the towel','Lower slowly'],['Wrists in pain — adjust grip','Hips sagging'],['Grip a dry towel for better control']), sets:3, reps:'12', weight:'Bodyweight', rest:60 },
  ],
  legs: [
    { ...base('Water Jug Squat','🫙',['Quads','Glutes'],['Hold filled water jugs at sides','Squat to parallel','Keep chest up and knees out','Drive through heels'],['Heels rising','Chest collapsing'],['20L jerry cans work great']), sets:4, reps:'15', weight:'Water jugs', rest:60 },
    { ...base('Stair Step-ups','🪜',['Quads','Glutes'],['Step onto a stair or box','Drive through the heel of the raised foot','Bring other foot up','Step back down with control'],['Pushing off bottom foot','Leaning too far forward'],['Pause at the top for better glute activation']), sets:3, reps:'15 each', weight:'Bodyweight', rest:60 },
    { ...base('Single Leg Hip Thrust','🍑',['Glutes','Hamstrings'],['Shoulders on couch or bed edge','One foot planted, other extended','Drive hips up with one leg','Squeeze glutes hard at top'],['Not getting full extension','Rushing'],['Hardest variation of hip thrust — master both legs first']), sets:3, reps:'12 each', weight:'Bodyweight', rest:60 },
  ],
};

// ── BOXING DRILLS ─────────────────────────────────────────────────────────────
export const BOXING_DRILLS = [
  { name:'Shadow Boxing — Jab-Cross', duration:'3 × 3 min', type:'technique', description:'Stay light on your feet. Jab extends fully — snap back. Cross rotates hips fully. Reset guard after every combo.', tips:['Move your head after punches','Return hands to guard fast'] },
  { name:'Jump Rope Warmup', duration:'5 min', type:'conditioning', description:'Start slow to warm up joints. Progress to faster rhythm. Alternate footwork patterns.', tips:['Stay on the balls of your feet','Light hands — rope does the work'] },
  { name:'Heavy Bag — Power Combos', duration:'5 × 3 min', type:'bag', description:'1-2. 1-2-3. 1-2-3-2. Rotate hips on every cross. Snap punches — do not push.', tips:['Step into your punches','Breathe out on every punch'] },
  { name:'Footwork Patterns', duration:'3 × 3 min', type:'technique', description:'In-out, side-to-side, pivot drills. Always return to your stance after movement.', tips:['Small steps are faster than big steps','Never cross your feet'] },
  { name:'Slip & Roll Defense', duration:'2 × 3 min', type:'technique', description:'Slip outside the jab. Roll under the cross. Counter with jab-cross after every defence.', tips:['Slip from the waist, not the back','Eyes stay on opponent through the slip'] },
  { name:'Pad Work Combos', duration:'6 × 3 min', type:'pad', description:'1-2-3-2. 1-1-2. 1-2-body-3. Call out combos and react fast.', tips:['Commit to every shot','Pad holder calls combinations'] },
  { name:'Speed Bag', duration:'3 × 3 min', type:'bag', description:'Rhythm before speed. Double jab rhythm. Build up speed as rhythm locks in.', tips:['Wrists loose','Elbows at shoulder height'] },
  { name:'Burpee-Jab Combo', duration:'4 × 1 min', type:'conditioning', description:'Burpee, stand, throw 1-2. Maximum output for 1 minute. Rest. Repeat.', tips:['Drive through the 1-2 after each burpee','This builds fight fitness fast'] },
  { name:'Core Circuit', duration:'10 min', type:'conditioning', description:'30s plank, 20 bicycle crunches, 15 Russian twists, 20 leg raises. Repeat x3.', tips:['Slow controlled reps','Engage core on every exercise'] },
  { name:'Defensive Drills', duration:'3 × 3 min', type:'technique', description:'Bob and weave. Parry combinations. Shoulder roll. Counter after every defence.', tips:['Move off the centre line','Counter immediately after defence'] },
];

// ── BJJ DRILLS ────────────────────────────────────────────────────────────────
export const BJJ_DRILLS = [
  { name:'Shrimping (Hip Escape)', duration:'3 × 30 reps', type:'movement', description:'The foundation of ground movement. Drive hips away and turn to knees. Do both directions.', tips:['Explosive hip drive','Keep one arm framing'] },
  { name:'Bridges & Hip Thrusts', duration:'3 × 20 reps', type:'movement', description:'Explosive bridge to create space. Combine with shrimp for full guard retention.', tips:['Drive through the shoulder','Maximum explosion'] },
  { name:'Forward & Back Rolls', duration:'3 × 10 reps', type:'movement', description:'Drill until smooth. Roll over shoulder — not your neck. Essential for breakfalls.', tips:['Tuck your chin','Roll over shoulder not head'] },
  { name:'Guard Retention Drill', duration:'3 × 3 min', type:'technique', description:'Partner tries to pass your guard. Use frames, hip escapes, and knee shields to retain.', tips:['Hips move before guard breaks','Active feet at all times'] },
  { name:'Armbar from Guard', duration:'15 min drilling', type:'technique', description:'Control posture, pivot, get perpendicular, pinch knees, extend hips. Drill both sides.', tips:['Control the wrist first','Hips ABOVE elbow when extending'] },
  { name:'Grip Strength Circuit', duration:'10 min', type:'conditioning', description:'Towel pull-ups, plate pinches, gi chokes on bag. Grip is fundamental in BJJ.', tips:['Gi grips fatigue faster — train them specifically'] },
  { name:'Mount Escape Drills', duration:'3 × 5 min', type:'technique', description:'Elbow-knee escape. Bridge and roll. Trap and roll. Drill all three, alternating each round.', tips:['Create frames before bridging','Timing beats strength'] },
  { name:'Half Guard Passing', duration:'3 × 5 min', type:'technique', description:'Under-hook battle, knee slice, leglock entries from half guard top.', tips:['Control the near hip','Kill the under-hook first'] },
  { name:'Positional Rounds', duration:'5 × 5 min', type:'sparring', description:'Start from specific positions. Attacker tries to finish, defender tries to escape or sweep.', tips:['Tap early and learn more','Reset often — drill the position'] },
  { name:'Solo Flow Drill', duration:'10 min', type:'movement', description:'Shrimp-roll-granby-technical stand-up. Chain movements together continuously.', tips:['Never stop moving','This is your BJJ cardio'] },
];

// ── TAEKWONDO DRILLS ──────────────────────────────────────────────────────────
export const TAEKWONDO_DRILLS = [
  { name:'Dynamic Stretching Warmup', duration:'10 min', type:'flexibility', description:'Leg swings (front/side), hip circles, ankle rotations, hamstring sweeps. Full hip mobility.', tips:['Dynamic not static before training','Warm up the hips specifically'] },
  { name:'Front Kick Drill (Ap Chagi)', duration:'3 × 20 reps each', type:'technique', description:'Chamber knee to waist height. Extend foot forward. Snap back to chamber. Return to stance.', tips:['Kick with the ball of the foot','Snap back — not a push'] },
  { name:'Roundhouse Kick (Dollyo Chagi)', duration:'4 × 10 reps', type:'technique', description:'Pivot on supporting foot, chamber, rotate hips, strike with instep, snap back.', tips:['Hip rotation is the power source','Supporting foot must pivot 90°'] },
  { name:'Side Kick (Yop Chagi)', duration:'3 × 15 reps each', type:'technique', description:'Turn sideways, chamber, thrust heel directly into target, snap back, return to stance.', tips:['Strike with the heel or blade of foot','Keep supporting foot flat'] },
  { name:'Spinning Back Kick', duration:'3 × 10 reps', type:'technique', description:'Step across, spin looking over shoulder, thrust back kick to target. Control the spin.', tips:['Find your target before the kick lands','Hips lead the kick'] },
  { name:'Speed Kick Combos', duration:'5 × 2 min', type:'technique', description:'Front kick — roundhouse — back kick. Ax kick — roundhouse. Jab — roundhouse to head.', tips:['Combinations score more than single kicks','Chamber position transfers between kicks'] },
  { name:'Poomsae Practice', duration:'15 min', type:'technique', description:'Taegeuk 1-4 sequence drilling. Focus on stances, transitions, and breath control.', tips:['Power comes from correct stance','Know the meaning of each movement'] },
  { name:'Plyometric Jump Kicks', duration:'3 × 10 reps', type:'conditioning', description:'Jump front kick, jump roundhouse, flying side kick. Build explosive hip power.', tips:['Jump first, kick at the peak','Land softly — absorb impact through knees'] },
  { name:'Target Kick Drill', duration:'10 min', type:'technique', description:'Partner holds pad at different heights. Call out kick type. React and kick at full speed.', tips:['Kick through the pad not to it','Recover stance immediately after each kick'] },
  { name:'Conditioning Circuit', duration:'15 min', type:'conditioning', description:'30 jump rope, 10 burpees, 20 squats, 30 high kicks alternating, 10 box jumps. x3 rounds.', tips:['Taekwondo demands explosive cardio','Keep rest periods short'] },
];

// ── SELECTOR: pick correct library based on user equipment ───────────────────
export function getEquipmentLibrary(equipment = []) {
  const eq = equipment.map(e => e.toLowerCase()).join(' ');
  if (eq.includes('full commercial') || eq.includes('barbell') || (eq.includes('cable') || eq.includes('machine'))) return FULL_GYM;
  if (eq.includes('dumbbell') || eq.includes('limited') || eq.includes('kettlebell')) return LIMITED_GYM;
  if (eq.includes('bodyweight') || eq.includes('home') || eq.includes('band') || eq.includes('pull-up bar')) return BODYWEIGHT;
  return IMPROVISED;
}

export function getMartialArtsDrills(art = '') {
  const a = art.toLowerCase();
  if (a.includes('boxing')) return BOXING_DRILLS;
  if (a.includes('bjj') || a.includes('jiu')) return BJJ_DRILLS;
  if (a.includes('taekwondo') || a.includes('tae')) return TAEKWONDO_DRILLS;
  return BOXING_DRILLS;
}
