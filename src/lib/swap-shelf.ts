/** Sample shelf. Pickup is a public place. Nothing here is a home address. */
export type SwapItem = {
  id: string;
  item: string;
  mode: "lending" | "looking";
  who: string;
  block: string;
  condition: string;
  where: string;
  back: string;
  note: string;
  status: "On the shelf" | "Out" | "Due back";
};

export const SWAP_SHELF: SwapItem[] = [
  { id: "ladder", item: "6-foot step ladder", mode: "lending", who: "Helen Cho", block: "3", condition: "Steady. One scuff on the top step.", where: "Library parking lot, Saturday morning", back: "Back by Sunday 6 p.m.", note: "Not for roof work.", status: "On the shelf" },
  { id: "chairs", item: "Twelve folding chairs", mode: "lending", who: "Block 11 association", block: "11", condition: "Clean. Two are wobbly if you lean back.", where: "Memorial Oval concession stand", back: "Next Monday", note: "Count them when you return the stack.", status: "On the shelf" },
  { id: "washer", item: "Electric pressure washer", mode: "lending", who: "Chris Adeyemi", block: "15", condition: "Works. Bring your own soap.", where: "Town Hall side lot", back: "48 hours", note: "Needs an outdoor outlet. Do not run it indoors.", status: "Out" },
  { id: "bowl", item: "Glass punch bowl", mode: "lending", who: "Rita Feldman", block: "6", condition: "No chips. Ladle included.", where: "Library lobby desk", back: "The Monday after your party", note: "Hand wash. She will not replace a crack.", status: "On the shelf" },
  { id: "pasta", item: "Manual pasta machine", mode: "lending", who: "Owen Blake", block: "20", condition: "Clamp is tight. Recipe card in the box.", where: "Public library, children's desk", back: "One week", note: "Clamp it to your own table.", status: "On the shelf" },
  { id: "ramp", item: "Portable threshold ramp", mode: "lending", who: "Andre Walsh", block: "4", condition: "Rubber, folds. Rated for a manual chair.", where: "Memorial Oval, near the track gate", back: "Same week", note: "Ask before you borrow. He may be using it.", status: "Due back" },
  { id: "blower", item: "Electric snow blower", mode: "lending", who: "Pat Nguyen", block: "8", condition: "Cord is 50 feet. No gas.", where: "Oval parking row C", back: "When the storm is over", note: "Livingston sidewalks only. Not a driveway service.", status: "On the shelf" },
  { id: "tent", item: "10-by-10 canopy", mode: "lending", who: "June Alvarez", block: "14", condition: "Two stakes missing. Weights included.", where: "Library parking lot", back: "48 hours after the event", note: "Do not leave it up overnight.", status: "On the shelf" },
  { id: "crib", item: "Pack-and-play", mode: "looking", who: "Samira Holt", block: "2", condition: "Needs a clean one with the manual.", where: "Will pick up at the library", back: "Two weeks, visiting grandparents", note: "She will return it washed.", status: "On the shelf" },
  { id: "dolly", item: "Appliance dolly", mode: "looking", who: "Noah Grant", block: "19", condition: "Any dolly that handles a fridge.", where: "Town Hall lot, Thursday", back: "Same day", note: "Moving a fridge to a relative. Not a house listing.", status: "On the shelf" },
  { id: "projector", item: "Small projector", mode: "lending", who: "Library friends", block: "1", condition: "HDMI cable in the bag.", where: "Library front desk", back: "Next library open day", note: "Indoor use. Sign the card.", status: "Out" },
  { id: "cooler", item: "Wheeled cooler", mode: "lending", who: "Elena Voss", block: "16", condition: "Drains. No ice packs.", where: "Oval, by the playground gate", back: "Sunday evening", note: "Rinse it. Leave it open to dry.", status: "On the shelf" },
];
