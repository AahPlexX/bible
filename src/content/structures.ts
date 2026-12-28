/** Hand-picked literary movements of well-known chapters. */
export interface Movement {
  from: number
  to: number
  /** Matching letters (A, A′) mark mirrored sections. */
  label: string
  note: string
}

const movements = (rows: [number, number, string, string][]): Movement[] =>
  rows.map(([from, to, label, note]) => ({ from, to, label, note }))

export const STRUCTURES: Record<string, Movement[]> = {
  'GEN.1': movements([
    [
      1,
      2,
      'Opening',
      'The earth is “formless and void”. The six days first give it form, then fill it.',
    ],
    [3, 5, 'A · Light', 'Day one forms light and dark. Day four will fill them.'],
    [6, 8, 'B · Sky and waters', 'Day two forms sky and sea. Day five will fill them.'],
    [9, 13, 'C · Land', 'Day three forms land and plants. Day six will fill it.'],
    [14, 19, 'A′ · Lights', 'Sun, moon and stars fill what day one formed.'],
    [20, 23, 'B′ · Fish and birds', 'Creatures fill what day two formed.'],
    [24, 31, 'C′ · Animals and people', 'Living things fill the land; the climax is humanity.'],
  ]),
  'GEN.11': movements([
    [1, 4, 'A · Humanity gathers', '“Come, let us make…”: one people building upward.'],
    [5, 5, 'Turning point', 'The Lord comes down to see. The story pivots here.'],
    [
      6,
      9,
      'A′ · Humanity scatters',
      '“Come, let Us go down…” answers their words and reverses their plan.',
    ],
  ]),
  'JDG.2': movements([
    [6, 10, 'A generation passes', 'Memory of what God did fades.'],
    [11, 15, 'Forsaking and trouble', 'The first half of the cycle that repeats through the book.'],
    [
      16,
      19,
      'Rescue and relapse',
      'A judge saves them; after the judge dies they turn back, worse than before.',
    ],
  ]),
  'PSA.1': movements([
    [
      1,
      3,
      'The rooted life',
      'Walk, stand, sit: a slow slide refused, then the picture of a planted tree.',
    ],
    [4, 5, 'Contrast', '“Not so the wicked”: chaff against tree.'],
    [6, 6, 'Summary', 'Two ways, two ends.'],
  ]),
  'PSA.8': movements([
    [1, 1, 'A · Frame', 'The psalm opens with the line it will close on.'],
    [2, 8, 'Wonder', 'From children to stars to the smallness and honour of people.'],
    [9, 9, 'A′ · Frame', 'The opening line returns, now heard after all that lies between.'],
  ]),
  'PSA.23': movements([
    [1, 3, 'The shepherd', 'God is spoken about: “He leads me.”'],
    [
      4,
      5,
      'Into the valley',
      'The voice turns to God directly: “You are with me.” The host replaces the shepherd.',
    ],
    [6, 6, 'Home', 'Following becomes dwelling.'],
  ]),
  'PSA.42': movements([
    [1, 4, 'Thirst', 'Longing and memory.'],
    [5, 5, 'Refrain', 'The singer argues with his own soul.'],
    [6, 10, 'Deep calls to deep', 'The trouble is described again, more fiercely.'],
    [11, 11, 'Refrain', 'The same words return, and continue into Psalm 43.'],
  ]),
  'PSA.46': movements([
    [1, 3, 'Earth shakes', 'Chaos in nature.'],
    [4, 7, 'City stands', 'A river in the city against the roaring sea, closing with a refrain.'],
    [8, 11, 'War ends', 'Chaos among nations is stilled, closing with the refrain again.'],
  ]),
  'PSA.67': movements([
    [1, 2, 'A · Blessing sought', 'Bless us, so that all nations may know.'],
    [3, 3, 'B · Refrain', 'Let the peoples praise You.'],
    [4, 4, 'C · Centre', 'The nations rejoice under fair rule. The mirrored shape points here.'],
    [5, 5, 'B′ · Refrain', 'The refrain repeats.'],
    [6, 7, 'A′ · Blessing given', 'God blesses, and the ends of the earth revere Him.'],
  ]),
  'PSA.103': movements([
    [1, 5, 'Praise, my soul', 'Personal benefits counted one by one.'],
    [
      6,
      19,
      'Compassion',
      'Widens to Israel: as high as heaven, as far as east from west, as a father.',
    ],
    [20, 22, 'Praise, all creation', 'Ends where it began: “Bless the Lord, O my soul.”'],
  ]),
  'PSA.136': movements([
    [1, 3, 'Call to thanks', 'Every line is answered by the same refrain.'],
    [4, 9, 'Creation', 'Heavens, earth and lights.'],
    [10, 22, 'Rescue', 'Egypt, the sea, the wilderness and the land.'],
    [23, 26, 'Remembering us', 'History arrives at the singers, then returns to thanks.'],
  ]),
  'ECC.3': movements([
    [1, 1, 'Theme', 'There is a season for everything.'],
    [2, 8, 'Fourteen pairs', 'Opposites balanced line by line, covering the whole of life.'],
    [9, 15, 'Reflection', 'What does the worker gain? The teacher weighs the poem.'],
  ]),
  'ISA.6': movements([
    [1, 4, 'Vision', '“Holy, holy, holy”.'],
    [5, 7, 'Cleansing', '“Woe to me” is answered by a coal from the altar.'],
    [8, 13, 'Commission', '“Here am I” leads to a hard message with a seed of hope.'],
  ]),
  'ISA.53': movements([
    [1, 3, 'Rejected', 'Despised and passed over.'],
    [4, 6, 'Bearing', '“He” and “we” trade places line by line.'],
    [7, 9, 'Silent', 'Like a lamb, to death and burial.'],
    [10, 12, 'Vindicated', 'Loss turns to reward.'],
  ]),
  'AMO.1': movements([
    [3, 5, 'Damascus', '“For three transgressions, even four” opens each verdict.'],
    [6, 8, 'Gaza', 'The pattern repeats.'],
    [9, 10, 'Tyre', 'The pattern tightens around Israel.'],
    [11, 12, 'Edom', 'Closer still.'],
    [13, 15, 'Ammon', 'The listeners are being drawn in before Israel is named.'],
  ]),
  'MAT.5': movements([
    [3, 12, 'Blessings', 'The first and eighth both end “theirs is the kingdom”, framing the set.'],
    [13, 16, 'Salt and light', 'Two parallel pictures of a visible life.'],
    [17, 20, 'Thesis', 'Not abolishing but fulfilling.'],
    [21, 48, 'Six contrasts', '“You have heard… But I tell you”, moving from act to heart.'],
  ]),
  'LUK.15': movements([
    [3, 7, 'Lost sheep', 'One in a hundred.'],
    [8, 10, 'Lost coin', 'One in ten.'],
    [11, 32, 'Lost sons', 'One in two, then both. Each story ends in joy, or an invitation to it.'],
  ]),
  'JHN.1': movements([
    [
      1,
      5,
      'Stair steps',
      'Each line picks up the last word of the line before: Word, God, life, light.',
    ],
    [6, 8, 'A witness', 'Prose interrupts the poetry to introduce John.'],
    [9, 13, 'Light received', 'Rejection and welcome.'],
    [14, 18, 'Word made flesh', 'The opening theme returns, now in a human life.'],
  ]),
  '1CO.13': movements([
    [1, 3, 'Without love', 'Three “if” sentences, each ending in nothing.'],
    [4, 7, 'What love does', 'A run of short verbs.'],
    [8, 13, 'What lasts', 'Partial against complete, child against adult.'],
  ]),
  'PHP.2': movements([
    [5, 5, 'Call', 'Have this mind.'],
    [6, 8, 'Descent', 'Each line steps lower.'],
    [9, 11, 'Ascent', '“Therefore” turns the song upward.'],
  ]),
}
