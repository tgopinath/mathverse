import type { Level } from '../lib/learning';

export type AgeGroup = 'little' | 'curious' | 'champion';

export interface Skill {
  id: string;
  title: string;
  objective: string;
  category: 'number' | 'addition' | 'subtraction' | 'multiplication' | 'division' | 'geometry' | 'measurement' | 'time' | 'money' | 'logic' | 'reading';
  ages: AgeGroup[];
  prerequisites: string[];
}

export const SKILLS: Skill[] = [
  { id: 'count-10', title: 'Counting to 10', objective: 'Count up to 10 objects, saying one number for each object.', category: 'number', ages: ['little', 'curious', 'champion'], prerequisites: [] },
  { id: 'count-20', title: 'Counting to 20', objective: 'Count sets of 11 to 20 objects accurately.', category: 'number', ages: ['little', 'curious', 'champion'], prerequisites: ['count-10'] },
  { id: 'recognise', title: 'Number recognition', objective: 'Recognise written numbers up to 20.', category: 'number', ages: ['little', 'curious', 'champion'], prerequisites: [] },
  { id: 'order', title: 'Number order', objective: 'Put numbers in order and count in 1s, 2s, 5s and 10s.', category: 'number', ages: ['little', 'curious', 'champion'], prerequisites: ['count-10'] },
  { id: 'before-after', title: 'Before, after, between', objective: 'Name the number that comes before, after or between.', category: 'number', ages: ['curious', 'champion'], prerequisites: ['order'] },
  { id: 'add-objects', title: 'Adding with objects', objective: 'Put two groups together and count how many altogether.', category: 'addition', ages: ['little', 'curious', 'champion'], prerequisites: ['count-10'] },
  { id: 'add-line', title: 'Adding on a number line', objective: 'Count on from a number using a number line.', category: 'addition', ages: ['curious', 'champion'], prerequisites: ['add-objects', 'order'] },
  { id: 'sub-objects', title: 'Taking away', objective: 'Take objects away and count how many are left.', category: 'subtraction', ages: ['little', 'curious', 'champion'], prerequisites: ['add-objects'] },
  { id: 'sub-missing', title: 'Missing-number subtraction', objective: 'Work out how many were taken away.', category: 'subtraction', ages: ['curious', 'champion'], prerequisites: ['sub-objects'] },
  { id: 'bonds', title: 'Number bonds', objective: 'Find two numbers that make a total.', category: 'addition', ages: ['little', 'curious', 'champion'], prerequisites: ['add-objects'] },
  { id: 'place-value', title: 'Tens and ones', objective: 'Read two-digit numbers as tens and ones.', category: 'number', ages: ['champion'], prerequisites: ['count-20'] },
  { id: 'sub-line', title: 'Counting back', objective: 'Subtract by counting back on a number line.', category: 'subtraction', ages: ['curious', 'champion'], prerequisites: ['sub-objects', 'order'] },
  { id: 'equal-groups', title: 'Equal groups', objective: 'Make groups with the same number in each.', category: 'multiplication', ages: ['curious', 'champion'], prerequisites: ['add-objects'] },
  { id: 'skip-count', title: 'Skip counting', objective: 'Count in 2s, 3s, 4s, 5s and 10s.', category: 'multiplication', ages: ['curious', 'champion'], prerequisites: ['order'] },
  { id: 'times-tables', title: 'Times tables', objective: 'Use repeated addition and the 2, 3, 4, 5 and 10 tables.', category: 'multiplication', ages: ['curious', 'champion'], prerequisites: ['equal-groups'] },
  { id: 'arrays', title: 'Arrays', objective: 'Build and read rows and columns as multiplication.', category: 'multiplication', ages: ['curious', 'champion'], prerequisites: ['equal-groups'] },
  { id: 'sharing', title: 'Fair sharing', objective: 'Share a set equally and find how many each gets.', category: 'division', ages: ['little', 'curious', 'champion'], prerequisites: ['count-10'] },
  { id: 'remainders', title: 'Remainders', objective: 'Notice what is left over after sharing.', category: 'division', ages: ['champion'], prerequisites: ['sharing'] },
  { id: 'fractions', title: 'Fractions', objective: 'Recognise halves, quarters and simple fractions of a whole.', category: 'division', ages: ['curious', 'champion'], prerequisites: ['sharing'] },
  { id: 'fraction-compare', title: 'Comparing fractions', objective: 'Compare unit fractions and find equivalent fractions.', category: 'division', ages: ['champion'], prerequisites: ['fractions'] },
  { id: 'decimals', title: 'Tenths and decimals', objective: 'Write tenths as decimals, such as 3/10 = 0.3.', category: 'division', ages: ['champion'], prerequisites: ['fraction-compare'] },
  { id: 'fraction-add', title: 'Adding unlike fractions', objective: 'Add and subtract fractions with unlike denominators, including mixed numbers (Grade 5).', category: 'division', ages: ['champion'], prerequisites: ['fraction-compare'] },
  { id: 'fraction-multiply', title: 'Multiplying and dividing fractions', objective: 'Multiply fractions, multiply a fraction by a whole number, and divide unit fractions and whole numbers (Grade 5).', category: 'division', ages: ['champion'], prerequisites: ['fraction-add'] },
  { id: 'decimal-place', title: 'Thousandths', objective: 'Read, compare and round decimals to thousandths (Grade 5).', category: 'division', ages: ['champion'], prerequisites: ['decimals'] },
  { id: 'decimal-ops', title: 'Decimal operations', objective: 'Add, subtract, multiply and divide decimals to hundredths and thousandths (Grade 5).', category: 'division', ages: ['champion'], prerequisites: ['decimal-place'] },
  { id: 'shapes-2d', title: '2D shapes', objective: 'Name and match circles, squares, triangles, rectangles and more.', category: 'geometry', ages: ['little', 'curious', 'champion'], prerequisites: [] },
  { id: 'shapes-3d', title: '3D shapes', objective: 'Recognise cubes, spheres, cylinders and cones in everyday things.', category: 'geometry', ages: ['curious', 'champion'], prerequisites: ['shapes-2d'] },
  { id: 'symmetry', title: 'Symmetry', objective: 'Complete a picture so both sides match.', category: 'geometry', ages: ['little', 'curious', 'champion'], prerequisites: [] },
  { id: 'patterns', title: 'Patterns', objective: 'Continue repeating patterns of shapes and colours.', category: 'geometry', ages: ['little', 'curious', 'champion'], prerequisites: [] },
  { id: 'compare-measure', title: 'Comparing sizes', objective: 'Compare long and short, tall and short, heavy and light.', category: 'measurement', ages: ['little', 'curious', 'champion'], prerequisites: [] },
  { id: 'length', title: 'Measuring length', objective: 'Measure length with equal blocks.', category: 'measurement', ages: ['curious', 'champion'], prerequisites: ['compare-measure', 'count-10'] },
  { id: 'weight', title: 'Weight', objective: 'Balance a scale using kilogram weights.', category: 'measurement', ages: ['champion'], prerequisites: ['compare-measure', 'add-objects'] },
  { id: 'capacity', title: 'Capacity', objective: 'Full, empty and half full; measure in cups.', category: 'measurement', ages: ['little', 'curious', 'champion'], prerequisites: [] },
  { id: 'routines', title: 'Daily routines', objective: 'Put the events of a day in order.', category: 'time', ages: ['little', 'curious', 'champion'], prerequisites: [] },
  { id: 'calendar', title: 'Days and months', objective: 'Know the order of the days of the week and months of the year.', category: 'time', ages: ['curious', 'champion'], prerequisites: ['routines'] },
  { id: 'clock', title: 'Telling time', objective: "Read and set o'clock, half past and quarter times.", category: 'time', ages: ['curious', 'champion'], prerequisites: [] },
  { id: 'coins', title: 'Coins and notes', objective: 'Recognise Indian rupee coins and notes.', category: 'money', ages: ['curious', 'champion'], prerequisites: [] },
  { id: 'money-add', title: 'Paying', objective: 'Make an amount with coins and add prices.', category: 'money', ages: ['curious', 'champion'], prerequisites: ['coins', 'add-objects'] },
  { id: 'change', title: 'Giving change', objective: 'Work out change by subtracting from the amount paid.', category: 'money', ages: ['champion'], prerequisites: ['money-add', 'sub-objects'] },
  { id: 'sequences', title: 'Number paths', objective: 'Follow a counting rule through a maze.', category: 'logic', ages: ['little', 'curious', 'champion'], prerequisites: ['order'] },
  { id: 'logic', title: 'Logic grids', objective: 'Complete a mini sudoku using row and column rules.', category: 'logic', ages: ['curious', 'champion'], prerequisites: [] },
  { id: 'word-problems', title: 'Story problems', objective: 'Hear a short story and choose the sum that solves it.', category: 'logic', ages: ['curious', 'champion'], prerequisites: ['add-objects', 'sub-objects'] },
  { id: 'letters', title: 'Letters and sounds', objective: 'Hear a word and find the letter it starts or ends with, or the vowel in the middle.', category: 'reading', ages: ['little', 'curious', 'champion'], prerequisites: [] },
  { id: 'read-words', title: 'Reading words', objective: 'Read short words, number words and simple sentences and match them to pictures.', category: 'reading', ages: ['curious', 'champion'], prerequisites: ['letters'] },
  { id: 'sight-words', title: 'Sight words', objective: 'Recognise common words like "the", "said" and "because" on sight.', category: 'reading', ages: ['little', 'curious', 'champion'], prerequisites: [] },
  { id: 'classify', title: 'Sorting and reasoning', objective: 'Find the odd one out and solve number riddles.', category: 'logic', ages: ['little', 'curious', 'champion'], prerequisites: [] },
];

