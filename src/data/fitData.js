export const workoutProgram = {
  W1: [
    { day: 'Monday', type: 'Push A', focus: 'Chest · Shoulders · Triceps', exercises: [
      { name: 'Bench Press', sets: 3, reps: 8, weight: 50, unit: 'kg', muscles: ['Chest','Front Delts','Triceps'] },
      { name: 'Overhead Press', sets: 3, reps: 10, weight: 32.5, unit: 'kg', muscles: ['Shoulders','Triceps'] },
      { name: 'Incline DB Press', sets: 3, reps: 12, weight: 20, unit: 'kg', muscles: ['Upper Chest','Front Delts'] },
      { name: 'Lateral Raises', sets: 4, reps: 15, weight: 10, unit: 'kg', muscles: ['Side Delts'] },
      { name: 'Tricep Pushdown', sets: 3, reps: 15, weight: 20, unit: 'kg', muscles: ['Triceps'] },
    ]},
    { day: 'Wednesday', type: 'Pull A', focus: 'Back · Biceps · Rear Delts', exercises: [
      { name: 'Barbell Row', sets: 3, reps: 8, weight: 55, unit: 'kg', muscles: ['Lats','Rhomboids','Biceps'] },
      { name: 'Lat Pulldown', sets: 3, reps: 10, weight: 45, unit: 'kg', muscles: ['Lats','Biceps'] },
      { name: 'Seated Cable Row', sets: 3, reps: 12, weight: 40, unit: 'kg', muscles: ['Mid Back','Rear Delts'] },
      { name: 'Face Pulls', sets: 3, reps: 15, weight: 15, unit: 'kg', muscles: ['Rear Delts','External Rotators'] },
      { name: 'Bicep Curls', sets: 3, reps: 12, weight: 15, unit: 'kg', muscles: ['Biceps'] },
    ]},
    { day: 'Friday', type: 'Legs A', focus: 'Quads · Glutes · Hamstrings', exercises: [
      { name: 'Barbell Squat', sets: 3, reps: 8, weight: 70, unit: 'kg', muscles: ['Quads','Glutes','Core'] },
      { name: 'Romanian Deadlift', sets: 3, reps: 10, weight: 60, unit: 'kg', muscles: ['Hamstrings','Glutes','Lower Back'] },
      { name: 'Leg Press', sets: 3, reps: 12, weight: 100, unit: 'kg', muscles: ['Quads','Glutes'] },
      { name: 'Leg Curl', sets: 3, reps: 12, weight: 35, unit: 'kg', muscles: ['Hamstrings'] },
      { name: 'Calf Raises', sets: 4, reps: 15, weight: 0, unit: 'BW', muscles: ['Calves'] },
    ]},
    { day: 'Saturday', type: 'Push B', focus: 'Shoulders · Chest · Triceps', exercises: [
      { name: 'Dumbbell Shoulder Press', sets: 4, reps: 10, weight: 22, unit: 'kg', muscles: ['Shoulders','Triceps'] },
      { name: 'Cable Chest Fly', sets: 3, reps: 15, weight: 15, unit: 'kg', muscles: ['Chest'] },
      { name: 'Arnold Press', sets: 3, reps: 12, weight: 18, unit: 'kg', muscles: ['All Delts'] },
      { name: 'Overhead Tricep Extension', sets: 3, reps: 12, weight: 25, unit: 'kg', muscles: ['Triceps Long Head'] },
    ]},
  ],
  W2: null, W3: null, W4: null, DL: null,
};

// Generate progressive overload for W2-W4
['W2','W3','W4'].forEach((wk, wi) => {
  const inc = (wi + 1) * 2.5;
  workoutProgram[wk] = workoutProgram.W1.map(day => ({
    ...day,
    exercises: day.exercises.map(ex => ({
      ...ex,
      weight: ex.weight ? ex.weight + inc : 0,
      prog: ex.weight ? `+${inc}kg` : '',
    }))
  }));
});

