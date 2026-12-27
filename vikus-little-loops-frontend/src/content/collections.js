// Gift and theme pages (/collections/...). Each one gathers real pieces from the
// shop: the listed ones first, then anything new whose name matches, so a page
// keeps itself up to date. Names, notes and cover photos for the tiles are in
// GIFTS (src/lib/seoContent.js). Block types and {price} tokens: src/lib/blocks.js.
// In the admin panel ("Gift pages" in the product form) a piece can be added to a
// page or taken off it. Added pieces go under the heading `more`.
import { priceRange } from "../lib/blocks.js";

const now = new Date();
// The next Valentine's Day (the page turns to next year on 15 February).
export const VALENTINE_YEAR = now.getFullYear() + (now.getMonth() > 1 || (now.getMonth() === 1 && now.getDate() > 14) ? 1 : 0);
export const VALENTINE_ORDER_BY = "15 January";

const named = (re) => (p) => re.test(p.name);
const between = (low, high) => (p) => { const [min] = priceRange(p); return min >= low && min <= high; };

// group: [heading or null, listed pieces, which other pieces also belong, most to show]
export const COLLECTIONS = [
  {
    slug: "valentines-day-gifts",
    more: "Our Valentine's picks",
    title: `Crochet Valentine's Day Gifts ${VALENTINE_YEAR} — Roses & Bouquets That Last`,
    h1: `Crochet Valentine's Day Gifts ${VALENTINE_YEAR}`,
    intro:
      "Handmade crochet roses, tulips and bouquets that never wilt, plus bow phone cases, rose bags and matching jewellery. " +
      `Every gift is made to order and wrapped free. Order by ${VALENTINE_ORDER_BY} to have it in hand for 14 February.`,
    share: "/share-valentines.jpg", // the picture shown when the link is sent on WhatsApp
    groups: [
      ["Our Valentine's picks", ["rose-bag", "rose-bag-red", "cherry-bow-phone-case", "forever-flowers-bouquet", "cherry-blossom-earrings"]],
      ["Valentine's gifts under ₹300", ["crochet-rose", "forever-tulip", "rose-bud-bouquet", "bear-coasters-pair", "red-pearls-earrings", "sakura-ring", "tulip-keyring", "cactus-keyring", "sakura-bracelet", "morpankh-earrings"]],
      ["Valentine's gifts from ₹300 to ₹750", ["two-tulip-bouquet", "tulip-pot", "sunflower-pot", "cherry-blossom-ring-bracelet", "micro-crochet-ring", "baby-blue-bow-phone-case"]],
      ["The big surprise", ["sunflower-hamper", "handmade-winter-muffler", "fuzzy-shell-shawl"]],
    ],
    blocks: [
      ["h2", `Valentine's week ${VALENTINE_YEAR}: a handmade gift for each day`],
      ["table", ["Day", "Date", "A crochet idea"], [
        ["Rose Day", "7 February", "A [crochet rose clip](/product/crochet-rose) ({crochet-rose}) for her hair, a rose that never wilts"],
        ["Propose Day", "8 February", "The [micro crochet flower ring](/product/micro-crochet-ring) ({micro-crochet-ring})"],
        ["Chocolate Day", "9 February", "Chocolates tucked into a [pink drawstring pouch](/product/cutesy-drawstring-pouch) ({cutesy-drawstring-pouch})"],
        ["Teddy Day", "10 February", "A pair of [teddy bear coasters](/product/bear-coasters-pair) ({bear-coasters-pair})"],
        ["Promise Day", "11 February", "A [sakura bracelet](/product/sakura-bracelet) ({sakura-bracelet})"],
        ["Hug Day", "12 February", "A warm [winter muffler](/product/handmade-winter-muffler) ({handmade-winter-muffler})"],
        ["Kiss Day", "13 February", "A [lippie pouch charm](/product/stethoscope-lippie-pouch-charm) for a lip balm ({stethoscope-lippie-pouch-charm})"],
        ["Valentine's Day", "14 February", "The [forever flowers bouquet](/product/forever-flowers-bouquet) (from {forever-flowers-bouquet})"],
      ]],
      ["h2", "When to order"],
      ["p", `Each piece takes 2–3 weeks to make, then a few days with the courier. Order by **${VALENTINE_ORDER_BY}** to be safe for 14 February. Later than that? [Message us on WhatsApp](https://wa.me/918979011405) before you order and we'll tell you honestly what can be ready in time.`],
    ],
    faqs: [
      ["What can I gift my girlfriend on Valentine's Day?", "A crochet rose or bouquet is the classic, because it never wilts. If she likes things she can use, pick a rose bag, a bow phone case or cherry blossom earrings. For one bigger box, the sunflower hamper has a bag charm, earrings, clips, a pouch, a choker and a coaster."],
      ["What can I gift my boyfriend on Valentine's Day?", "Something he'll really use: a crochet cap, a muffler, an earbuds case, a musical note keychain or a cable organiser. A sunflower or tulip pot brightens his desk."],
      ["Are crochet roses a good Valentine's gift?", "Yes. A fresh rose lasts a few days, while a crochet rose stays for years. Our crochet rose clip for the hair is {crochet-rose}, with free gift wrapping."],
      ["What are good Valentine's gifts under ₹500?", "Try a crochet rose clip ({crochet-rose}), a rose bucket coaster ({rose-bud-bouquet}), a two tulip bouquet ({two-tulip-bouquet}), a tulip pot ({tulip-pot}) or crochet earrings (from {red-pearls-earrings})."],
      ["By when should I order for Valentine's Day?", `By ${VALENTINE_ORDER_BY}. Pieces take 2–3 weeks to make and a few more days to reach you.`],
    ],
  },
  {
    slug: "birthday-gifts",
    more: "More birthday gifts",
    title: "Handmade Crochet Birthday Gifts & Birthday Hampers",
    h1: "Crochet Birthday Gifts",
    intro:
      "Handmade birthday gifts that don't look like everyone else's: crochet gift hampers, flowers that never wilt, cute keychains, " +
      "bags and jewellery. Each one is made to order in the colours they love and wrapped free.",
    groups: [
      ["Birthday hampers and combos", ["birthday-hamper", "sunflower-hamper", "gift-combo"], (p) => p.category?.slug === "gifts-hampers", 8],
      ["Birthday flowers that stay", ["forever-flowers-bouquet", "two-tulip-bouquet", "sunflower-pot", "tulip-pot"]],
      ["Small birthday gifts under ₹300", ["octopus-keyring", "tulip-keyring", "cactus-keyring", "sunflower-earrings", "morpankh-earrings", "tulip-scrunchie", "bear-coasters-pair", "sakura-hair-clips", "star-bow-bag-charm", "mini-octopus-deskmate"]],
      ["For someone extra special", ["rose-bag", "rose-bag-red", "garden-phone-bag", "midnight-sunflowers-phone-case", "fuzzy-shell-shawl"]],
    ],
    blocks: [
      ["h2", "How to choose a handmade birthday gift"],
      ["ul", [
        "**Start with one thing they love:** a flower, a colour or an animal. We make to order, so nearly everything can follow that theme.",
        "**Then think about where it will live:** a desk ([sunflower pot](/product/sunflower-pot)), a bag ([octopus keyring](/product/octopus-keyring)) or a wardrobe ([rose bag](/product/rose-bag)).",
        "**Not sure?** A [custom hamper](/custom-order) with two or three small pieces is hard to get wrong. Tell us your budget and we'll suggest a mix.",
      ]],
      ["p", "Order three to four weeks before the birthday. Pieces take 2–3 weeks to make and then a few days with the courier."],
    ],
    faqs: [
      ["What is a good handmade birthday gift?", "Something made in their favourite colour that they'll see or use every day. A crochet flower pot, a keychain, a phone bag or a small hamper all work well."],
      ["What can I gift a friend on their birthday under ₹500?", "Try sunflower earrings ({sunflower-earrings}), a tulip pot ({tulip-pot}), a pair of teddy bear coasters ({bear-coasters-pair}) or the sunflower gift combo ({gift-combo})."],
      ["How much is the crochet birthday hamper?", "The birthday hamper is {birthday-hamper}. A sunflower hamper is {sunflower-hamper} and a sunflower gift combo is {gift-combo}."],
      ["Can I personalise a birthday gift?", "Yes. Tell us the colours in the order notes at checkout, or send a custom order request for something new."],
      ["How early should I order a birthday gift?", "Three to four weeks before the birthday, because every piece is made after you order."],
    ],
  },
  {
    slug: "gifts-for-her",
    more: "More gifts for her",
    title: "Crochet Gifts for Her — Girlfriend, Sister, Mum & Best Friend",
    h1: "Crochet Gifts for Her",
    intro:
      "Handmade crochet gifts for girls and women: rose bags, bow phone cases, sakura and sunflower jewellery, scrunchies and " +
      "bouquets that never wilt. Made to order in her colours, with free gift wrapping.",
    groups: [
      ["Bags and phone cases", ["rose-bag", "rose-bag-red", "garden-phone-bag", "cherry-bow-phone-case", "pinteresty-phone-case"]],
      ["Jewellery and hair", ["sakura-earrings", "sunflower-earrings-choker-set", "cherry-blossom-ring-bracelet", "aurora-headband-choker", "sunflower-clips-headband-set", "tulip-scrunchie", "two-in-one-bandana", "pearl-noir-earrings", "morpankh-earrings"]],
      ["Flowers and little luxuries", ["forever-flowers-bouquet", "two-tulip-bouquet", "daisy-lace-top", "fuzzy-shell-shawl"]],
      ["Small gifts for friends", ["tulip-bagcharm", "cactus-keyring", "bow-hairclip", "card-wallet", "tomato-drawstring-pouch"]],
    ],
    blocks: [
      ["h2", "Gift ideas by who she is"],
      ["ul", [
        "**Girlfriend or wife:** a [rose bag](/product/rose-bag), a [forever flowers bouquet](/product/forever-flowers-bouquet) or a [micro crochet ring](/product/micro-crochet-ring).",
        "**Best friend:** matching [keychains](/collections/crochet-keychains) or [scrunchies](/category/hair-accessories), one for each of you.",
        "**Sister:** a [bow phone case](/product/pinteresty-phone-case) in her colour, or the [sunflower hamper](/product/sunflower-hamper).",
        "**Mum:** the [fuzzy shell shawl](/product/fuzzy-shell-shawl), a [tulip pot](/product/tulip-pot) or a [baby Krishna](/product/baby-krishna) for the mandir shelf.",
        "**Doctor or medical student:** the [stethoscope lippie pouch](/product/stethoscope-lippie-pouch-charm).",
        "**Teacher:** a [morpankh bookmark](/product/morpankh-bookmark) or a [sunflower pot](/product/sunflower-pot) for her desk.",
      ]],
    ],
    faqs: [
      ["What are good crochet gifts for girls?", "Crochet keychains, scrunchies, earrings and bow phone cases are easy wins. For something bigger, a rose bag or a forever flowers bouquet feels very special."],
      ["What handmade gift can I give my girlfriend?", "A crochet rose or bouquet that never wilts, a rose bag, or sakura jewellery in her favourite colour. Everything is made to order, so tell us her colours."],
      ["Which crochet gifts for her cost under ₹300?", "Sunflower earrings ({sunflower-earrings}), a tulip scrunchie ({tulip-scrunchie}), a crochet rose clip ({crochet-rose}), a tulip bag charm ({tulip-bagcharm}) and sakura earrings ({sakura-earrings})."],
      ["Can I ask for a custom colour?", "Yes. Write it in the order notes at checkout or message us on Instagram."],
    ],
  },
  {
    slug: "gifts-for-him",
    more: "More gifts for him",
    title: "Crochet Gifts for Him — Boyfriend, Husband, Brother & Dad",
    h1: "Crochet Gifts for Him",
    intro:
      "Crochet gifts for men that get used, not shelved: beanies, caps and mufflers, an earbuds case, a cable organiser, desk " +
      "buddies and coasters. Handmade to order in his colours and wrapped free.",
    groups: [
      ["To wear", ["crochet-beanie", "crochet-cap", "handmade-winter-muffler", "wrist-warmers"]],
      ["For his desk, bag and car", ["spiderman-earbuds-case", "narutomaki-cable-organiser", "musical-note-charm", "cactus-keyring", "hanuman-ji-car-hanging", "specs-case", "sunflower-pot", "mini-octopus-deskmate", "mini-luffy-hat"]],
      ["For chai, coffee and books", ["crochet-coaster", "bear-coasters-pair", "fruit-coasters", "morpankh-bookmark"]],
    ],
    blocks: [
      ["h2", "Gift ideas by who he is"],
      ["ul", [
        "**Boyfriend or husband:** a [cap](/product/crochet-cap) and [muffler](/product/handmade-winter-muffler) in the same colour.",
        "**Brother:** the [spider earbuds case](/product/spiderman-earbuds-case) or a [mini straw hat](/product/mini-luffy-hat) if he loves anime.",
        "**Dad:** a [Hanuman ji car hanging](/product/hanuman-ji-car-hanging), a [specs case](/product/specs-case) or [coasters](/product/crochet-coaster) for his chai.",
        "**Musician:** a [musical note keychain](/product/musical-note-charm).",
        "**Colleague:** a [cable organiser](/product/narutomaki-cable-organiser), small, useful and only {narutomaki-cable-organiser}.",
      ]],
    ],
    faqs: [
      ["What crochet gifts can I give a man?", "Go for things he'll use every day: a crochet beanie ({crochet-beanie}), a muffler ({handmade-winter-muffler}), an earbuds case ({spiderman-earbuds-case}) or a cable organiser ({narutomaki-cable-organiser})."],
      ["What is a good handmade gift for my boyfriend?", "A cap and muffler set in his favourite colour is warm and personal. For a small surprise, try a musical note keychain or an earbuds case."],
      ["Which crochet gifts for men are under ₹500?", "The earbuds case ({spiderman-earbuds-case}), wrist warmers ({wrist-warmers}), specs case ({specs-case}), a coaster (from {crochet-coaster}) and the cable organiser ({narutomaki-cable-organiser})."],
      ["Do you make crochet gifts in plain or dark colours?", "Yes. Everything is made to order, so ask for black, grey, navy or any colour he likes in the order notes."],
    ],
  },
  {
    slug: "gifts-under-500",
    title: "Crochet Gifts Under ₹500 — Handmade Gifts Under 100, 200 & 300",
    h1: "Crochet Gifts Under ₹500",
    intro:
      "Small handmade gifts with a big smile, sorted by budget: under ₹100, ₹200, ₹300 and ₹500. Good for friends, return gifts, " +
      "Secret Santa, Teachers' Day and thank-yous. Gift wrapping is free, and so is delivery once your order reaches ₹499.",
    groups: [
      ["Gifts under ₹100", [], between(0, 100), 8],
      ["Gifts from ₹101 to ₹200", ["crochet-rose", "forever-tulip", "sunflower-earrings", "tulip-keyring"], between(101, 200), 8],
      ["Gifts from ₹201 to ₹300", ["rose-bud-bouquet", "octopus-keyring", "bear-coasters-pair", "morpankh-bookmark"], between(201, 300), 8],
      ["Gifts from ₹301 to ₹500", ["two-tulip-bouquet", "tulip-pot", "sunflower-pot", "gift-combo"], between(301, 500), 8],
    ],
    blocks: [
      ["h2", "Make a small budget go further"],
      ["ul", [
        "**Reach ₹499 and delivery is free.** Below that it is ₹99, so two or three small pieces together often cost less than you'd think.",
        "**Build a mini set:** [earrings](/product/sunflower-earrings) with a [scrunchie](/product/tulip-scrunchie), or a [coaster](/product/crochet-coaster) with a [bookmark](/product/morpankh-bookmark).",
        "**Need many gifts?** For return gifts, weddings or an office, send a [custom order request](/custom-order) with the number and date, and we'll share a price.",
      ]],
    ],
    faqs: [
      ["What crochet gifts can I buy under ₹100?", "A mini Luffy hat ({mini-luffy-hat}), a cable organiser ({narutomaki-cable-organiser}), a musical note keyring ({musical-note-charm}), a bow hair clip ({bow-hairclip}) and lemon, sunflower or snowflake coasters ({crochet-coaster})."],
      ["What crochet gifts can I buy under ₹200?", "A crochet rose clip ({crochet-rose}), a forever tulip ({forever-tulip}), sunflower earrings ({sunflower-earrings}) and a scrunchie ({tulip-scrunchie})."],
      ["What are good handmade gifts under ₹500?", "A two tulip bouquet ({two-tulip-bouquet}), a tulip or sunflower pot ({tulip-pot}), an evil eye pouch ({evil-eye-zipper-pouch}), a butterfly wind chime ({butterfly-wind-chime}) or the sunflower gift combo ({gift-combo})."],
      ["Do you make crochet return gifts in bulk?", "Yes, as a custom order. Tell us how many you need, your budget per piece and the date, and we'll reply with a price and time."],
    ],
  },
  {
    slug: "crochet-keychains",
    title: "Crochet Keychains — Cute Handmade Keyrings & Bag Charms",
    h1: "Crochet Keychains & Bag Charms",
    intro:
      "Cute handmade crochet keychains and bag charms: tulips, a baby octopus, sunflowers, bows and musical notes. Clip one to your " +
      "keys, tote or phone, or gift a matching pair. Each one is made to order, so you can choose the colours.",
    groups: [
      [null, ["tulip-keyring", "octopus-keyring", "musical-note-charm", "sunflower-bagcharm", "star-bow-bag-charm", "tulip-bagcharm", "mini-luffy-hat-bagcharm", "octopus-charm", "versatile-bag-charm", "whimsy-bow-phone-charm", "cross-bookmark-bagcharm", "stethoscope-lippie-pouch-charm"], named(/key ?(ring|chain)|charm/i), 40],
    ],
    blocks: [
      ["h2", "Which crochet keychain should you gift?"],
      ["ul", [
        "**Flower lovers:** the [tulip bag charm](/product/tulip-bagcharm) or a [sunflower charm](/product/versatile-bag-charm).",
        "**Anyone who likes cute things:** the squishy [baby octopus](/product/octopus-charm).",
        "**Musicians:** the [musical note](/product/musical-note-charm), as a keyring, phone charm or bag charm.",
        "**Anime fans:** the [mini straw hat](/product/mini-luffy-hat-bagcharm).",
        "**Doctors and nurses:** the [stethoscope lippie pouch](/product/stethoscope-lippie-pouch-charm).",
        "**Bow girls:** the [star bow charm](/product/star-bow-bag-charm) for a bag or the [whimsy bow](/product/whimsy-bow-phone-charm) for a phone.",
      ]],
      ["h2", "Crochet keychain prices"],
      ["prices", ["musical-note-charm", "mini-luffy-hat-bagcharm", "cross-bookmark-bagcharm", "whimsy-bow-phone-charm", "tulip-keyring", "tulip-bagcharm", "star-bow-bag-charm", "octopus-keyring", "sunflower-bagcharm", "versatile-bag-charm", "stethoscope-lippie-pouch-charm", "octopus-charm"]],
      ["p", "Want an initial, a pet or a lucky evil eye on a keychain? Describe it on the [custom order page](/custom-order). We already make an [evil eye pouch](/product/evil-eye-zipper-pouch)."],
    ],
    faqs: [
      ["How much does a crochet keychain cost?", "Ours start at {musical-note-charm} for a musical note keyring. A tulip bag charm is {tulip-bagcharm} and a cactus keyring is {cactus-keyring}."],
      ["Which keychain is lucky?", "In India many people choose the evil eye, or nazar, to keep bad luck away. We make it as a [zipper pouch](/product/evil-eye-zipper-pouch), and can make an evil eye keychain as a custom order."],
      ["Do crochet keychains get dirty?", "A little, like any fabric. Hand wash it gently in cold water with a little mild soap, press it in a towel and let it dry fully before you clip it back on."],
      ["Can I get matching keychains for couples or best friends?", "Yes. Order two and tell us the colours in the order notes, for example one tulip in blue and one in pink."],
      ["Can you make a crochet keychain of my pet or initial?", "Yes, as a custom order. Send a photo or describe it, and we'll share the price and time before we start."],
    ],
  },
  {
    slug: "crochet-sunflowers",
    title: "Crochet Sunflower Gifts — Pots, Earrings, Keychains & Hampers",
    h1: "Crochet Sunflowers",
    intro:
      "Everything sunflower, crocheted by hand: a smiling sunflower pot for the desk, earrings, hair clips, bag charms, a phone case " +
      "and a full sunflower hamper. Bright, cheerful and in bloom all year.",
    groups: [
      [null, ["sunflower-pot", "sunflower-hamper", "gift-combo", "sunflower-earrings", "sunflower-earrings-choker-set", "sunflower-clips-headband-set", "sunflower-hanging-hairtie", "midnight-sunflowers-phone-case", "versatile-bag-charm", "sunflower-bagcharm", "sunflower-bouquet-coaster", "popcorn-tote", "crochet-coaster", "specs-case"], named(/sunflower/i), 40],
    ],
    blocks: [
      ["h2", "Sunflower gift ideas"],
      ["ul", [
        "**For a desk:** the [sunflower pot](/product/sunflower-pot) ({sunflower-pot}) has a smiley face and never needs water.",
        "**To wear:** [sunflower earrings](/product/sunflower-earrings) ({sunflower-earrings}) or the [earrings and choker set](/product/sunflower-earrings-choker-set) ({sunflower-earrings-choker-set}).",
        "**For hair:** [clips with a headband](/product/sunflower-clips-headband-set) ({sunflower-clips-headband-set}) or a [hanging hair tie](/product/sunflower-hanging-hairtie) ({sunflower-hanging-hairtie}).",
        "**The whole garden:** the [sunflower hamper](/product/sunflower-hamper) ({sunflower-hamper}) with a bag charm, earrings, clips, a pouch, a choker and a coaster.",
      ]],
      ["p", "Sunflowers stand for warmth, loyalty and happiness, so they suit a best friend, a teacher or someone who needs cheering up."],
    ],
    faqs: [
      ["How much does a crochet sunflower cost?", "Sunflower earrings are {sunflower-earrings}, a sunflower bouquet coaster is {sunflower-bouquet-coaster} and the sunflower pot is {sunflower-pot}. A full sunflower hamper is {sunflower-hamper}."],
      ["What does a sunflower gift mean?", "Sunflowers are linked with happiness, loyalty and admiration. They are a warm choice for friends, teachers and get-well gifts."],
      ["Do you make crochet sunflower bouquets?", "Yes. The [sunflower bouquet coaster](/product/sunflower-bouquet-coaster) is a small one that turns into coasters. For a larger bouquet, send a [custom order request](/custom-order) with the number of flowers."],
      ["How long does a crochet sunflower last?", "For years. Keep it dry and out of harsh sun, and dust it with a soft brush."],
    ],
  },
  {
    slug: "crochet-tulips",
    title: "Crochet Tulips — Handmade Tulip Bouquets, Pots & Keychains",
    h1: "Crochet Tulips",
    intro:
      "Handmade crochet tulips that never wilt: a single wrapped tulip, a two tulip bouquet, a smiling tulip pot, and tulip " +
      "keychains, bag charms and scrunchies. Choose any colour, even blue, a shade fresh tulips don't grow in.",
    groups: [
      [null, ["forever-tulip", "two-tulip-bouquet", "tulip-pot", "forever-flowers-bouquet", "tulip-keyring", "tulip-bagcharm", "tulip-scrunchie"], named(/tulip/i), 40],
    ],
    blocks: [
      ["h2", "What tulip colours mean"],
      ["table", ["Colour", "Often given for"], [
        ["Red", "Love, anniversaries and Valentine's Day"],
        ["Pink", "Care and good wishes, for friends and mums"],
        ["Yellow", "Friendship and a cheerful thank-you"],
        ["White", "Peace, an apology or a fresh start"],
        ["Purple or lilac", "Admiration, for a teacher or mentor"],
        ["Blue", "Something rare, for someone rare"],
      ]],
      ["p", "Meanings change from place to place, so their favourite colour is always the best answer. Write it in the order notes at checkout."],
      ["h2", "Crochet tulip prices"],
      ["prices", ["forever-tulip", "two-tulip-bouquet", "tulip-pot", "forever-flowers-bouquet", "tulip-keyring", "tulip-bagcharm", "tulip-scrunchie"]],
    ],
    faqs: [
      ["How much does a crochet tulip cost?", "A single wrapped forever tulip is {forever-tulip}. The two tulip bouquet is {two-tulip-bouquet} and the tulip pot is {tulip-pot}."],
      ["Can I order a crochet tulip bouquet in my own colours?", "Yes. Every bouquet is made to order. Write the colours in the order notes, or send a [custom order request](/custom-order) for more flowers."],
      ["Do crochet tulips look real?", "They keep a tulip's cup shape and long leaves, but you can see they're made by hand, and that is the charm. They stay open and upright all year."],
      ["Are crochet tulips good for a hospital or office?", "Yes. They have no pollen, no smell and no water to change."],
    ],
  },
];