export const skillById = (id: string) => SKILLS.find((s) => s.id === id)!;

export type WorldId =
  | 'forest' | 'village' | 'mountain' | 'galaxy' | 'candy'
  | 'shape' | 'measure' | 'time' | 'money' | 'puzzle' | 'words';

export interface World {
  id: WorldId;
  title: string;
  tagline: string;
  color: string;
  color2: string;
  sky: string;
  open: boolean;
  /** Always open, whatever the maths stars (Word Garden: reading sits alongside maths). */
  free?: boolean;
  objectives: string[];
  music: number[];
}

export const WORLDS: World[] = [
  { id: 'forest', title: 'Number Forest', tagline: 'Count with the forest friends', color: '#3fa35b', color2: '#a5e887', sky: '#c8f1ff', open: true,
    objectives: ['Count objects to 20', 'Recognise numbers', 'Put numbers in order', 'Before, after and between'], music: [60, 64, 67, 72, 67, 64] },
  { id: 'village', title: 'Addition Village', tagline: 'Put things together', color: '#f08a24', color2: '#ffd39a', sky: '#ffeccc', open: true,
    objectives: ['Add groups of objects', 'Count on along a number line', 'Add within 20 and beyond'], music: [62, 66, 69, 74, 69, 66] },
  { id: 'mountain', title: 'Subtraction Mountain', tagline: 'Take away and find what is left', color: '#5b6be0', color2: '#c3cbff', sky: '#e2e7ff', open: true,
    objectives: ['Take objects away', 'Count what is left', 'Find how many were taken'], music: [57, 60, 64, 69, 64, 60] },
  { id: 'galaxy', title: 'Multiplication Galaxy', tagline: 'Equal groups among the stars', color: '#5b4bd6', color2: '#b9b0ff', sky: '#20184d', open: true, objectives: ['Make equal groups', 'Skip count in 2s, 3s, 4s, 5s and 10s', 'Build arrays', 'Times tables'], music: [55, 59, 62, 67, 71, 67, 62, 59] },
  { id: 'candy', title: 'Candy Kingdom', tagline: 'Share sweets fairly', color: '#e2569b', color2: '#ffc2e0', sky: '#ffe6f2', open: true, objectives: ['Share fairly', 'Find how many each gets', 'Remainders', 'Halves, quarters and fractions', 'Equal fractions and decimals', 'Grade 5: add, subtract, multiply and divide fractions', 'Grade 5: decimals to thousandths'], music: [64, 67, 71, 76, 71, 67] },
  { id: 'shape', title: 'Shape City', tagline: 'Build with shapes', color: '#1f9fd8', color2: '#a6e3ff', sky: '#dff4ff', open: true, objectives: ['2D and 3D shapes', 'Build with shapes', 'Patterns', 'Symmetry'], music: [60, 64, 67, 69, 67, 64] },
  { id: 'measure', title: 'Measurement Island', tagline: 'Long, short, heavy, light', color: '#1fae94', color2: '#a8f0e0', sky: '#dcfff7', open: true, objectives: ['Longer, shorter, heavier, lighter', 'Measure length with blocks', 'Balance weights', 'Full, empty and cups'], music: [62, 65, 69, 72, 69, 65] },
  { id: 'time', title: 'Time Town', tagline: 'Tick-tock around the clock', color: '#e6a800', color2: '#ffe38a', sky: '#fff7d6', open: true, objectives: ['Daily routines', 'Days and months', "O'clock, half past and quarter times"], music: [60, 62, 64, 65, 67, 65, 64, 62] },
  { id: 'money', title: 'Money Market', tagline: 'Shop with play rupees', color: '#4f9d3a', color2: '#c6eba8', sky: '#eefbe3', open: true, objectives: ['Rupee coins and notes', 'Pay the right amount', 'Add prices', 'Give change'], music: [57, 61, 64, 69, 64, 61] },
  { id: 'puzzle', title: 'Brain Puzzle Kingdom', tagline: 'Patterns, mazes and logic', color: '#9b45b8', color2: '#e6b8f5', sky: '#f6e6ff', open: true, objectives: ['Number paths', 'Mini sudoku', 'Odd one out and riddles', 'Story problems'], music: [59, 62, 66, 71, 66, 62] },
  { id: 'words', title: 'Word Garden', tagline: 'Read alongside your maths', color: '#2f9e8f', color2: '#a9ecd9', sky: '#e3fbf3', open: true, free: true,
    objectives: ['Letters at the start, end and middle of words', 'Read short words and number words', 'Read simple sentences', 'Sight words'], music: [60, 65, 69, 72, 69, 65] },
];

