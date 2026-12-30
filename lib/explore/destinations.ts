// Everything a guest might see if they stay on after the wedding. None of it is
// part of the celebrations, and none of it needs an RSVP.
//
// Distances are approximate road distances from the venue at Jatni, rounded,
// and gathered from public sources that disagree with each other by a few
// kilometres. There is no Maps API behind this file, so nothing here is live
// or traffic-adjusted. Guests are told as much on the page.

export const VENUE_ORIGIN = "Prafulla Palace, Jatni, Odisha";

export const CATEGORIES = [
  "Heritage",
  "Spirituality",
  "Beaches",
  "Nature & Wildlife",
  "Art & Culture",
] as const;

export type Category = (typeof CATEGORIES)[number];

// Which road out of the venue a place sits on. Plans are built one corridor at
// a time so nobody drives the same stretch twice in a day.
export type Corridor = "city" | "coast" | "lake";

export type Destination = {
  id: string;
  name: string;
  region: string;
  category: Category;
  corridor: Corridor;
  blurb: string;
  detail: string;
  km: number;
  drive: string;
  stay: string;
  photo?: string;
  alt?: string;
  place: string;
  note?: string;
};

export const DESTINATIONS: Destination[] = [
  {
    id: "khandagiri",
    name: "Khandagiri & Udayagiri Caves",
    region: "Bhubaneswar",
    category: "Heritage",
    corridor: "city",
    blurb: "Jain rock-cut cells carved into two facing hills.",
    detail:
      "Two hills of cells cut for Jain monks in the second century BCE, with carved elephants and a view over the city from the top. The climb is short but uneven, so wear something you can walk in.",
    km: 18,
    drive: "about 35 min",
    stay: "1.5 to 2 hours",
    photo: "/explore/khandagiri.jpg",
    alt: "Rock-cut cave cells in the Udayagiri hill at Bhubaneswar",
    place: "Udayagiri and Khandagiri Caves, Bhubaneswar",
  },
  {
    id: "dhauli",
    name: "Dhauli Shanti Stupa",
    region: "Bhubaneswar",
    category: "Spirituality",
    corridor: "city",
    blurb: "The white peace pagoda above Ashoka's battlefield.",
    detail:
      "A white dome on the hill where the Kalinga war ended and Ashoka turned to Buddhism. His rock edict sits at the foot of the climb. Best in the late afternoon, when the light is off the river.",
    km: 22,
    drive: "about 40 min",
    stay: "about 1 hour",
    photo: "/explore/dhauli.jpg",
    alt: "The white Shanti Stupa peace pagoda on Dhauli hill",
    place: "Dhauli Shanti Stupa, Bhubaneswar",
  },
  {
    id: "lingaraj",
    name: "Lingaraj Temple",
    region: "Bhubaneswar",
    category: "Spirituality",
    corridor: "city",
    blurb: "The eleventh-century temple the old city grew around.",
    detail:
      "The largest of Bhubaneswar's temples and still in daily worship, so it moves to its own rhythm rather than a visitor timetable.",
    km: 20,
    drive: "about 40 min",
    stay: "1 to 1.5 hours",
    photo: "/explore/lingaraj.jpg",
    alt: "The spire of the Lingaraj temple in Bhubaneswar",
    place: "Lingaraj Temple, Bhubaneswar",
    note: "The inner temple is open to Hindu visitors only. There is a viewing platform outside the north wall for everyone else. Darshan queues vary a lot by day.",
  },
  {
    id: "mukteshwar",
    name: "Mukteshwar & Rajarani Temples",
    region: "Bhubaneswar",
    category: "Heritage",
    corridor: "city",
    blurb: "Two small tenth-century temples, carved all over.",
    detail:
      "Mukteshwar has a carved stone archway that nothing else in the city matches. Rajarani, a short drive on, is no longer in worship, so you can walk right around the carving.",
    km: 22,
    drive: "about 40 min",
    stay: "about 1 hour",
    photo: "/explore/mukteshwar.jpg",
    alt: "The Mukteshwar temple with its carved stone archway alongside",
    place: "Mukteshwar Temple, Bhubaneswar",
  },
  {
    id: "kalabhoomi",
    name: "Kala Bhoomi Crafts Museum",
    region: "Bhubaneswar",
    category: "Art & Culture",
    corridor: "city",
    blurb: "Odisha's crafts under one roof, well laid out.",
    detail:
      "Galleries for textiles, palm leaf, metal, stone and tribal craft, arranged so you can see how each one is made. A good first stop if you want to understand what you are looking at everywhere else.",
    km: 24,
    drive: "about 45 min",
    stay: "about 1.5 hours",
    place: "Kala Bhoomi Odisha Crafts Museum, Bhubaneswar",
    note: "Closed on Mondays.",
  },
  {
    id: "nandankanan",
    name: "Nandankanan Zoological Park",
    region: "Bhubaneswar",
    category: "Nature & Wildlife",
    corridor: "city",
    blurb: "Forest zoo and botanical garden, known for white tigers.",
    detail:
      "Set in real forest rather than laid out in rows, with a lake between the two halves. It takes longer than people expect, so give it a morning rather than an hour.",
    km: 38,
    drive: "about 1 hour",
    stay: "3 to 4 hours",
    photo: "/explore/nandankanan.jpg",
    alt: "A white tiger at Nandankanan Zoological Park",
    place: "Nandankanan Zoological Park, Bhubaneswar",
    note: "Closed on Mondays.",
  },
  {
    id: "pipili",
    name: "Pipili",
    region: "Puri district",
    category: "Art & Culture",
    corridor: "coast",
    blurb: "A whole town of appliqué work, hung out along the road.",
    detail:
      "The chandua appliqué craft made here goes to the Jagannath temple and to half the canopies in the state. The shops line both sides of the highway, so it works as a stop rather than a detour.",
    km: 13,
    drive: "about 25 min",
    stay: "about 45 minutes",
    place: "Pipili, Odisha",
  },
  {
    id: "raghurajpur",
    name: "Raghurajpur Artist Village",
    region: "Puri district",
    category: "Art & Culture",
    corridor: "coast",
    blurb: "Every house in the village paints pattachitra.",
    detail:
      "A heritage village where the craft is the whole economy: painted scrolls, palm-leaf etching, masks and the gotipua dance. Painters work on their verandas and will show you how it is done.",
    km: 40,
    drive: "about 1 hour 10 min",
    stay: "about 1.5 hours",
    photo: "/explore/raghurajpur.jpg",
    alt: "A painted pattachitra scroll from Raghurajpur",
    place: "Raghurajpur Heritage Village, Puri",
  },
  {
    id: "puri",
    name: "Puri",
    region: "Puri",
    category: "Beaches",
    corridor: "coast",
    blurb: "The Jagannath temple, and a long open beach.",
    detail:
      "One of the four dhams, and a seafront town that has been taking visitors for centuries. The beach is best early, before the day heats up and the crowd arrives.",
    km: 53,
    drive: "about 1.5 hours",
    stay: "half a day",
    photo: "/explore/puri.jpg",
    alt: "The beach at Puri with fishing boats drawn up on the sand",
    place: "Jagannath Temple, Puri",
    note: "The temple is open to Hindu visitors only, and phones, cameras and leather are left at the gate. The sea at Puri has a strong undertow, so stay where the lifeguards are.",
  },
  {
    id: "konark",
    name: "Konark Sun Temple",
    region: "Puri district",
    category: "Heritage",
    corridor: "coast",
    blurb: "A stone chariot for the sun, with twenty-four carved wheels.",
    detail:
      "Built in the thirteenth century as a chariot drawn by seven horses. The wheels are sundials and still keep time. Worth a guide, because almost none of it is self-explanatory.",
    km: 88,
    drive: "about 2 hours 15 min",
    stay: "about 2 hours",
    photo: "/explore/konark.jpg",
    alt: "The main structure of the Sun Temple at Konark",
    place: "Konark Sun Temple",
  },
  {
    id: "barkul",
    name: "Barkul, Chilika Lake",
    region: "Khordha district",
    category: "Nature & Wildlife",
    corridor: "lake",
    blurb: "The near shore of Asia's largest brackish lagoon.",
    detail:
      "The closest way onto Chilika from the venue, down NH16 through Khurda and Balugaon. Boats go out to Kalijai island. In January the migratory birds are in.",
    km: 75,
    drive: "about 1 hour 45 min",
    stay: "half a day",
    photo: "/explore/barkul.jpg",
    alt: "Flamingos taking off over the shallows of Chilika lake",
    place: "Barkul, Chilika Lake, Odisha",
    note: "Boating depends on the weather and on what is running that day.",
  },
  {
    id: "satapada",
    name: "Satapada, Chilika",
    region: "Puri district",
    category: "Nature & Wildlife",
    corridor: "lake",
    blurb: "Where the lagoon meets the sea, and the dolphins are.",
    detail:
      "The far side of Chilika, reached through Puri rather than from Barkul. Irrawaddy dolphins live where the lake opens to the sea. Add it to a Puri night rather than driving out from the venue.",
    km: 105,
    drive: "about 2 hours 45 min, via Puri",
    stay: "half a day",
    place: "Satapada, Chilika Lake, Odisha",
    note: "Dolphin sightings are never guaranteed. Glare, wind and rain all affect them.",
  },
];

export const byId = (id: string) => DESTINATIONS.find((d) => d.id === id);

export function mapsSearch(place: string) {
  return (
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(place)
  );
}
