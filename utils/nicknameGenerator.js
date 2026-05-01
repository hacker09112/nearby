const adjectives = [
  'Happy', 'Clever', 'Brave', 'Silly', 'Calm', 'Witty', 'Swift', 'Bold',
  'Bright', 'Cool', 'Daring', 'Eager', 'Fancy', 'Gentle', 'Jolly', 'Kind',
  'Lively', 'Merry', 'Nice', 'Proud', 'Quiet', 'Sassy', 'Tidy', 'Vivid',
  'WARM', 'Zesty', 'Cosmic', 'Dizzy', 'Fuzzy', 'Magic', 'Pixel', 'Retro',
  'Sunny', 'Tiny', 'Wild', 'Amber', 'Azure', 'Coral', 'Crimson', 'Emerald',
  'Golden', 'Indigo', 'Ivory', 'Jade', 'Lemon', 'Lime', 'Mauve', 'Olive',
  'Pearl', 'Rose', 'Ruby', 'Sage', 'Teal', 'Violet', 'Aqua', 'Blush',
];

const nouns = [
  'Tiger', 'Fox', 'Panda', 'Bear', 'Wolf', 'Lion', 'Eagle', 'Hawk',
  'Owl', 'Raven', 'Dolphin', 'Whale', 'Seal', 'Otter', 'Deer', 'Fawn',
  'Hare', 'Lynx', 'Moose', 'Newt', 'Orca', 'Puma', 'Quail', 'Swan',
  'Turtle', 'Viper', 'Wombat', 'Yak', 'Zebra', 'Dragon', 'Phoenix', 'Griffin',
  'Unicorn', 'Pegasus', 'Kraken', 'Yeti', 'Sprite', 'Goblin', 'Elf', 'Dwarf',
  'Gnome', 'Troll', 'Fairy', 'Pixie', 'Nymph', 'Ghost', 'Shadow', 'Phantom',
  'Spirit', 'Wisp', 'Star', 'Moon', 'Sun', 'Comet', 'Nova', 'Nebula',
  'Galaxy', 'Quasar', 'Meteor', 'Asteroid', 'Planet', 'Orbit', 'Cosmos', 'Void',
];

/**
 * Generates a random anonymous nickname.
 * Format: Adjective + Noun + Number (e.g., "HappyTiger42")
 * @returns {string} Random nickname
 */
export const generateNickname = () => {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 100);
  return `${adj}${noun}${num}`;
};

/**
 * Generates a unique nickname by checking against existing nicknames in the database.
 * @param {Model} UserModel - Mongoose User model
 * @returns {Promise<string>} Unique nickname
 */
export const generateUniqueNickname = async (UserModel) => {
  let nickname;
  let exists = true;
  let attempts = 0;
  const maxAttempts = 10;

  while (exists && attempts < maxAttempts) {
    nickname = generateNickname();
    const user = await UserModel.findOne({ nickname });
    exists = !!user;
    attempts++;
  }

  // Fallback with timestamp if collisions persist
  if (exists) {
    const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    nickname = `${adj}${noun}${Date.now().toString().slice(-4)}`;
  }

  return nickname;
};