export const worldById = (id: string) => WORLDS.find((w) => w.id === id);

export interface GameMeta {
  id: string;
  worldId: WorldId;
  title: string;
  blurb: string;
  howTo: string;
  skills: string[];
  /** Skill tracked per level when it differs from the primary skill. */
  levelSkills?: Partial<Record<Level, string[]>>;
  sprite: string;
  /** Unpublished by an admin, or a bonus game with no published questions yet. */
  hidden?: boolean;
  /** Built from admin-authored questions (Bonus Challenges). */
  bonus?: boolean;
}

export const GAMES: GameMeta[] = [
  { id: 'animal-counter', worldId: 'forest', title: 'Animal Counter', blurb: 'Tap each animal to count it.', howTo: 'Tap every animal once to count it. Then choose the number.', skills: ['count-10'], levelSkills: { 3: ['count-20'] }, sprite: 'bunny' },
  { id: 'fruit-basket', worldId: 'forest', title: 'Fruit Basket', blurb: 'Fill the basket with the right number.', howTo: 'Drag fruit from the tree into the basket. Tap Done when it matches the number.', skills: ['count-10'], levelSkills: { 3: ['count-20'] }, sprite: 'apple' },
  { id: 'number-train', worldId: 'forest', title: 'Number Train', blurb: 'Couple the carriages in order.', howTo: 'Tap the carriages from the smallest number to the biggest.', skills: ['order'], sprite: 'train' },
  { id: 'bubble-numbers', worldId: 'forest', title: 'Bubble Numbers', blurb: 'Pop the bubbles with the right number.', howTo: 'Listen for the number, then pop every bubble that has it.', skills: ['recognise'], levelSkills: { 3: ['before-after'] }, sprite: 'bubble' },
  { id: 'fruit-addition', worldId: 'village', title: 'Fruit Addition', blurb: 'Pour two baskets together.', howTo: 'Tap both baskets to pour the fruit into the bowl. Count them all and choose the total.', skills: ['add-objects'], sprite: 'orange' },
  { id: 'number-bridge', worldId: 'village', title: 'Number Bridge', blurb: 'Hop the frog to build a bridge.', howTo: 'Help Frog hop along the stones. Each correct hop adds a plank to the bridge.', skills: ['add-line'], levelSkills: { 1: ['add-objects'] }, sprite: 'frog' },
  { id: 'balloon-pop', worldId: 'mountain', title: 'Balloon Pop', blurb: 'Pop balloons and count what is left.', howTo: 'Pop the balloons you are asked to, then count the ones still flying.', skills: ['sub-objects'], levelSkills: { 3: ['sub-missing'] }, sprite: 'balloon' },
  { id: 'candy-takeaway', worldId: 'mountain', title: 'Candy Takeaway', blurb: 'Share candies and count the rest.', howTo: 'Give candies to Bunny, then type how many are left in the jar.', skills: ['sub-objects'], sprite: 'candy' },
  { id: 'missing-number', worldId: 'forest', title: 'Missing Number', blurb: 'Fill the gaps in the number path.', howTo: 'Some stones lost their numbers. Pick the number that goes in each gap.', skills: ['order'], levelSkills: { 3: ['skip-count'] }, sprite: 'star' },
  { id: 'number-detective', worldId: 'forest', title: 'Number Detective', blurb: 'Match a picture of a number to its sign.', howTo: 'Look at the dots or blocks. How many? Tap the sign with that number.', skills: ['recognise'], levelSkills: { 3: ['place-value'] }, sprite: 'chick' },
  { id: 'rocket-addition', worldId: 'village', title: 'Rocket Addition', blurb: 'Pick two fuel cans to launch.', howTo: 'The rocket needs an exact amount of fuel. Pick two cans that add up to it.', skills: ['bonds'], sprite: 'rocket' },
  { id: 'bakery-calculator', worldId: 'village', title: 'Bakery Calculator', blurb: 'Fill an order and add it up.', howTo: 'Put the cupcakes and cookies on the tray, then type how many treats altogether.', skills: ['add-objects'], sprite: 'cupcake' },
  { id: 'rabbit-run', worldId: 'mountain', title: 'Rabbit Run', blurb: 'Hop back down the number line.', howTo: 'Bunny hops backwards to take away. Where will Bunny land?', skills: ['sub-line'], levelSkills: { 1: ['sub-objects'] }, sprite: 'bunny' },
  { id: 'subtraction-rescue', worldId: 'mountain', title: 'Subtraction Rescue', blurb: 'Find the missing number to rescue Chick.', howTo: 'One number in the take-away is missing. Find it to pull Chick up.', skills: ['sub-objects'], levelSkills: { 2: ['sub-missing'], 3: ['sub-missing'] }, sprite: 'chick' },
  { id: 'star-groups', worldId: 'galaxy', title: 'Star Groups', blurb: 'Give every planet the same number of stars.', howTo: 'Tap a planet to give it a star. Every planet needs the same number.', skills: ['equal-groups'], sprite: 'planet' },
  { id: 'alien-multiplication', worldId: 'galaxy', title: 'Alien Snacks', blurb: 'Feed hungry aliens.', howTo: 'Each alien wants the same number of snacks. How many snacks altogether?', skills: ['times-tables'], levelSkills: { 1: ['equal-groups'] }, sprite: 'alien' },
  { id: 'space-tables', worldId: 'galaxy', title: 'Space Tables', blurb: 'Skip count across the star chart.', howTo: 'Count in 2s, 5s or 10s. Tap each number you land on.', skills: ['skip-count'], levelSkills: { 3: ['times-tables'] }, sprite: 'star3' },
  { id: 'robot-factory', worldId: 'galaxy', title: 'Robot Factory', blurb: 'Build arrays of robot parts.', howTo: 'Use the buttons to set rows and columns until the panel matches the order.', skills: ['arrays'], sprite: 'gear' },
  { id: 'candy-sharing', worldId: 'candy', title: 'Candy Sharing', blurb: 'Share candies fairly.', howTo: 'Tap a friend to give them a candy. Everyone must get the same.', skills: ['sharing'], levelSkills: { 3: ['remainders'] }, sprite: 'candy' },
  { id: 'pizza-party', worldId: 'candy', title: 'Pizza Party', blurb: 'Top a half, a quarter or a fraction.', howTo: 'Tap slices to add toppings until you have the right fraction.', skills: ['fractions'], sprite: 'pizzaslice' },
  { id: 'fraction-wall', worldId: 'candy', title: 'Fraction Wall', blurb: 'Bigger pieces, equal fractions and decimals.', howTo: 'Look at the bars. Pick the bigger piece, the matching fraction, or the decimal.', skills: ['fraction-compare'], levelSkills: { 3: ['decimals'] }, sprite: 'fracwall' },
  { id: 'fraction-lab', worldId: 'candy', title: 'Fraction Lab', blurb: 'Add, take away, multiply and divide fractions.', howTo: 'Read the sum. Use the bars to help, then pick the answer in its simplest form.', skills: ['fraction-add'], levelSkills: { 3: ['fraction-multiply'] }, sprite: 'fracwall' },
  { id: 'decimal-dock', worldId: 'candy', title: 'Decimal Dock', blurb: 'Compare, round and work with decimals.', howTo: 'Line up the decimal points. Pick the bigger number, the rounded number or the answer.', skills: ['decimal-place'], levelSkills: { 2: ['decimal-ops'], 3: ['decimal-ops'] }, sprite: 'ruler' },
  { id: 'shape-builder', worldId: 'shape', title: 'Shape Builder', blurb: 'Build houses, cars and rockets.', howTo: 'Look at the dotted outline. Pick the shape that fits it.', skills: ['shapes-2d'], sprite: 'house' },
  { id: 'shape-detective', worldId: 'shape', title: 'Shape Detective', blurb: 'Find shapes in everyday things.', howTo: 'Which things are shaped like the one on the sign? Tap them.', skills: ['shapes-2d'], levelSkills: { 3: ['shapes-3d'] }, sprite: 'dice' },
  { id: 'mirror-magic', worldId: 'shape', title: 'Mirror Magic', blurb: 'Make both sides match.', howTo: 'Tap squares on the right so it matches the left, like a mirror.', skills: ['symmetry'], sprite: 'window' },
  { id: 'pattern-painter', worldId: 'shape', title: 'Pattern Painter', blurb: 'Continue the pattern.', howTo: 'Say the pattern out loud, then pick what comes next.', skills: ['patterns'], sprite: 'shapes' },
  { id: 'measuring-mission', worldId: 'measure', title: 'Measuring Mission', blurb: 'Compare, measure and balance.', howTo: 'Compare sizes, measure with blocks, and balance the scale.', skills: ['compare-measure'], levelSkills: { 2: ['length'], 3: ['weight'] }, sprite: 'ruler' },
  { id: 'fill-it-up', worldId: 'measure', title: 'Fill It Up', blurb: 'Full, empty and pouring cups.', howTo: 'Find full and empty glasses, pour cups of water, and fill the jug.', skills: ['capacity'], sprite: 'jug' },
  { id: 'clock-adventure', worldId: 'time', title: 'Clock Adventure', blurb: 'Set the clock hands.', howTo: 'Drag the short hand to the hour and the long hand to the minutes, or use the buttons.', skills: ['clock'], sprite: 'clock' },
  { id: 'day-planner', worldId: 'time', title: 'Day Planner', blurb: 'Order the day, the week and the year.', howTo: 'Put the day in order, then find the days and months that come before and after.', skills: ['routines'], levelSkills: { 2: ['calendar'], 3: ['calendar'] }, sprite: 'sun' },
  { id: 'little-supermarket', worldId: 'money', title: 'Little Supermarket', blurb: 'Pay with play rupees.', howTo: 'Tap coins and notes to pay exactly what the shop asks. Tap the counter to take money back.', skills: ['money-add'], levelSkills: { 1: ['coins'] }, sprite: 'bag' },
  { id: 'change-maker', worldId: 'money', title: 'Change Maker', blurb: 'Find coins and give change.', howTo: 'Find the right coin, then give the customer their change.', skills: ['coins'], levelSkills: { 2: ['change'], 3: ['change'] }, sprite: 'coin' },
  { id: 'math-maze', worldId: 'puzzle', title: 'Math Maze', blurb: 'Count your way to the treasure.', howTo: 'Move one square at a time onto the next number in the counting rule.', skills: ['sequences'], levelSkills: { 3: ['skip-count'] }, sprite: 'puzzle' },
  { id: 'number-sudoku', worldId: 'puzzle', title: 'Number Sudoku', blurb: 'A tiny sudoku for big thinkers.', howTo: 'Fill each row and column with every number once.', skills: ['logic'], sprite: 'tile' },
  { id: 'treasure-logic', worldId: 'puzzle', title: 'Treasure Logic', blurb: 'Odd ones out and number riddles.', howTo: 'Find what does not belong, or solve the riddle, to open the chest.', skills: ['classify'], sprite: 'chest' },
  { id: 'story-time', worldId: 'puzzle', title: 'Story Time', blurb: 'Listen to a little story, then solve it.', howTo: 'Hear each page of the story. Then pick the number that answers the question.', skills: ['word-problems'], sprite: 'book' },
  { id: 'letter-sounds', worldId: 'words', title: 'Letter Sounds', blurb: 'Which letter does the word start with?', howTo: 'Listen to the word for the picture. Tap the letter it starts with, ends with, or the missing middle letter.', skills: ['letters'], sprite: 'book' },
  { id: 'read-match', worldId: 'words', title: 'Read and Match', blurb: 'Read the words, find the picture.', howTo: 'Read the word or sentence yourself. Tap the picture that matches it.', skills: ['read-words'], sprite: 'apple' },
  { id: 'sight-pop', worldId: 'words', title: 'Sight Word Pop', blurb: 'Hear a word and pop it.', howTo: 'Listen to the word. Pop the bubble that shows it.', skills: ['sight-words'], sprite: 'bubble' },
];

