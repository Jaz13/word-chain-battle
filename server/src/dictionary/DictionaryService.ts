import { CONFIG } from '../config.js';

// Category word lists
const CATEGORIES: Record<string, string[]> = {
  animals: [
    'ant','ape','bat','bear','bee','bird','buffalo','bull','camel','cat','cheetah',
    'chicken','cobra','cod','cow','crab','crane','crow','deer','dog','dolphin',
    'donkey','dove','duck','eagle','eel','elephant','elk','emu','falcon','ferret',
    'finch','fish','flamingo','fly','fox','frog','gerbil','giraffe','goat','goose',
    'gorilla','grasshopper','hamster','hare','hawk','hedgehog','hen','heron','hippo',
    'horse','hound','hyena','iguana','impala','jackal','jaguar','jay','jellyfish',
    'kangaroo','kite','koala','leopard','lion','lizard','llama','lobster','lynx',
    'macaw','magpie','mole','monkey','moose','moth','mouse','mule','newt','octopus',
    'ostrich','otter','owl','ox','panda','panther','parrot','peacock','pelican',
    'penguin','pig','pigeon','piranha','pony','porcupine','prawn','puma','quail',
    'rabbit','raccoon','ram','rat','raven','reindeer','rhino','robin','rooster',
    'salmon','sardine','scorpion','seal','shark','sheep','shrimp','skunk','sloth',
    'snail','snake','sparrow','spider','squid','squirrel','stork','swan','tiger',
    'toad','toucan','trout','tuna','turkey','turtle','viper','vulture','walrus',
    'wasp','whale','wolf','worm','yak','zebra'
  ],
  countries: [
    'afghanistan','albania','algeria','argentina','armenia','australia','austria',
    'bahamas','bahrain','bangladesh','barbados','belarus','belgium','belize','benin',
    'bhutan','bolivia','botswana','brazil','brunei','bulgaria','cambodia','cameroon',
    'canada','chad','chile','china','colombia','congo','croatia','cuba','cyprus',
    'denmark','dominica','ecuador','egypt','eritrea','estonia','ethiopia','fiji',
    'finland','france','gabon','gambia','georgia','germany','ghana','greece',
    'grenada','guatemala','guinea','guyana','haiti','honduras','hungary','iceland',
    'india','indonesia','iran','iraq','ireland','israel','italy','jamaica','japan',
    'jordan','kazakhstan','kenya','kuwait','laos','latvia','lebanon','lesotho',
    'liberia','libya','lithuania','luxembourg','madagascar','malawi','malaysia',
    'mali','malta','mauritius','mexico','moldova','monaco','mongolia','morocco',
    'mozambique','myanmar','namibia','nauru','nepal','netherlands','nicaragua',
    'niger','nigeria','norway','oman','pakistan','panama','paraguay','peru',
    'philippines','poland','portugal','qatar','romania','russia','rwanda',
    'samoa','senegal','serbia','singapore','slovakia','slovenia','somalia',
    'spain','sudan','suriname','sweden','switzerland','syria','taiwan','tanzania',
    'thailand','togo','tonga','trinidad','tunisia','turkey','tuvalu','uganda',
    'ukraine','uruguay','uzbekistan','vanuatu','venezuela','vietnam','yemen','zambia','zimbabwe'
  ],
  food: [
    'almond','apple','apricot','artichoke','asparagus','avocado','bacon','bagel',
    'banana','barley','basil','bean','beef','beet','berry','biscuit','blackberry',
    'blueberry','bread','broccoli','brownie','burger','butter','cabbage','cake',
    'candy','carrot','cashew','cauliflower','celery','cheese','cherry','chicken',
    'chili','chocolate','cinnamon','clam','coconut','cod','cookie','corn','crab',
    'cracker','cranberry','cream','cucumber','cupcake','curry','custard','date',
    'doughnut','dumpling','egg','eggplant','fig','flan','flour','garlic','ginger',
    'grape','grapefruit','gravy','guava','ham','hazelnut','herb','honey','hummus',
    'jam','jelly','kale','ketchup','kiwi','lamb','lemon','lentil','lettuce','lime',
    'lobster','mango','maple','melon','milk','mint','muffin','mushroom','mustard',
    'noodle','nutmeg','oat','olive','onion','orange','oregano','oyster','pancake',
    'papaya','parsley','pasta','peach','peanut','pear','pecan','pepper','pickle',
    'pie','pineapple','pizza','plum','popcorn','pork','potato','pretzel','prune',
    'pumpkin','quinoa','radish','raisin','raspberry','rice','rosemary','rye',
    'saffron','sage','salad','salmon','salsa','sardine','sauce','sausage','scone',
    'sesame','shrimp','soup','spinach','squash','steak','strawberry','sugar',
    'sushi','syrup','taco','tangerine','tapioca','tea','thyme','toast','tofu',
    'tomato','tortilla','trout','truffle','tuna','turnip','vanilla','veal',
    'vinegar','waffle','walnut','wasabi','wheat','yam','yogurt','zucchini'
  ],
  sports: [
    'archery','badminton','baseball','basketball','biathlon','billiards','bobsled',
    'bowling','boxing','canoe','climbing','cricket','croquet','curling','cycling',
    'darts','decathlon','diving','fencing','football','golf','gymnastics','handball',
    'hockey','hurdles','javelin','judo','karate','kayak','lacrosse','luge',
    'marathon','polo','racing','rafting','rowing','rugby','running','sailing',
    'shooting','skating','skeleton','skiing','snooker','snowboard','soccer',
    'softball','sprint','squash','surfing','swimming','taekwondo','tennis',
    'triathlon','volleyball','walking','waterpolo','weightlifting','wrestling','yoga'
  ],
};