workoutProgram.DL = workoutProgram.W1.map(day => ({
  ...day, type: 'Deload ' + day.type,
  exercises: day.exercises.map(ex => ({
    ...ex,
    weight: ex.weight ? Math.round(ex.weight * 0.6) : 0,
    sets: Math.max(2, ex.sets - 1),
    prog: '⬇ Deload',
  }))
}));

export const mealPlan = [
  { meal: 'Breakfast', time: '7:00 AM', calories: 480, emoji: '🌅',
    foods: [
      { name: 'Oats (80g)', protein: 13, carbs: 54, fat: 7 },
      { name: 'Banana × 1', protein: 1, carbs: 27, fat: 0 },
      { name: 'Boiled Eggs × 2', protein: 12, carbs: 1, fat: 10 },
      { name: 'Milk (200ml)', protein: 7, carbs: 10, fat: 7 },
    ]},
  { meal: 'Lunch', time: '12:30 PM', calories: 620, emoji: '☀️',
    foods: [
      { name: 'Brown Rice (150g)', protein: 5, carbs: 44, fat: 1 },
      { name: 'Chicken Breast (150g)', protein: 45, carbs: 0, fat: 5 },
      { name: 'Sukuma Wiki (100g)', protein: 3, carbs: 6, fat: 1 },
      { name: 'Cooking Oil (1 tbsp)', protein: 0, carbs: 0, fat: 14 },
    ]},
  { meal: 'Snack', time: '4:00 PM', calories: 310, emoji: '⚡',
    foods: [
      { name: 'Peanut Butter (2 tbsp)', protein: 8, carbs: 6, fat: 16 },
      { name: 'Whole Wheat Bread × 2', protein: 6, carbs: 28, fat: 2 },
      { name: 'Apple × 1', protein: 0, carbs: 25, fat: 0 },
    ]},
  { meal: 'Dinner', time: '7:30 PM', calories: 580, emoji: '🌙',
    foods: [
      { name: 'Ugali (150g)', protein: 4, carbs: 50, fat: 1 },
      { name: 'Beef Stew (120g)', protein: 28, carbs: 8, fat: 18 },
      { name: 'Cabbage (80g)', protein: 1, carbs: 5, fat: 0 },
      { name: 'Tomato Sauce', protein: 1, carbs: 4, fat: 2 },
    ]},
];

export const groceryList = {
  have: ['Rice', 'Eggs', 'Oats', 'Sukuma Wiki', 'Bananas', 'Cooking Oil', 'Salt', 'Onions'],
  need: [
    { item: 'Chicken Breast (500g)', price: 300, category: 'Protein' },
    { item: 'Brown Rice (2kg)', price: 180, category: 'Carbs' },
    { item: 'Milk (2L)', price: 150, category: 'Dairy' },
    { item: 'Peanut Butter (400g)', price: 250, category: 'Fats' },
    { item: 'Broccoli (bunch)', price: 80, category: 'Veg' },
    { item: 'Whole Wheat Bread', price: 65, category: 'Carbs' },
    { item: 'Beef Stewing Meat (500g)', price: 380, category: 'Protein' },
    { item: 'Sweet Potatoes (1kg)', price: 100, category: 'Carbs' },
  ],
};