// The "Gift Ideas" page itself (/collections).
export const GIFT_HUB = {
  title: "Crochet Gift Ideas — By Occasion, Person & Budget",
  description: "Find a handmade crochet gift by occasion, person or budget: Valentine's Day, birthdays, gifts for her and him, keychains, sunflowers, tulips and gifts under ₹500.",
  eyebrow: "Handmade crochet",
  h1: "Crochet Gift Ideas",
  intro: "Not sure what to give? Start with the person, the occasion or your budget. Every gift is made by hand, in the colours you choose, and wrapped free.",
  blocks: [
    ["h2", "How to pick a crochet gift in a minute"],
    ["ol", [
      "**Set the budget.** Good small gifts start under ₹100. Around ₹500 you can choose a bouquet, a [flower pot](/product/sunflower-pot) or a [combo](/product/gift-combo).",
      "**Think of where they'll see it.** On a desk, on a bag, in their hair or on the wall.",
      "**Choose their colour, not yours.** We make to order, so write it in the order notes.",
      "**Check the date.** Pieces ship in 2–3 weeks. For a birthday or a festival, order three to four weeks ahead.",
    ]],
    ["p", "Have your own idea? Tell us on the [custom order page](/custom-order) and we'll share the price and time before we start."],
  ],
  faqs: [
    ["Are crochet gifts a good idea?", "Yes. They are made by hand, they last for years and nobody else will bring the same thing. You can also match the colours to the person."],
    ["Is gift wrapping included?", "Yes, it is free on every order."],
    ["Can you send the gift directly to someone else?", "Yes. Enter their name, address and phone number at checkout, but your own email, so the order updates come to you."],
    ["What is the best crochet gift under ₹500?", "A two tulip bouquet ({two-tulip-bouquet}), a sunflower pot ({sunflower-pot}) and an octopus charm ({octopus-charm}) are easy to love. See all [gifts under ₹500](/collections/gifts-under-500)."],
  ],
};

