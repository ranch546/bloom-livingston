/** Sample market. Neighbors describe their own work. Streets stay off the card. */
export type DaisyOffer = {
  id: string;
  name: string;
  block: string;
  offer: "sell" | "promote";
  title: string;
  idea: string;
  detail: string;
  price: string;
  note: string;
  image: string;
  alt: string;
};

export const DAISY: DaisyOffer[] = [
  {
    id: "cards",
    name: "Maya Chen",
    block: "12",
    offer: "sell",
    title: "Large-type block cards",
    idea: "Greeting cards set in type Maya can read herself, sold in packs of six.",
    detail: "Maya has low vision. She prints the line big, leaves the inside blank, and numbers each pack. Neighbors order a pack; she meets them at the library lobby.",
    price: "$12 a pack",
    note: "Sample listing. Message Maya. Do not ask for a house number.",
    image: "/daisy/cards.jpg",
    alt: "A greeting card with large lettering",
  },
  {
    id: "grip",
    name: "Andre Walsh",
    block: "4",
    offer: "sell",
    title: "One-hand jar grip",
    idea: "A silicone collar that lets a person open a jar with one hand.",
    detail: "Andre uses a wheelchair and got tired of waiting on someone else for pickles. He molded the first collar in a community kitchen and now sells them in pairs.",
    price: "$18 a pair",
    note: "Sample listing. Pickup at Memorial Oval, not a driveway.",
    image: "/daisy/grip.jpg",
    alt: "Glass jars of pickles on a shelf",
  },
  {
    id: "menu",
    name: "Priya Shah",
    block: "18",
    offer: "promote",
    title: "Picture cookie menu",
    idea: "A bakery order sheet you point at. No one has to speak the order.",
    detail: "Priya is deaf. Her Saturday boxes are labeled with a photo of the cookie and a written note. She wants the block to know the menu exists before they ask her to 'just say it.'",
    price: "Promote · boxes from $8",
    note: "Sample listing. Orders by message or the picture card at the library desk.",
    image: "/daisy/menu.jpg",
    alt: "Chocolate chip cookies",
  },
  {
    id: "walks",
    name: "Luis Ortega",
    block: "7",
    offer: "promote",
    title: "Audio walks of the Oval",
    idea: "Short recordings of Livingston places, made for days he cannot walk them.",
    detail: "Luis lives with a fatigue condition. On good weeks he records a ten-minute walk: the 9/11 garden, the track, the library steps. Neighbors can play it without him having to lead the group.",
    price: "Free to neighbors",
    note: "Sample listing. Public places only. No home is described.",
    image: "/daisy/walks.jpg",
    alt: "Over-ear headphones",
  },
  {
    id: "planner",
    name: "Naomi Brooks",
    block: "22",
    offer: "sell",
    title: "Color-block week planner",
    idea: "A paper week where each day is a color, so the list does not have to be reread as words.",
    detail: "Naomi is dyslexic and built the planner for her own tutoring students. She prints them at the library and sells a month at a time.",
    price: "$9 a month",
    note: "Sample listing. She will not ship. Library pickup.",
    image: "/daisy/planner.jpg",
    alt: "An open paper planner with a monthly calendar",
  },
  {
    id: "puzzles",
    name: "Samir Iqbal",
    block: "9",
    offer: "sell",
    title: "Quiet puzzle kits",
    idea: "Wooden puzzles with no buzzer, no timer, and a picture of how the box should look when you stop.",
    detail: "Samir is autistic and sells the kits he wished stores carried. Each kit says how loud it is (it is not) and how long a sitting usually takes.",
    price: "$16 a kit",
    note: "Sample listing. He prefers messages to phone calls.",
    image: "/daisy/puzzles.jpg",
    alt: "Wooden jigsaw puzzle pieces",
  },
];
