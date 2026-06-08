/**
 * Canonical background definitions for Eldoria.
 * All 13 backgrounds from lib/types.ts CHARACTER_BACKGROUNDS.
 * Each includes skill proficiencies, tool proficiencies, language count, and a named feature.
 */

import type { BackgroundDefinition } from "./types"

export const CANONICAL_BACKGROUNDS: Record<string, BackgroundDefinition> = {

  acolyte: {
    id: "acolyte",
    name: "Acolyte",
    description:
      "You have spent your life in the service of a temple, learning the rituals of your faith and tending to the needs of worshippers. You understand the sacred texts, the prayers, and the politics that flow through any religious institution — and you have a community of fellow believers who will shelter you in need.",
    skillProficiencies: ["Insight", "Religion"],
    toolProficiencies: [],
    languages: 2,
    feature: {
      name: "Shelter of the Faithful",
      description:
        "As an acolyte, you command the respect of those who share your faith. You and your companions can receive free healing and care at temples, shrines, and religious communities of your faith. In exchange, your order may sometimes call upon your aid.",
    },
  },

  charlatan: {
    id: "charlatan",
    name: "Charlatan",
    description:
      "You have always had a way with people — specifically, a way of convincing them to part with their coin. Whether as a snake-oil seller, a card shark, or a master of false identities, you have made a living on the gullibility of marks and the speed of your silver tongue.",
    skillProficiencies: ["Deception", "Sleight of Hand"],
    toolProficiencies: ["Disguise Kit", "Forgery Kit"],
    languages: 0,
    feature: {
      name: "False Identity",
      description:
        "You have created a second identity that includes documentation, established acquaintances, and disguises that allow you to assume that persona. Additionally, you can forge documents — letters, land grants, edicts — given enough time and access to samples.",
    },
  },

  criminal: {
    id: "criminal",
    name: "Criminal",
    description:
      "You are an experienced criminal with a history of breaking the law. You have spent a great deal of time among other criminals and still have contacts within the criminal underworld — people who are still active in whatever organization you worked for, or who have retired from the life.",
    skillProficiencies: ["Deception", "Stealth"],
    toolProficiencies: ["Thieves' Tools", "one type of gaming set"],
    languages: 0,
    feature: {
      name: "Criminal Contact",
      description:
        "You have a reliable and trustworthy contact who acts as your liaison to a network of other criminals. You know how to get messages to and from your contact, even over great distances; specifically, you know the local messengers, corrupt caravan guards, and seedy sailors who can deliver messages.",
    },
  },

  entertainer: {
    id: "entertainer",
    name: "Entertainer",
    description:
      "You thrive in front of an audience. You know how to entrance them, entertain them, and even inspire them. Your art is your life — and your key to every tavern, noble court, and city square in Eldoria. The crowd's adoration is the only payment you truly need.",
    skillProficiencies: ["Acrobatics", "Performance"],
    toolProficiencies: ["Disguise Kit", "one type of musical instrument"],
    languages: 0,
    feature: {
      name: "By Popular Demand",
      description:
        "You can always find a place to perform, usually in an inn or tavern. At such a place, you receive free lodging and food of a modest or comfortable standard, as long as you perform each night. In addition, your performance makes you something of a local figure — strangers recognize you in towns where you've performed.",
    },
  },

  folk_hero: {
    id: "folk_hero",
    name: "Folk Hero",
    description:
      "You come from a humble background, but fate and heroic deeds have marked you as someone special. The common people of the realm know your name and your story — you stood up against a tyrant, slew a monster that menaced a village, or simply did what others feared to do when it mattered most.",
    skillProficiencies: ["Animal Handling", "Survival"],
    toolProficiencies: ["Artisan's tools (one type)", "Vehicles (land)"],
    languages: 0,
    feature: {
      name: "Rustic Hospitality",
      description:
        "Since you come from the ranks of the common people, you fit in among them with ease. You can find a place to hide, rest, or recuperate among other commoners, unless you have shown yourself to be a danger to them. They will shield you from the law or anyone else searching for you, though they will not risk their lives for you.",
    },
  },

  guild_artisan: {
    id: "guild_artisan",
    name: "Guild Artisan",
    description:
      "You are a member of an artisan's guild, skilled in a particular field and closely associated with other artisans. You are well-acquainted with the world of commerce and trade through the network of fellow guild members and business relationships you have formed.",
    skillProficiencies: ["Insight", "Persuasion"],
    toolProficiencies: ["Artisan's tools (one type)"],
    languages: 1,
    feature: {
      name: "Guild Membership",
      description:
        "As an established member of your guild, you can rely on certain benefits. Fellow guild members will provide you with lodging and food if necessary, and pay for your funeral if needed. In cities and towns, you have access to your guild hall, where you can meet patrons, allies, and enemies — and where your guild's political leverage may open doors.",
    },
  },

  hermit: {
    id: "hermit",
    name: "Hermit",
    description:
      "You lived in seclusion — either in a sheltered community such as a monastery, or entirely alone — for a formative part of your life. In your time apart from the world, you found quiet, solitude, and perhaps spiritual revelation or forbidden knowledge that set you apart from ordinary people.",
    skillProficiencies: ["Medicine", "Religion"],
    toolProficiencies: ["Herbalism Kit"],
    languages: 1,
    feature: {
      name: "Discovery",
      description:
        "The quiet seclusion of your extended hermitage gave you access to a unique and powerful discovery. Work with your DM to determine what your discovery was and its impact on your campaign — perhaps a great truth about the cosmos, a forgotten piece of history, or a unique formula.",
    },
  },

  noble: {
    id: "noble",
    name: "Noble",
    description:
      "You understand wealth, power, and privilege. You carry a noble title, and your family holds lands, commands loyalty, and exercises influence in the corridors of power. The common people bow when you pass, and other nobles must treat you as a peer — or suffer the political consequences.",
    skillProficiencies: ["History", "Persuasion"],
    toolProficiencies: ["one type of gaming set"],
    languages: 1,
    feature: {
      name: "Position of Privilege",
      description:
        "Thanks to your noble birth, people are inclined to think the best of you. You are welcome in high society, and people assume you have the right to be wherever you are. The common folk make every effort to accommodate you and avoid your displeasure, and other people of high birth treat you as a member of the same social sphere.",
    },
  },

  outlander: {
    id: "outlander",
    name: "Outlander",
    description:
      "You grew up in the wild places of the world, far from the shelter of city walls and the comfort of civilization. You know how to read the land, how to track a quarry for days through dense forest or open plain, and how to find food and water where others would starve.",
    skillProficiencies: ["Athletics", "Survival"],
    toolProficiencies: ["one type of musical instrument"],
    languages: 1,
    feature: {
      name: "Wanderer",
      description:
        "You have an excellent memory for maps and geography, and you can always recall the general layout of terrain, settlements, and other features around you. In addition, you can find food and fresh water for yourself and up to five other people each day, provided that the land offers berries, small game, water, and so forth.",
    },
  },

  sage: {
    id: "sage",
    name: "Sage",
    description:
      "You spent years learning the lore of the multiverse. You scoured manuscripts, studied under masters, and pored over the texts of ancient libraries. Your efforts have made you a repositories of knowledge — and introduced you to scholars, sages, and wizards whose correspondence you still maintain.",
    skillProficiencies: ["Arcana", "History"],
    toolProficiencies: [],
    languages: 2,
    feature: {
      name: "Researcher",
      description:
        "When you attempt to learn or recall a piece of lore, if you do not know that information, you often know where and from whom you can obtain it. Usually this information comes from a library, scriptorium, university, or a sage or other learned person.",
    },
  },

  sailor: {
    id: "sailor",
    name: "Sailor",
    description:
      "You sailed on a seagoing vessel for years. In that time you faced down the tempest's fury, monsters from the deep, and the ever-present threat of pirates. In return, the sea gave you a seasoned toughness and an instinctive understanding of ships, weather, and navigation.",
    skillProficiencies: ["Athletics", "Perception"],
    toolProficiencies: ["Navigator's tools", "Vehicles (water)"],
    languages: 0,
    feature: {
      name: "Ship's Passage",
      description:
        "When you need to, you can secure free passage on a sailing ship for yourself and your companions. The ship's captain and crew may ask for small favors or payment if they feel like it, but otherwise you can travel for free. In return, you are expected to assist the crew during the voyage.",
    },
  },

  soldier: {
    id: "soldier",
    name: "Soldier",
    description:
      "War has been your life for as long as you care to remember. You trained as a youth, studied the use of weapons and armor, learned basic field craft, and practiced fighting in formation. You know more about making war than about returning home — but you are learning.",
    skillProficiencies: ["Athletics", "Intimidation"],
    toolProficiencies: ["one type of gaming set", "Vehicles (land)"],
    languages: 0,
    feature: {
      name: "Military Rank",
      description:
        "You have a military rank from your career as a soldier. Soldiers loyal to your former military organization still recognize your authority and influence, and they will defer to you if they are of a lower rank. You can invoke your rank to exert influence over other soldiers and access military encampments and fortresses.",
    },
  },

  urchin: {
    id: "urchin",
    name: "Urchin",
    description:
      "You grew up on the streets alone, with no one to watch over you or to take care of you. You had to learn to provide for yourself, to take what you needed, and to avoid those who would harm you. You came away from that experience harder but wiser — and with a network of hidden allies in every city's underworld.",
    skillProficiencies: ["Sleight of Hand", "Stealth"],
    toolProficiencies: ["Disguise Kit", "Thieves' Tools"],
    languages: 0,
    feature: {
      name: "City Secrets",
      description:
        "You know the secret patterns and flow of cities and can find passages through the urban sprawl that others would miss. When you are not in combat, you (and companions you lead) can travel between any two locations in the city twice as fast as your speed would normally allow.",
    },
  },
}
