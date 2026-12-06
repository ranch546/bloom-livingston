/** Business stories. Real Livingston cards are retold from the business's own page. Samples are written for Bloom. Applause stays on this screen. */
export type BizStory = {
  id: string;
  name: string;
  trade: string;
  block: string;
  opened: string;
  line: string;
  story: string;
  spark: string;
  idea: string;
  applause: number;
  real?: boolean;
  place?: string;
  bloom?: string;
  image?: string;
  alt?: string;
  source?: string;
  sourceLabel?: string;
};

/** Told from the businesses' own pages and the Livingston Public Library calendar. No home address. No invented block. */
export const BLOOMED: BizStory[] = [
  {
    id: "sangam",
    name: "Karthikka Subramanian",
    trade: "Sangam Wellness",
    block: "",
    opened: "After 20 years in tech",
    line: "High-pressure work kept costing her body. She designed a way to stay ambitious without making health a second job.",
    story: "For more than twenty years Karthikka worked at the intersection of strategy and execution, leading projects in telecom and financial services. She performed well under pressure. Over those same years a pattern showed up: every stretch of physical trouble had followed a stretch of intense stress. Expert plans kept failing because they were not built for a life like hers. She studied her own days, small shifts instead of perfect weeks, and the path led her to lifestyle medicine and behavior change. She left IT, trained as a National Board Certified Health and Wellness Coach, and named the practice Sangam — a confluence, where clinical wisdom, lived experience, and a plan you can keep meet.",
    spark: "The question was not how to slow down. It was how health and ambition could share the same week.",
    idea: "A busy-lifestyle framework: less friction, a flexible plan for hard weeks, and food treated as a skill rather than a restriction. She calls the work health without the hassle. The practice phone published on her site is (732) 631-7022.",
    bloom: "Sangam did not open as a Livingston storefront. It bloomed here in the program room at the Livingston Public Library on Robert H. Harp Drive. Karthikka taught Conscious Eating for Healthy Living, on the gap between knowing what to eat and actually doing it, and Architecture of Ease, her five-element Health Without the Hassle workshop. Neighbors met the story in a public room, not at a house.",
    applause: 0,
    real: true,
    place: "Livingston Public Library",
    image: "/biz/karthikka.jpg",
    alt: "Karthikka Subramanian, founder of Sangam Wellness",
    source: "https://sangamwellness.com/sangam-story",
    sourceLabel: "Read Sangam’s own story",
  },
  {
    id: "sweetkneads",
    name: "Ridhima",
    trade: "Sweet Kneads",
    block: "",
    opened: "More than ten years of baking",
    line: "Cakes for family and friends became a neighborhood bakery with a door in Livingston.",
    story: "Ridhima’s baking started more than ten years ago at home, for family and friends, because the work made people happy and made her happy too. Clients became what she calls her cake family. The kitchen grew into supplying cafes, then into bakeries she opened and led for a hospitality group. When she is not baking she is with her two boys, or traveling. She brings flavors home from those trips and folds them into desserts that start ordinary and taste like somewhere else. Ordering, she says, makes you part of that little sweet world.",
    spark: "She wanted a local neighborhood bakery. A counter the town could walk up to, not only a home kitchen feeding other shops.",
    idea: "Handcrafted cakes and treats for the occasion in front of you, including gluten-free, vegan, and nut-free orders. The bakery is kosher-certified under the Va’ad of Metrowest. Catering runs from a small gathering to a very large one. The shop phone is (973) 320-9030.",
    bloom: "In Livingston the story has a door. Sweet Kneads keeps a store at 38 South Livingston Avenue, Livingston, NJ 07039. That number is the shop’s, published by the bakery. It is not a home. Closed Mondays. Sunday 9–3, Tuesday through Friday 9–7, Saturday 9–6. Neighbors pick up the birthday cake, the rasmalai, the tres leches, and the cookie platter from that counter.",
    applause: 0,
    real: true,
    place: "38 South Livingston Avenue · the shop",
    image: "/biz/ridhima.jpg",
    alt: "Ridhima, founder of Sweet Kneads, in a Sweet Kneads sweatshirt",
    source: "https://www.sweetkneadsnj.com/",
    sourceLabel: "Read Sweet Kneads’ own story",
  },
];

