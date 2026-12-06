/** This deployment is one town. Other towns get their own Bloom. They are never merged. */
export const TOWN = {
  name: "Livingston",
  state: "New Jersey",
  county: "Essex County",
  zip: "07039",
  product: "Bloom",
  mark: "Bloom",
  tagline: "Where the neighborhood comes to life",
  line: "Rooted in kindness. Built to bloom.",
  headline: "Life is better when we live it together.",
  support: "Discover the people, places and possibilities right outside your door.",
} as const;

export const BLOCK_MIN = 1;
export const BLOCK_MAX = 200;

export function validBlock(raw: string) {
  if (!/^\d{1,3}$/.test(raw.trim())) return false;
  const n = Number(raw);
  return n >= BLOCK_MIN && n <= BLOCK_MAX;
}

export const PUBLIC_RECORDS = [
  {
    title: "This town is Livingston only",
    body: "Bloom for Livingston admits residents of ZIP 07039. A neighboring town does not join this feed. The same product can be opened for another town later, with its own members.",
    source: "Bloom town boundary for this deployment",
    href: "/roadmap",
  },
  {
    title: "Township of Livingston",
    body: "Town Hall is at 357 S. Livingston Avenue, Livingston, NJ 07039. Public business hours posted by the township are Monday through Friday, 8:30 a.m. to 4:30 p.m. Individual departments can differ. Main phone 973-992-5000.",
    source: "Township of Livingston facilities page",
    href: "https://www.livingstonnj.org/Facilities/Facility/Details/Livingston-Town-Hall-21",
  },
  {
    title: "Livingston Public Library",
    body: "10 Robert H. Harp Drive, Livingston, NJ 07039, across from Town Hall. Phone 973-992-4600. Hours change on holidays — confirm on the library page before you go.",
    source: "Township of Livingston facilities page",
    href: "https://www.livingstonnj.org/facilities/facility/details/Livingston-Public-Library-18",
  },
  {
    title: "Memorial Oval & Park",
    body: "On Robert H. Harp Drive, in front of Livingston High School and across from Town Hall. The township lists a walking track, fields, tennis, a playground, bocce, and the 9/11 Memorial Garden. The Oval hosts public events such as concerts and fireworks.",
    source: "Township of Livingston facilities page",
    href: "https://www.livingstonnj.org/facilities/facility/details/Memorial-Park-5",
  },
  {
    title: "How many people live here",
    body: "The 2020 Census counted 31,330 people in Livingston township, Essex County. The Census Bureau’s July 1, 2025 population estimate is 32,223. Those figures come from different Census series and are not interchangeable.",
    source: "U.S. Census Bureau QuickFacts",
    href: "https://www.census.gov/quickfacts/fact/table/livingstontownshipessexcountynewjersey/",
  },
] as const;

export const PLACES = [
  { id: "hall", name: "Town Hall", area: "357 S. Livingston Avenue", note: "Municipal offices, court, and the police entrance at the back.", x: 62, y: 58, href: "https://www.livingstonnj.org/Facilities/Facility/Details/Livingston-Town-Hall-21" },
  { id: "library", name: "Public Library", area: "10 Robert H. Harp Drive", note: "Public library. Confirm holiday hours before you visit.", x: 48, y: 46, href: "https://www.livingstonnj.org/facilities/facility/details/Livingston-Public-Library-18" },
  { id: "oval", name: "Memorial Oval & Park", area: "Robert H. Harp Drive", note: "Fields, track, playground, and the 9/11 Memorial Garden. No homes are marked on this map.", x: 54, y: 70, href: "https://www.livingstonnj.org/facilities/facility/details/Memorial-Park-5" },
  { id: "riker", name: "Riker Hill Art Park", area: "Essex County park in Livingston", note: "A county art park on a former Nike missile site. Trails and studios, not a residential directory.", x: 22, y: 28, href: "https://www.google.com/maps/search/?api=1&query=Riker+Hill+Art+Park+Livingston+NJ" },
] as const;
