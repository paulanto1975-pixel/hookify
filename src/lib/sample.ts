import type { Evidence, Report } from "./report";

export const SAMPLE_BRAND_URL = "https://northline.example/";
export const SAMPLE_COMPETITORS = ["https://hearthkit.example/kettle"];

export function sampleEvidence(): Evidence[] {
  return [
    {
      id: "s1",
      kind: "site",
      url: "https://northline.example/",
      title: "Northline Goods",
      excerpt:
        "Northline Goods makes enamel camp cookware for people who cook outside. Our kettle and skillet are built to go from the fire to the table. Free shipping over $75. Join the field list for a first look at new colors.",
    },
    {
      id: "s2",
      kind: "site",
      url: "https://northline.example/products/kettle",
      title: "1.4L Camp Kettle",
      excerpt:
        "The 1.4L kettle boils on a twig stove. Speckled cream enamel, steel rim, $68. Backed by a five-year chip warranty. 1,200 campers rated it 4.8 stars on our site.",
    },
    {
      id: "c1",
      kind: "competitor",
      url: "https://hearthkit.example/kettle",
      title: "Hearth Kit Kettle",
      excerpt:
        "Hearth Kit sells a lighter titanium kettle to thru-hikers who count ounces. The page leads with pack weight, not the meal you cook when you stop.",
    },
    {
      id: "w1",
      kind: "web",
      url: "https://trailnotes.example/enamel-cookware",
      title: "What camp cooks complain about",
      excerpt:
        "Forum notes on enamel camp pans keep returning to chips after one season, lids that do not nest, and brands that talk about adventure instead of cleanup.",
    },
    {
      id: "w2",
      kind: "web",
      url: "https://fieldtable.example/camp-kitchen",
      title: "How buyers describe a camp kitchen",
      excerpt:
        "Buyers in this category ask for a small kit that makes a real breakfast, not a survival ration. The phrases that repeat are slow morning, one-pan eggs, and gear that looks right on a picnic table.",
    },
    {
      id: "w3",
      kind: "web",
      url: "https://ridgeline.example/journal/kettle",
      title: "Ridgeline on kettles",
      excerpt:
        "Ridgeline opens its kettle page with a refusal: stop buying stove systems that need their own fuel canisters. They sell the kettle as a way out of proprietary fuel.",
    },
  ];
}

export function sampleReport(): Report {
  return {
    baseline: {
      product: "Northline Goods sells enamel camp cookware, led by a speckled kettle and skillet.",
      audience: "People who cook outside and care about the meal more than the pack weight.",
      offer: "$68 for the 1.4L kettle, with free shipping over $75.",
      tactics: [
        {
          name: "Email capture",
          detail: "The homepage asks visitors to join a field list for new colors.",
          evidenceId: "s1",
        },
        {
          name: "Shipping threshold",
          detail: "Free shipping starts at $75, just above the kettle price.",
          evidenceId: "s1",
        },
        {
          name: "Warranty",
          detail: "The kettle page offers a five-year chip warranty.",
          evidenceId: "s2",
        },
        {
          name: "Star rating",
          detail: "The product page shows 1,200 campers and a 4.8 score.",
          evidenceId: "s2",
        },
      ],
      voice: {
        summary:
          "Warm and tactile, then plain once it reaches the product page. The homepage sells the scene; the kettle page sells the spec.",
        traits: ["tactile", "unhurried", "catalog-plain"],
        evidenceIds: ["s1", "s2"],
      },
      currentHooks: [
        { text: "Built to go from the fire to the table.", evidenceId: "s1" },
        { text: "Join the field list for a first look at new colors.", evidenceId: "s1" },
      ],
      gaps: [
        {
          text: "Buyers keep naming chips and cleanup. The homepage never answers either one.",
          evidenceIds: ["w1"],
        },
        {
          text: "The category talks about a slow morning and a real breakfast. The site stays on the fire-to-table scene.",
          evidenceIds: ["w2"],
        },
      ],
    },
    angles: [
      {
        name: "Name the chip",
        insight: "Outside notes treat chipping as the reason people hesitate on enamel.",
        evidenceIds: ["w1", "s2"],
        hooks: [
          "Enamel chips. This kettle is warrantied for five years when it does.",
          "If a chip shows up in the first five years, we replace the piece.",
          "Camp cookware that admits the chip, then covers it.",
        ],
        useOn: "product page",
        differs: "The site already has a warranty line. This angle leads with the fear instead of the speckled color.",
      },
      {
        name: "Slow morning",
        insight: "Buyers describe the category as a real breakfast outdoors, not a lighter pack.",
        evidenceIds: ["w2"],
        hooks: [
          "A slow morning, one pan, real eggs.",
          "The kettle is for coffee before the trail, not a race down it.",
          "Breakfast that still looks like breakfast, cooked outside.",
        ],
        useOn: "hero",
        differs: "The current line is a scene, fire to table. This one names the meal.",
      },
      {
        name: "Refuse the ounce count",
        insight: "A competitor leads with pack weight. Northline's pages never pick that fight.",
        evidenceIds: ["c1"],
        hooks: [
          "Not the lightest kettle. The one you cook with.",
          "Leave the ounce-counting to the thru-hike.",
          "Ultralight boils water. This one is for breakfast.",
        ],
        useOn: "ad",
        differs: "The site sounds like a catalog of nice objects. This angle chooses a side against the ultralight frame.",
      },
      {
        name: "Judged by the sink",
        insight: "The same notes that mention chips also mention lids that do not nest and brands that skip cleanup.",
        evidenceIds: ["w1"],
        hooks: [
          "Camp cookware judged by the sink, not the summit photo.",
          "If it does not wipe clean, it is not finished.",
          "Adventure copy is easy. Cleanup is the part campers actually mention.",
        ],
        useOn: "email subject",
        differs: "The homepage sells the fire. This angle sells the moment after, which the site does not mention.",
      },
    ],
  };
}