export const exerciseLibrary = [
  {
    name: 'Barbell Squat', category: 'Compound', equipment: 'Barbell',
    muscles: ['Quads', 'Glutes', 'Hamstrings', 'Core', 'Lower Back'],
    steps: [
      'Position the bar at upper-chest height on the rack. Step under it and let it rest on your upper traps.',
      'Grip the bar just outside shoulder-width. Unrack by straightening your legs, then step back — left foot, right foot.',
      'Set your feet shoulder-width apart, toes pointed 15–30° outward.',
      'Take a big belly breath and brace your core hard. This is your "belt of air."',
      'Initiate by pushing your knees out and sitting your hips back and down simultaneously.',
      'Descend until your hips are at or below knee level. Keep your chest up.',
      'Drive through your whole foot to stand. Exhale at the top.',
    ],
    mistakes: ['Knees caving inward (valgus collapse)', 'Heels rising off the floor', 'Forward lean causing chest collapse', 'Cutting depth short'],
    tips: ['Film yourself from the side to check depth', 'Start with just the bar — form over weight always', 'Box squats help teach proper depth'],
  },
  {
    name: 'Bench Press', category: 'Compound', equipment: 'Barbell',
    muscles: ['Chest', 'Front Delts', 'Triceps'],
    steps: [
      'Lie on the bench with eyes directly under the bar. Plant feet flat on the floor.',
      'Grip the bar slightly wider than shoulder-width. Retract your shoulder blades and press them into the bench.',
      'Unrack the bar with locked-out arms. Position it over your lower chest.',
      'Lower with control — bar touches your lower chest/sternum. Elbows at ~45–75°.',
      'Press the bar back up in a slight arc toward your face as you lock out.',
    ],
    mistakes: ['Flaring elbows 90°', 'Bouncing the bar off the chest', 'Lifting glutes off the bench', 'Uneven grip width'],
    tips: ['Arch your upper back slightly for stability', 'Keep the bar path diagonal, not straight up', 'Use a spotter or safety bars'],
  },
  {
    name: 'Deadlift', category: 'Compound', equipment: 'Barbell',
    muscles: ['Hamstrings', 'Glutes', 'Erectors', 'Lats', 'Traps', 'Core'],
    steps: [
      'Stand with feet hip-width, bar over mid-foot (about 1 inch from shins).',
      'Hinge at the hips, push them back. Grip the bar just outside your legs.',
      'Drop your hips until shins touch the bar. Chest tall, lats engaged (think: protect your armpits).',
      'Take a big breath, brace your core. Push the floor away — do not pull the bar up.',
      'Keep the bar dragging your shins as it passes your knees, then drive your hips through.',
      'Lock out by squeezing glutes at the top. Stand tall.',
    ],
    mistakes: ['Jerking the bar off the floor', 'Rounding the lower back under load', 'Bar drifting away from the body', 'Hyperextending at the top'],
    tips: ['Hook grip reduces bar movement', 'Mixed grip is fine but can cause muscle imbalances', 'Chalk or straps help at heavier weights'],
  },
  {
    name: 'Pull-up', category: 'Compound', equipment: 'Pull-up Bar',
    muscles: ['Lats', 'Biceps', 'Rear Delts', 'Core'],
    steps: [
      'Hang from the bar with a pronated (overhand) grip, hands slightly wider than shoulders.',
      'Engage your core and squeeze your glutes to avoid swinging.',
      'Depress and retract your scapula first — pull your shoulder blades down and back.',
      'Drive your elbows toward your hips as you pull your chest to the bar.',
      'Lower with control — a 3-second negative builds serious strength.',
    ],
    mistakes: ['Kipping without building base strength', 'Not going to full dead hang', 'Shrugging instead of retracting scapula'],
    tips: ['Negative pull-ups are the best way to build up to your first full rep', 'Assisted band pull-ups are perfectly valid'],
  },
];