// One Bonus Challenges game per world, filled from the admin question bank.
for (const w of ['forest', 'village', 'mountain', 'galaxy', 'candy', 'shape', 'measure', 'time', 'money', 'puzzle', 'words'] as WorldId[]) {
  GAMES.push({ id: `bonus-${w}`, worldId: w, title: 'Bonus Challenges', blurb: 'New challenges from the MathVerse team.', howTo: 'Listen to each challenge and answer it your way.', skills: ['count-10'], sprite: 'star3', hidden: true, bonus: true });
}

export const gameById = (id: string) => GAMES.find((g) => g.id === id);
export const gamesInWorld = (id: WorldId) => GAMES.filter((g) => g.worldId === id && !g.hidden);
export const skillsForLevel = (g: GameMeta, level: Level) => g.levelSkills?.[level] ?? g.skills;

export const TRACKS: Record<AgeGroup, { name: string; ages: string; startLevel: Level; color: string }> = {
  little: { name: 'Little Explorers', ages: '3–5', startLevel: 1, color: '#7ed957' },
  curious: { name: 'Curious Learners', ages: '5–6', startLevel: 1, color: '#ffb340' },
  champion: { name: 'Math Champions', ages: '6–8', startLevel: 2, color: '#8b6cf6' },
};

export const ROUNDS = 5;