// What was ticked in the admin panel is kept in the tags of the piece. Without
// such a tag, the lists and rules above decide.
const added = (slug) => `gift:${slug}`;
const removed = (slug) => `no-gift:${slug}`;
const hasTag = (p, tag) => Boolean(p.tags?.includes(tag));
const byRule = (c, p) => c.groups.some(([, slugs, also]) => slugs.includes(p.slug) || Boolean(also?.(p)));

/** The pages a piece can be added to by hand (the one under ₹500 goes by price). */
export const GIFT_PAGES = COLLECTIONS.filter((c) => c.slug !== "gifts-under-500");
export const onGiftPage = (c, p) => hasTag(p, added(c.slug)) || (byRule(c, p) && !hasTag(p, removed(c.slug)));
/** The tags of a piece after it was added to a page (on) or taken off it. */
export function giftTags(c, p, on) {
  const tags = (p.tags || []).filter((t) => t !== added(c.slug) && t !== removed(c.slug));
  return on === byRule(c, p) ? tags : [...tags, on ? added(c.slug) : removed(c.slug)];
}

/** The pieces on a collection page, grouped, without repeats. */
export function collectionGroups(collection, all) {
  const { slug, more = null } = collection;
  const seen = new Set();
  const products = all.filter((p) => !hasTag(p, removed(slug)));
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const byHand = products.filter((p) => hasTag(p, added(slug)));
  const groups = collection.groups.some(([title]) => title === more) ? collection.groups : [...collection.groups, [more, []]];
  return groups
    .map(([title, slugs, also, limit = 24]) => {
      const listed = slugs.map((s) => bySlug.get(s)).filter(Boolean);
      const extra = also ? products.filter((p) => also(p) && !slugs.includes(p.slug)) : [];
      const items = [...new Set([...listed, ...(title === more ? byHand : []), ...extra])].filter((p) => !seen.has(p.slug)).slice(0, limit);
      items.forEach((p) => seen.add(p.slug));
      return { title, products: items };
    })
    .filter((g) => g.products.length);
}