export const martialArtsPrograms = {
  boxing: {
    name: 'Boxing Fitness',
    color: '#ff5c35',
    sessions: [
      { day: 'Monday', name: 'Technique & Footwork', duration: 60, drills: [
        { name: 'Jump Rope Warmup', duration: '5 min', type: 'conditioning' },
        { name: 'Shadow Boxing — Jab-Cross', duration: '3 × 3 min', type: 'technique' },
        { name: 'Footwork Patterns', duration: '3 × 3 min', type: 'technique' },
        { name: 'Heavy Bag — Power Combos', duration: '5 × 3 min', type: 'bag' },
        { name: 'Slip & Roll Defense', duration: '2 × 3 min', type: 'technique' },
        { name: 'Core Circuit', duration: '10 min', type: 'conditioning' },
      ]},
      { day: 'Wednesday', name: 'Conditioning', duration: 50, drills: [
        { name: 'Jump Rope Intervals', duration: '10 min', type: 'conditioning' },
        { name: 'Shadow Boxing — Full Combos', duration: '5 × 3 min', type: 'technique' },
        { name: 'Heavy Bag — Speed Rounds', duration: '4 × 2 min', type: 'bag' },
        { name: 'Burpee-Jab Combo', duration: '4 × 1 min', type: 'conditioning' },
      ]},
      { day: 'Friday', name: 'Sparring Prep', duration: 70, drills: [
        { name: 'Warmup Shadow Boxing', duration: '10 min', type: 'technique' },
        { name: 'Pad Work Combos', duration: '6 × 3 min', type: 'pad' },
        { name: 'Defensive Drills', duration: '3 × 3 min', type: 'technique' },
        { name: 'Heavy Bag Finisher', duration: '3 × 3 min', type: 'bag' },
        { name: 'Cooldown Stretching', duration: '10 min', type: 'recovery' },
      ]},
    ],
    roundTimer: { work: 180, rest: 60 },
  },
  bjj: {
    name: 'Brazilian Jiu-Jitsu',
    color: '#4da6ff',
    sessions: [
      { day: 'Tuesday', name: 'Ground Mobility & Basics', duration: 60, drills: [
        { name: 'Shrimping (Hip Escape)', duration: '3 × 30 reps', type: 'movement' },
        { name: 'Bridges & Hip Thrusts', duration: '3 × 20 reps', type: 'movement' },
        { name: 'Forward & Back Rolls', duration: '3 × 10 reps', type: 'movement' },
        { name: 'Guard Retention Drill', duration: '3 × 3 min', type: 'technique' },
        { name: 'Armbar from Guard', duration: '15 min drilling', type: 'technique' },
        { name: 'Grip Strength Exercises', duration: '10 min', type: 'conditioning' },
      ]},
      { day: 'Thursday', name: 'Positional Sparring', duration: 60, drills: [
        { name: 'Mobility Flow Warmup', duration: '10 min', type: 'movement' },
        { name: 'Mount Escape Drills', duration: '3 × 5 min', type: 'technique' },
        { name: 'Half Guard Passing', duration: '3 × 5 min', type: 'technique' },
        { name: 'Positional Rounds', duration: '5 × 5 min', type: 'sparring' },
      ]},
    ],
    roundTimer: { work: 300, rest: 60 },
  },
  taekwondo: {
    name: 'Taekwondo Conditioning',
    color: '#3ddc84',
    sessions: [
      { day: 'Monday', name: 'Flexibility & Kicks', duration: 60, drills: [
        { name: 'Dynamic Stretching Warmup', duration: '10 min', type: 'flexibility' },
        { name: 'Front Kick Drill', duration: '3 × 20 reps each leg', type: 'technique' },
        { name: 'Side Kick Progression', duration: '3 × 15 reps each leg', type: 'technique' },
        { name: 'Roundhouse Kick — Targets', duration: '4 × 10 reps', type: 'technique' },
        { name: 'Balance & Stance Work', duration: '3 × 2 min', type: 'technique' },
        { name: 'Plyometric Jumps', duration: '3 × 10 reps', type: 'conditioning' },
      ]},
      { day: 'Thursday', name: 'Speed & Power', duration: 55, drills: [
        { name: 'Jump Rope', duration: '5 min', type: 'conditioning' },
        { name: 'Speed Kick Combos', duration: '5 × 2 min', type: 'technique' },
        { name: 'Board Breaking Prep', duration: '15 min', type: 'technique' },
        { name: 'Flying Kick Drills', duration: '3 × 5 reps', type: 'technique' },
        { name: 'Poomsae Practice', duration: '15 min', type: 'technique' },
      ]},
    ],
    roundTimer: { work: 120, rest: 30 },
  },
};

export const weeklyStats = [
  { week: 'W1', weight: 75 },
  { week: 'W2', weight: 74.2 },
  { week: 'W3', weight: 73.5 },
  { week: 'W4', weight: 72.8 },
  { week: 'W5', weight: 72.1 },
  { week: 'Now', weight: 72 },
];

export const strengthProgress = [
  { week: 'W1', bench: 50, squat: 70, deadlift: 90 },
  { week: 'W2', bench: 52.5, squat: 72.5, deadlift: 95 },
  { week: 'W3', bench: 55, squat: 75, deadlift: 100 },
  { week: 'W4', bench: 57.5, squat: 77.5, deadlift: 105 },
  { week: 'Now', bench: 60, squat: 80, deadlift: 110 },
];