class DictionaryService {
  private wordSet: Set<string> = new Set();
  private categorySets: Map<string, Set<string>> = new Map();
  private wordsByLetter: Map<string, string[]> = new Map();
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Dynamic import of the word list
      const wordModule = await import('an-array-of-english-words');
      const words: string[] = wordModule.default || wordModule;

      for (const w of words) {
        const lower = w.toLowerCase();
        if (lower.length >= CONFIG.GAME.MIN_WORD_LENGTH && /^[a-z]+$/.test(lower)) {
          this.wordSet.add(lower);
        }
      }

      // Build letter index for AI
      for (const word of this.wordSet) {
        const letter = word[0];
        if (!this.wordsByLetter.has(letter)) {
          this.wordsByLetter.set(letter, []);
        }
        this.wordsByLetter.get(letter)!.push(word);
      }

      // Load categories
      for (const [name, words] of Object.entries(CATEGORIES)) {
        const catSet = new Set<string>();
        for (const w of words) {
          const lower = w.toLowerCase();
          if (this.wordSet.has(lower)) {
            catSet.add(lower);
          }
        }
        this.categorySets.set(name, catSet);
      }

      this.initialized = true;
      console.log(`Dictionary loaded: ${this.wordSet.size} words, ${this.categorySets.size} categories`);
    } catch (err) {
      console.error('Failed to load dictionary:', err);
      throw err;
    }
  }

  isValidWord(word: string): boolean {
    return this.wordSet.has(word.toLowerCase());
  }

  isInCategory(word: string, category: string): boolean {
    const catSet = this.categorySets.get(category);
    return catSet ? catSet.has(word.toLowerCase()) : false;
  }

  getWordsStartingWith(letter: string): string[] {
    return this.wordsByLetter.get(letter.toLowerCase()) || [];
  }

  getCategoryNames(): string[] {
    return Array.from(this.categorySets.keys());
  }

  validateSubmission(
    word: string,
    requiredLetter: string,
    usedWords: Set<string>,
    activeCategory: string | null
  ): { valid: boolean; reason?: string } {
    const lower = word.toLowerCase().trim();

    if (!lower || !/^[a-z]+$/.test(lower)) {
      return { valid: false, reason: 'Word must contain only letters' };
    }
    if (lower.length < CONFIG.GAME.MIN_WORD_LENGTH) {
      return { valid: false, reason: `Word must be at least ${CONFIG.GAME.MIN_WORD_LENGTH} letters` };
    }
    if (lower[0] !== requiredLetter.toLowerCase()) {
      return { valid: false, reason: `Word must start with '${requiredLetter.toUpperCase()}'` };
    }
    if (!this.isValidWord(lower)) {
      return { valid: false, reason: 'Not a recognized English word' };
    }
    if (usedWords.has(lower)) {
      return { valid: false, reason: 'This word has already been played' };
    }
    if (activeCategory && !this.isInCategory(lower, activeCategory)) {
      return { valid: false, reason: `Word is not in the '${activeCategory}' category` };
    }

    return { valid: true };
  }
}

export const dictionary = new DictionaryService();
