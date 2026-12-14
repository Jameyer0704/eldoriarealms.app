export interface PlaceAnchor {
  npcId: string
  line: string
}

export type PlaceRegionId =
  | "rivervale"
  | "llerivalen"
  | "silvergale"
  | "frosthold"
  | "emberforge"
  | "silkwood"
  | "ashbound_marches"

const REGION_MATCHERS: { id: PlaceRegionId; name: string }[] = [
  { id: "rivervale", name: "Rivervale" },
  { id: "llerivalen", name: "Llerivalen" },
  { id: "silvergale", name: "Silvergale" },
  { id: "frosthold", name: "Frosthold" },
  { id: "emberforge", name: "Emberforge" },
  { id: "silkwood", name: "Silkwood" },
  { id: "ashbound_marches", name: "The Ashbound Marches" },
]

export interface Place {
  id: string
  regionId: PlaceRegionId
  name: string
  mood: string
  lede: string
  lore: string
  hook: string
  encounter: string
  anchors: PlaceAnchor[]
}
const PLACE_ROWS: Place[] = [
  {
    id: "rivervale.lantern-bridge",
    regionId: "rivervale",
    name: "The Lantern Bridge",
    mood: "Lanterns stay lit for people not ready to be seen.",
    lede: "The lanterns on Rivervale's bridge are lit before the sun is gone, and they stay lit for people who are not ready to be seen.",
    lore: "The lanterns on Rivervale's bridge are lit before the sun is gone, and they stay lit for people who are not ready to be seen. Cider-sweet air rises off the pilings, mixed with wet rope and horse. Merchants finish a bargain in the middle of the span, because a lie is harder where both banks can watch. Lovers meet at the third lamp and pretend they came for the mill wheel. Kael Thornmantle leans beside the toll bowl, amused, counting who pays and who only nods. A letter can change hands inside a handshake. When a name starts fading from a ledger, someone on this bridge has already watched the ink go thin.",
    hook: "A letter changes hands inside a handshake.",
    encounter: "A toll coin comes up blank where a name was.",
    anchors: [{ npcId: "kael_rivervale", line: "Kael Thornmantle counts who pays the toll." }, { npcId: "gran_innkeep", line: "Gran Hesk hears the gossip from her stair." }],
  },
  {
    id: "rivervale.cider-cellar",
    regionId: "rivervale",
    name: "The Cider Cellar",
    mood: "Apple, damp stone, and a barrel a day past ready.",
    lede: "Under the Tarnished Flagon, the cider cellar keeps its own weather: apple, damp stone, and the sweet rot of a barrel that should have been tapped yesterday.",
    lore: "Under the Tarnished Flagon, the cider cellar keeps its own weather: apple, damp stone, and the sweet rot of a barrel that should have been tapped yesterday. Gran Hesk sends people down for a crate and listens at the stair, because the cellar tells her who is lying before the taproom does. Isyra Vale stands where the lantern does not quite reach, precise, and pays for a drink they do not finish. Prior Aldrin sometimes sleeps between the racks when the road has taken his voice. A loose brick behind the third cask hides paper, not coin. The river sound is louder here than in the street, as if the water wanted a vote.",
    hook: "A loose brick hides paper, not coin.",
    encounter: "Prior Aldrin sleeps between the racks, and the paper is gone by morning.",
    anchors: [{ npcId: "gran_innkeep", line: "Gran Hesk listens at the stair." }, { npcId: "isyra_veil", line: "Isyra Vale pays for a drink they do not finish." }],
  },
  {
    id: "rivervale.mill-stairs",
    regionId: "rivervale",
    name: "The Mill Stairs",
    mood: "Every step knocks a different note of wet wood.",
    lede: "The mill stairs climb the wet side of Rivervale's wheel, and every step answers with a different knock of wood.",
    lore: "The mill stairs climb the wet side of Rivervale's wheel, and every step answers with a different knock of wood. Flour dusts the rail. The wheel throws cold spray on anyone who stops to talk, so conversations here are short and hard to overhear. At dusk the miller locks the upper door and leaves the lower flight open for people who are not ready to cross the bridge. A faded ribbon is tied to the rail and has been there so long the color is gone. From the top step you can see which lantern on the bridge has just gone out, and whose hands were under it.",
    hook: "From the top step you can see which bridge lantern just died.",
    encounter: "A faded ribbon on the rail points at a lamp that is out.",
    anchors: [{ npcId: "kael_rivervale", line: "Kael Thornmantle uses the spray to cover a short talk." }],
  },
  {
    id: "llerivalen.masked-gallery",
    regionId: "llerivalen",
    name: "The Masked Gallery",
    mood: "Mirrors politely fail to remember faces.",
    lede: "The masked gallery in Llerivalen is a long room of mirrors that have been politely asked not to remember faces.",
    lore: "The masked gallery in Llerivalen is a long room of mirrors that have been politely asked not to remember faces. Perfume sits on the marble heavier than the music. Guests speak behind fans, and a favour given at the left door is already a debt by the right. Seraphine DuMont walks the length of it as the queen's handmaiden, polished, dry, never the first to stop. A mask left on a chair is a message. The floor is still dry here, which is how you know you are not yet in the part of the palace the river has claimed. Someone laughs two beats late, and the room pretends not to notice.",
    hook: "A mask left on a chair is already a message.",
    encounter: "Someone laughs two beats late, and the room allows it.",
    anchors: [{ npcId: "sera_llerivalen", line: "Seraphine DuMont walks the room and is never first to stop." }],
  },
  {
    id: "llerivalen.tide-ledger",
    regionId: "llerivalen",
    name: "The Tide Ledger",
    mood: "The river has the lowest shelf, and the lamps moved up.",
    lede: "The tide ledger is a clerk's room where the river has taken the lowest shelf and the clerks have moved the lamps up one step.",
    lore: "The tide ledger is a clerk's room where the river has taken the lowest shelf and the clerks have moved the lamps up one step. Ink thins where the damp reaches it, and a name written too close to the water can blur before the seal is dry. Seraphine DuMont comes here when the gallery is too full of witnesses, patient, reading who was paid to forget. The door sticks at high tide. A bell on the river wall rings when the water touches it, and the clerks stop talking until it stops. The ledger's newest page has a line with no name, only a sum, and the sum is the cost of a person.",
    hook: "A line in the ledger has a sum and no name.",
    encounter: "The river-bell rings, and a fresh name blurs before the seal.",
    anchors: [{ npcId: "sera_llerivalen", line: "Seraphine DuMont reads who was paid to forget." }],
  },
  {
    id: "llerivalen.queens-stair",
    regionId: "llerivalen",
    name: "The Queen's Stair",
    mood: "Marble, then a carpet that swallows sound, then marble.",
    lede: "The queen's stair is the one the palace uses when it wants a conversation to have an audience and no record.",
    lore: "The queen's stair is the one the palace uses when it wants a conversation to have an audience and no record. Boots strike marble, then a carpet that swallows the sound, then marble again. Lamps are set low so jewels read before faces do. Seraphine DuMont knows which step creaks and which guest will pretend it did not. A dropped glove is rarely an accident. From the landing you can see the masked gallery's doors and the first glint of tidewater in the court below. People climb this stair to be seen arriving. They come down it hoping not to be.",
    hook: "People climb to be seen and come down hoping not to be.",
    encounter: "A glove on the landing is addressed to one guest.",
    anchors: [{ npcId: "sera_llerivalen", line: "Seraphine DuMont knows which step creaks and who will pretend." }],
  },
  {
    id: "silvergale.moonwell",
    regionId: "silvergale",
    name: "The Moonwell",
    mood: "The pool holds the sky more faithfully than faces.",
    lede: "The moonwell in Silvergale is a round pool that holds the sky more faithfully than it holds reflections of people.",
    lore: "The moonwell in Silvergale is a round pool that holds the sky more faithfully than it holds reflections of people. Silver leaves float and do not sink. The air smells of cold stone and crushed mint. Lyra Moonwhisper stands at the rim with her sleeves pinned, fierce about a quiet that other people treat as scenery. Drink from the well and the story you tell next comes out cleaner than you meant. Couples leave bracelets on the rim and come back to see if the well kept them. Tonight one bracelet is there and the name inside it is not the name the owner answers to.",
    hook: "A bracelet on the rim names someone who answers to another name.",
    encounter: "The next story a drinker tells comes out too clean.",
    anchors: [{ npcId: "lyra_silvergale", line: "Lyra Moonwhisper guards the quiet like a door." }],
  },
  {
    id: "silvergale.vow-grove",
    regionId: "silvergale",
    name: "The Vow Grove",
    mood: "The bark is cut, healed, and cut again with promises.",
    lede: "The vow grove is a circle of silver trees whose bark has been cut, healed, and cut again with promises.",
    lore: "The vow grove is a circle of silver trees whose bark has been cut, healed, and cut again with promises. The cuts are old enough to have faces if you stand too long. Lyra Moonwhisper will not read a vow aloud unless the speaker can say what it costs. Wind moves one tree at a time, never the whole grove, so a whisper on the east side does not reach the west. Moss takes the color of whatever cloth last knelt here. A fresh cut weeps a thin bright sap. It is not blood, and it is not nothing. Someone has carved a name and then tried to close the bark over it with both hands.",
    hook: "A fresh cut tries to close over a name.",
    encounter: "Sap weeps from a name someone tried to seal shut.",
    anchors: [{ npcId: "lyra_silvergale", line: "Lyra Moonwhisper will not read a vow that hides its cost." }],
  },
  {
    id: "silvergale.archive-stair",
    regionId: "silvergale",
    name: "The Archive Stair",
    mood: "Shelves lean in until two people must choose who yields.",
    lede: "The archive stair in Silvergale is narrow, and the shelves lean in until two people cannot pass without choosing who turns sideways.",
    lore: "The archive stair in Silvergale is narrow, and the shelves lean in until two people cannot pass without choosing who turns sideways. Dust tastes like dry paper and rain. Lyra Moonwhisper climbs it with a shard-shaped gap in the catalog she will not explain to a stranger. Labels are written twice, once in a hand that is still here and once in a hand the shelf has started to forget. A ladder is missing its third rung. At the top, a window shows the moonwell as a coin. One drawer is locked from the inside. The index says the drawer is empty. The drawer is not empty.",
    hook: "A locked drawer is indexed as empty.",
    encounter: "The index and the drawer disagree, and the drawer is heavier.",
    anchors: [{ npcId: "lyra_silvergale", line: "Lyra Moonwhisper climbs toward a gap in the catalog." }],
  },
  {
    id: "frosthold.iron-gate",
    regionId: "frosthold",
    name: "The Iron Gate",
    mood: "The cold starts on the tongue before it reaches the hands.",
    lede: "Frosthold's iron gate is tall enough to make a rider feel briefly small, and the cold starts on the tongue before it reaches the hands.",
    lore: "Frosthold's iron gate is tall enough to make a rider feel briefly small, and the cold starts on the tongue before it reaches the hands. Wolf-fur collars, iron, and pine smoke. The guards ask for a name and write it on a slate that the wind scours pale by morning. Theron Ashvein stands where exiles are made to wait, clipped, honour-bound, not yet allowed to cross. A brazier burns without warming the air. Beyond the bars the yard is a square of packed snow and one dark stain the snow will not cover. The gate opens for oaths. It opens slower for people who have already broken one.",
    hook: "The gate opens slower for an oath already broken.",
    encounter: "A slate of names is pale again by morning.",
    anchors: [{ npcId: "theron_frosthold", line: "Theron Ashvein waits where exiles are made to stand." }],
  },
  {
    id: "frosthold.wolf-yard",
    regionId: "frosthold",
    name: "The Wolf Yard",
    mood: "The wolves watch the stair, not the meat.",
    lede: "The wolf yard is the square inside Frosthold's gate where the company's wolves are fed before the people are.",
    lore: "The wolf yard is the square inside Frosthold's gate where the company's wolves are fed before the people are. Breath hangs. Straw is frozen into the corners. The wolves watch the stair, not the meat, which tells you who they were trained to notice. Theron Ashvein will not enter the yard with a weapon drawn, and the handlers respect him for that more than for his name. A chain has been wrapped in cloth so it will not sing. Someone has swept a path from the gate to the hall and left the rest of the snow dishonest. At night the wolves answer a horn from the marches, and the horn is not Frosthold's.",
    hook: "A horn from the marches is not Frosthold's horn.",
    encounter: "A cloth-wrapped chain is laid toward the hall, not the gate.",
    anchors: [{ npcId: "theron_frosthold", line: "Theron Ashvein will not draw steel in the yard." }],
  },
  {
    id: "frosthold.scar-hall",
    regionId: "frosthold",
    name: "Scar Hall",
    mood: "Honour is a list read aloud beside a stingy fire.",
    lede: "Scar Hall is a long room of benches and repaired shields, and the fire is built for light more than heat.",
    lore: "Scar Hall is a long room of benches and repaired shields, and the fire is built for light more than heat. Honour here is a list read aloud, not a feeling. Theron Ashvein sits at the end nearest the door, because a man waiting on a false charge does not take the center. The stew smells of onion and smoke. A shield on the wall has been polished where a name was ground off. People eat fast and talk about the weather, which is how they talk about the gate. When the list is read, one name is skipped. Nobody asks. The skipped name is still cut into the underside of the bench, where a hand can find it.",
    hook: "The reader skips a name still cut under a bench.",
    encounter: "The polished shield is blank where a name was ground off.",
    anchors: [{ npcId: "theron_frosthold", line: "Theron Ashvein keeps the seat nearest the door." }],
  },
  {
    id: "emberforge.cooling-floor",
    regionId: "emberforge",
    name: "The Cooling Floor",
    mood: "Stone over a heat that never quite dies.",
    lede: "The cooling floor in Emberforge is a wide plate of stone over a heat that never quite dies.",
    lore: "The cooling floor in Emberforge is a wide plate of stone over a heat that never quite dies. Glass threads tick as they shrink. The air tastes of hot metal and orange peel from a tea the smiths drink so their mouths remember something that is not ash. Daren Coalhand works with his hands already on the next thing, teasing, restless. A brand still warm can open a door the next shift has not locked. People court each other here because the noise covers a true sentence. One hook on the wall is empty, and everyone has agreed not to look at the shape of the absence.",
    hook: "An empty hook is a shape everyone has agreed not to see.",
    encounter: "A warm brand would open a door the next shift has not locked.",
    anchors: [{ npcId: "daren_ember", line: "Daren Coalhand is already on the next piece of work." }],
  },
  {
    id: "emberforge.third-hook",
    regionId: "emberforge",
    name: "The Third Hook",
    mood: "The hook that should hold the blade is bare.",
    lede: "The third hook above the cooling floor holds whatever the shift is not supposed to lose.",
    lore: "The third hook above the cooling floor holds whatever the shift is not supposed to lose. Tonight the hook is bare, and the leather collar that should cradle a blade has been warmed by a hand and then left. Daren Coalhand measures the empty air with two fingers and does not joke. The shift bell is a patient threat. Four quiet minutes live between the bell and the next boots on the gantry. Molten light comes up through the grate and paints the ceiling the color of a held breath. A glove lies under the rail, one size smaller than Daren's, and the cuff is embroidered with a pact-mark he was not meant to see on a friend.",
    hook: "Four quiet minutes sit between the bell and the next boots.",
    encounter: "A smaller glove under the rail bears a pact-mark.",
    anchors: [{ npcId: "daren_ember", line: "Daren Coalhand measures the empty air and does not joke." }],
  },
  {
    id: "emberforge.night-shift",
    regionId: "emberforge",
    name: "The Night Shift",
    mood: "The forges are banked. The grudges are not.",
    lede: "The night shift in Emberforge is the hours when the forges are banked and the grudges are not.",
    lore: "The night shift in Emberforge is the hours when the forges are banked and the grudges are not. Lamps are hooded. The walkways tick as they cool. Daren Coalhand stays because a blade that leaves in the dark does not come back as the same blade. Voices carry along the pipes, so people stand close and speak into a collar. Tea goes bitter. A door that should be barred is only leaned shut. From the gantry the cooling floor looks like a map of red countries. Someone is counting hooks. They reach two, and they stop, and the silence after the number is the loudest thing in the mill.",
    hook: "Someone counts hooks, reaches two, and stops.",
    encounter: "A barred door is only leaned shut.",
    anchors: [{ npcId: "daren_ember", line: "Daren Coalhand stays because a blade that leaves in the dark changes." }],
  },
  {
    id: "silkwood.shifting-path",
    regionId: "silkwood",
    name: "The Shifting Path",
    mood: "The track agrees with you until you look back.",
    lede: "The shifting path in Silkwood is a track that agrees with you until you look back.",
    lore: "The shifting path in Silkwood is a track that agrees with you until you look back. Ferns brush the wrist. The light is green even at noon, and it smells of sap and something sweet that might be fruit or a mouth. Marrow Wick walks ahead without a lantern, cheerful, and the path behaves while they are singing. Step off to pick a flower and the flower is on the other side of you when you straighten. Birds go quiet in a circle, not a line. A ribbon on a thorn is the last mark a traveler left, and the ribbon is dry, which means the path has not moved that thorn since morning. It will.",
    hook: "A dry ribbon marks a thorn the path has not moved since morning.",
    encounter: "Step off for a flower, and the flower is behind you.",
    anchors: [{ npcId: "marrow_silkwood", line: "Marrow Wick sings, and the path behaves." }],
  },
  {
    id: "silkwood.beautiful-clearing",
    regionId: "silkwood",
    name: "The Beautiful Clearing",
    mood: "A clean column of sun in a room with hidden doors.",
    lede: "The beautiful clearing is a round of grass that looks like rest and is a room with the doors hidden.",
    lore: "The beautiful clearing is a round of grass that looks like rest and is a room with the doors hidden. Sun falls in one clean column. The air is warm. Flowers turn toward whoever is speaking. Marrow Wick will not sit in the column. They sit in the shade and grin with too many teeth, and they tell you the clearing likes a compliment. A pack left in the sun is lighter when you pick it up. The path you entered by is still there if you do not blink. Blink, and it is a wall of pale trunks.",
    hook: "Blink, and the way you entered is a wall of trunks.",
    encounter: "A pack left in the light is lighter when you lift it.",
    anchors: [{ npcId: "marrow_silkwood", line: "Marrow Wick will not sit in the sun. They sit in the shade." }],
  },
  {
    id: "silkwood.story-toll",
    regionId: "silkwood",
    name: "The Story Toll",
    mood: "A fallen tree over the one honest stream.",
    lede: "The story toll is a fallen tree across a stream, and the stream is the only honest line in this part of Silkwood.",
    lore: "The story toll is a fallen tree across a stream, and the stream is the only honest line in this part of Silkwood. Marrow Wick sits on the trunk and asks for a story the way other guides ask for coin. A small story buys a small crossing. A true one buys the path that still exists on the far bank. Water sounds like paper being turned. Lantern-bugs gather when a sentence is finished and leave when it is a brag. Marrow already knows the ending of one story you have not told. They do not say the ending. They tap the bark twice, which is their price for keeping it.",
    hook: "A true story buys the path that still exists.",
    encounter: "Lantern-bugs leave when the story is only a brag.",
    anchors: [{ npcId: "marrow_silkwood", line: "Marrow Wick already knows an ending you have not told." }],
  },
  {
    id: "ashbound.burnt-mile",
    regionId: "ashbound_marches",
    name: "The Burnt Mile",
    mood: "Black grass, and a fire that ended without agreeing to.",
    lede: "The burnt mile is the first stretch of the Ashbound Marches where the grass is black and the wind still smells like a fire that ended yesterday and did not agree to end.",
    lore: "The burnt mile is the first stretch of the Ashbound Marches where the grass is black and the wind still smells like a fire that ended yesterday and did not agree to end. Ash lifts and sticks to the teeth. Cart tracks stop, then start again wider, which means people ran and then came back for the wheels. Commander Venn walks it without comment, pragmatic, her laugh saved for when the count of the living is done. A single shoe is nailed to a post as a marker, not a relic. In the distance a company fire burns the right color for cooking, not for a roof. The wrong color is what you watch for.",
    hook: "Watch for a fire that is the wrong color.",
    encounter: "Cart tracks stop, then return wider.",
    anchors: [{ npcId: "commander_ash", line: "Commander Venn counts the living before she spends a laugh." }],
  },
  {
    id: "ashbound.company-fire",
    regionId: "ashbound_marches",
    name: "The Company Fire",
    mood: "The only soft light the Marches allow after dark.",
    lede: "The company fire is a ring of stones and a cookpot, and it is the only soft light the Marches allow after dark.",
    lore: "The company fire is a ring of stones and a cookpot, and it is the only soft light the Marches allow after dark. Fat smokes. Leather, horse, and onion. Commander Venn's people sit with their backs to the dark and their eyes on her, because she is the contract and the contract is still breathing. A map is weighted with a dagger and a tin cup. Someone is writing names, and the list is shorter than the bedrolls. Laughter happens and stops clean, the way a scarred laugh does when it remembers itself. Out past the firelight a second fire answers, smaller, and nobody in the ring pretends they did not see it.",
    hook: "A second, smaller fire answers from outside the ring.",
    encounter: "The list of names is shorter than the bedrolls.",
    anchors: [{ npcId: "commander_ash", line: "Commander Venn is the contract, and the contract is still breathing." }],
  },
  {
    id: "ashbound.treaty-tent",
    regionId: "ashbound_marches",
    name: "The Treaty Tent",
    mood: "Canvas the color of old bone, lit so arguments cast shadows.",
    lede: "The treaty tent is canvas the color of old bone, lit from inside so every argument throws a shadow on the wall.",
    lore: "The treaty tent is canvas the color of old bone, lit from inside so every argument throws a shadow on the wall. It smells of ink, wet wool, and the iron of a brazier that has burned a document before. Commander Venn stands, she does not sit, because a seated captain is a captain who has already agreed. Two cups are poured. One is drunk. The table has a gouge where a knife explained a border. Outside, the company fire pops, and the sound arrives late, as if the night were reluctant to witness. A seal waits in a dish of ash. Press it, and a village that is already gone becomes a line someone can be paid to defend.",
    hook: "A seal in a dish of ash would defend a village already gone.",
    encounter: "One cup is drunk. The other waits on a gouged border.",
    anchors: [{ npcId: "commander_ash", line: "Commander Venn stands. A seated captain has already agreed." }],
  }
]
export const PLACES: readonly Place[] = PLACE_ROWS