export const BIZ: BizStory[] = [
  {
    id: "elena",
    name: "Elena Voss",
    trade: "Porch flowers",
    block: "16",
    opened: "2022",
    line: "She started with the geraniums she could not stop potting.",
    story: "Elena left an office job in 2021 and spent a winter reading seed catalogs. The first summer she sold extra pots from a table at the Oval, with a sign that said the flowers were grown on her block and the address was not for sale.",
    spark: "Her grandmother kept a pot on every step. Elena wanted that on Livingston porches without turning the hobby into a secret.",
    idea: "A weekly porch bunch. You pick the colors. She writes the care on the sleeve. Payment is arranged in a message, not on the curb.",
    applause: 42,
  },
  {
    id: "marcus",
    name: "Marcus Hale",
    trade: "Home charging, explained",
    block: "5",
    opened: "2023",
    line: "He got tired of neighbors buying the wrong charger from a forum.",
    story: "Marcus installed his own charger, then three neighbors asked him to look at theirs. He wrote a one-page sheet: what the panel can take, what the township permit is for, and when to call a licensed electrician instead of him.",
    spark: "A group chat argued for a week about a breaker. He would rather hand someone a page.",
    idea: "A paid hour to read your panel photo and tell you whether the next call is a permit or an electrician. He does not pull wire.",
    applause: 27,
  },
  {
    id: "leila",
    name: "Leila Haddad",
    trade: "After-school Arabic",
    block: "13",
    opened: "2019",
    line: "The class started because her own kids had no one to practice with.",
    story: "Leila taught two children at the library table on Thursdays. Parents asked to join. She kept the class at the library so no one had to publish a house, and she capped it at eight so she still knew every name.",
    spark: "She missed hearing the language out loud. A worksheet was not enough.",
    idea: "Eight seats, public room, sliding scale written on the signup. New families read the rules before the first Thursday.",
    applause: 35,
  },
  {
    id: "jon",
    name: "Jon Pfeffer",
    trade: "Bike stands and small welds",
    block: "21",
    opened: "2016",
    line: "A shed hobby that now fixes the bikes the school leaves out.",
    story: "Jon welded a rack for his own garage, then the high school asked about a bent one. He works evenings, takes one bike at a time, and meets people at the Oval gate with the finished piece.",
    spark: "He likes a problem that ends. A rack either holds or it does not.",
    idea: "Repair, not a store. You describe the break. He says yes or no in a message. No driveway appointments.",
    applause: 19,
  },
  {
    id: "hana",
    name: "Hana Okonkwo",
    trade: "Weeknight soups",
    block: "10",
    opened: "2024",
    line: "She cooked for her father and ended up with four extra quarts.",
    story: "Hana's father needed soft food after surgery. She made too much, labeled the quarts, and offered them to the block. People kept asking the next month. She now posts a Tuesday menu: ingredients, salt, and whether it freezes.",
    spark: "Hospital food was sad. Her father's kitchen was not.",
    idea: "Four quarts a week, library pickup, ingredients in writing. She is not a restaurant and she says so on the lid.",
    applause: 31,
  },
  {
    id: "ruth",
    name: "Ruth Ellison",
    trade: "Tax questions, plain language",
    block: "17",
    opened: "2011",
    line: "A retired preparer who still hates a confusing letter.",
    story: "Ruth prepared returns for thirty years. She stopped taking new full returns and started a Saturday hour at the library: bring the letter, she tells you what it is asking, and she tells you when you need a paid preparer instead.",
    spark: "People were paying someone to read a sentence.",
    idea: "One letter, twenty minutes, a written note of what she said. She does not file for you in that chair.",
    applause: 48,
  },
];