const PLACE_BY_ID = new Map(PLACES.map((place) => [place.id, place]))
const PLACE_BY_NAME = new Map(PLACES.map((place) => [place.name.toLowerCase(), place]))

const ALIASES: { needle: string; placeId: string }[] = [
  { needle: "sunken court", placeId: "llerivalen.tide-ledger" },
  { needle: "ironspire", placeId: "emberforge.third-hook" },
  { needle: "blackmere", placeId: "frosthold.scar-hall" },
  { needle: "starfall", placeId: "silvergale.archive-stair" },
  { needle: "briarwood", placeId: "rivervale.mill-stairs" },
].sort((a, b) => b.needle.length - a.needle.length)

export function placesInRegion(regionId: Place["regionId"]): Place[] {
  return PLACES.filter((place) => place.regionId === regionId)
}

export function formatPlaceForPrompt(place: Place): string {
  const here = place.anchors.map((a) => a.line).join(" ")
  return `## PLACE
${place.name}. ${place.mood}
Hook: ${place.hook}
Here: ${here}
Spark, only if the scene is idle: ${place.encounter}
Stay in this place. On a move, emit [LOCATION: their place name].`
}

function regionFallback(regionId: Place["regionId"]): Place {
  const list = placesInRegion(regionId)
  return list[0] ?? PLACES[0]!
}

export function resolvePlace(location?: string | null): Place {
  const hay = (location ?? "").trim().toLowerCase()
  if (!hay) return PLACE_BY_ID.get("rivervale.lantern-bridge")!

  for (const alias of ALIASES) {
    if (hay.includes(alias.needle)) {
      const hit = PLACE_BY_ID.get(alias.placeId)
      if (hit) return hit
    }
  }

  const exactId = PLACE_BY_ID.get(hay)
  if (exactId) return exactId

  const exactName = PLACE_BY_NAME.get(hay)
  if (exactName) return exactName

  const byName = [...PLACES]
    .filter((place) => hay.includes(place.name.toLowerCase()))
    .sort((a, b) => b.name.length - a.name.length)
  if (byName[0]) return byName[0]

  for (const region of REGION_MATCHERS) {
    const spaced = region.id.replaceAll("_", " ")
    if (hay.includes(region.name.toLowerCase()) || hay.includes(spaced) || hay.includes(region.id)) {
      return regionFallback(region.id)
    }
  }
  if (hay.includes("ashbound") || hay.includes("marches")) {
    return regionFallback("ashbound_marches")
  }

  return PLACE_BY_ID.get("rivervale.lantern-bridge")!
}
