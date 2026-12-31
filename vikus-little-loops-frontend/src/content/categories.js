// What shoppers read under the products on each category page: a short buying
// guide, a price list and the questions people really ask Google.
// Block types, links and {price} tokens are explained in src/lib/blocks.js.

const WASH = "Hand wash it gently in cold water, press the water out in a towel and dry it flat. Don't wring it or tumble dry it.";

export const CATEGORY_CONTENT = {
  "flowers-bouquets": {
    blocks: [
      ["h2", "Which crochet flowers should you pick?"],
      ["ul", [
        "**One flower, big meaning:** a wrapped [forever tulip](/product/forever-tulip) ({forever-tulip}).",
        "**For a desk or shelf:** the smiling [sunflower pot](/product/sunflower-pot) ({sunflower-pot}) and [tulip pot](/product/tulip-pot) ({tulip-pot}).",
        "**A small bouquet:** the gift-wrapped [two tulip bouquet](/product/two-tulip-bouquet) ({two-tulip-bouquet}).",
        "**The big one:** the [forever flowers bouquet](/product/forever-flowers-bouquet), with five blooms ({forever-flowers-bouquet}) or ten ({forever-flowers-bouquet^}).",
      ]],
      ["p", "Every flower is made after you order, so you can ask for your own colours. Write them in the order notes at checkout, or send a [custom order request](/custom-order) for a bouquet you don't see here. Love one flower most? Browse all our [crochet tulips](/collections/crochet-tulips) and [crochet sunflowers](/collections/crochet-sunflowers)."],
      ["h2", "Crochet bouquet and flower prices"],
      ["prices", ["forever-tulip", "sunflower-pot", "tulip-pot", "two-tulip-bouquet", "forever-flowers-bouquet"]],
      ["p", "Still deciding between yarn and fresh flowers? Read [crochet flowers vs real flowers](/guides/crochet-flowers-vs-real-flowers)."],
    ],
    faqs: [
      ["How much does a crochet bouquet cost?", "A two tulip bouquet is {two-tulip-bouquet}. The forever flowers bouquet is {forever-flowers-bouquet} with five blooms and {forever-flowers-bouquet^} with ten. A single wrapped tulip is {forever-tulip}."],
      ["How long do crochet flowers last?", "For years. Crochet flowers need no water or sunlight and never wilt. Keep them dry and out of strong sun so the colours stay bright."],
      ["How do I clean crochet flowers?", "Dust them with a soft, dry brush. A single unwrapped flower can be hand washed gently in cold water and dried flat. Don't wet a wrapped bouquet or a flower in a pot."],
      ["Can I choose the flowers and colours?", "Yes. Tell us your colours in the order notes at checkout, or use the [custom order page](/custom-order) for a different mix of flowers."],
      ["When should I order crochet flowers for Valentine's Day?", "By 15 January for 14 February. Each piece takes 2–3 weeks to make, and the courier needs a few days after that. Ordering later? Message us on WhatsApp before you order."],
      ["Are crochet flowers a good gift?", "Yes, when you want something they can keep. They suit people with pollen allergies, hostel rooms and office desks, and they work for birthdays, anniversaries, Teachers' Day and thank-yous."],
    ],
  },

  "phone-cases": {
    blocks: [
      ["h2", "Crochet mobile covers, made for your phone"],
      ["p", "Pick [cherry red with a cream bow](/product/cherry-bow-phone-case), [baby blue with pink edges](/product/baby-blue-bow-phone-case), [pink with a white bow](/product/bow-phone-case) or [sunflowers on a midnight sky](/product/midnight-sunflowers-phone-case). Each cover is {cherry-bow-phone-case} and made to order, so write your exact phone model (for example iPhone 15 or Galaxy A55) in the order notes at checkout."],
      ["p", "Want something to hang on it? See our [keyrings and charms](/category/keyrings-charms)."],
      ["h2", "Phone cover prices"],
      ["prices", ["cherry-bow-phone-case", "baby-blue-bow-phone-case", "bow-phone-case", "midnight-sunflowers-phone-case", "spider-earbuds-case", "cable-organiser"]],
    ],
    faqs: [
      ["How much does a crochet phone cover cost?", "Our crochet phone covers are {cherry-bow-phone-case} each, made to order for your phone model."],
      ["Do you make crochet covers for my phone model?", "Yes. Every cover is made to order, so tell us the exact model in the order notes at checkout."],
      ["Do crochet phone cases protect a phone?", "They add a soft, grippy layer that helps against scratches and small knocks. They are not shock-proof cases, so be careful with hard drops."],
      ["How do I clean a crochet phone cover?", `Take the phone out first. ${WASH}`],
    ],
  },

  "keyrings-charms": {
    blocks: [
      ["h2", "Keychains, bag charms and phone charms"],
      ["p", "These are the little things people clip on to everything: a [cactus keyring](/product/cactus-keyring), a beaded [baby octopus](/product/octopus-charm), [musical notes](/product/musical-note-charm), [bows](/product/star-bow-bag-charm), [tulips](/product/tulip-bag-charm) and [sunflowers](/product/versatile-bag-charm). See them together on our [crochet keychains page](/collections/crochet-keychains)."],
      ["p", "Every charm is made after you order, so write the colours you want in the order notes at checkout. Looking for a cover to go with it? See our [crochet phone cases](/category/phone-cases)."],
      ["h2", "Keyring and charm prices"],
      ["prices", ["musical-note-charm", "mini-luffy-hat-bag-charm", "cross-bookmark-bag-charm", "whimsy-bow-phone-charm", "tulip-bag-charm", "star-bow-bag-charm", "versatile-bag-charm", "cactus-keyring", "octopus-charm"]],
    ],
    faqs: [
      ["What is the difference between a bag charm and a keychain?", "A bag charm has a clasp that clips to a strap or zip. A keychain has a ring or a ball chain for keys. Plenty of people use them both ways."],
      ["How much does a crochet keychain cost?", "Ours start at {musical-note-charm} for a musical note keyring. A cactus keyring is {cactus-keyring}."],
      ["How do I clean a crochet charm?", "Wipe it with a damp cloth and let it dry in the air. Don't soak charms with beads or metal parts."],
    ],
  },

  "bags-pouches": {
    blocks: [
      ["h2", "Find your crochet bag"],
      ["ul", [
        "**Rose bag:** layers of crochet petals, in small ({rose-bag}), medium or large ({rose-bag^}). [See the rose bag](/product/rose-bag).",
        "**Phone sling bags:** the simple [button-flap phone bag](/product/phone-bag) ({phone-bag}) and the green [garden phone bag](/product/garden-phone-bag) with a flower flap and a clover ({garden-phone-bag}).",
        "**Tote:** the bobbly [popcorn stitch tote](/product/popcorn-tote) with a sunflower by the handle ({popcorn-tote}).",
        "**Pouches and cases:** [drawstring pouches](/product/mini-drawstring-pouch) from {mini-drawstring-pouch}, an [evil eye zipper pouch](/product/evil-eye-zipper-pouch), a [card wallet](/product/card-wallet) and [specs cases](/product/specs-case).",
      ]],
      ["p", "Bags are made after you order, so you can ask for another colour. Need a different size or shape? Send a [custom order request](/custom-order)."],
      ["h2", "Crochet bag price list"],
      ["prices", ["rose-bag", "popcorn-tote", "phone-bag", "garden-phone-bag", "evil-eye-zipper-pouch", "kitty-specs-holder", "card-wallet", "specs-case", "bow-pouch", "tomato-drawstring-pouch", "cutesy-drawstring-pouch", "mini-drawstring-pouch"]],
    ],
    faqs: [
      ["What is the price of a handmade crochet bag?", "Our crochet phone bags are {phone-bag}. The rose bag runs from {rose-bag} (small) to {rose-bag^} (large), and the popcorn stitch tote is {popcorn-tote}. Small pouches start at {mini-drawstring-pouch}."],
      ["Why do crochet bags cost more than printed tote bags?", "A crochet bag is made stitch by stitch with one hook, so even a small one takes hours. Big bags and raised textures, such as popcorn stitch or layered petals, take the longest."],
      ["Are crochet bags strong enough for daily use?", "Yes, for everyday things like a phone, wallet, keys and make-up. Crochet stretches a little under weight, so carry laptops and heavy books in another bag."],
      ["How do I wash a crochet bag?", `Empty it first. ${WASH}`],
      ["Can I get a crochet bag in another colour?", "Yes. Write the colour in the order notes at checkout. For a new size or design, use the [custom order page](/custom-order)."],
    ],
  },

  "earrings-jewellery": {
    blocks: [
      ["h2", "Crochet jewellery by style"],
      ["ul", [
        "**Cherry blossom (sakura):** [earrings](/product/sakura-earrings), a [ring](/product/sakura-ring), a [bracelet](/product/sakura-bracelet), a [headband or choker](/product/sakura-headband-choker) and a [ring-and-bracelet chain](/product/cherry-blossom-ring-bracelet).",
        "**Sunflower:** [earrings](/product/sunflower-earrings) ({sunflower-earrings}) or a [matching choker set](/product/sunflower-earrings-choker-set) ({sunflower-earrings-choker-set}).",
        "**Bold colour:** [red](/product/red-pearls-earrings), [hot pink](/product/pink-diamonds-earrings) and [bright blue](/product/cinderella-earrings) earrings from {red-pearls-earrings}.",
        "**Evening black:** [Pearl Noir](/product/pearl-noir-earrings), a black shell with a pearl ({pearl-noir-earrings}).",
        "**Tiny and delicate:** the [micro crochet flower ring](/product/micro-crochet-ring) ({micro-crochet-ring}).",
      ]],
      ["p", "Matching an outfit? The [customisable earrings](/product/customisable-earrings) are made in the colours and shapes you choose."],
      ["h2", "Crochet earrings and jewellery prices"],
      ["prices", ["red-pearls-earrings", "pink-diamonds-earrings", "cinderella-earrings", "pearl-noir-earrings", "cherry-blossom-earrings", "sunflower-earrings", "sakura-earrings", "customisable-earrings", "sakura-ring", "sakura-bracelet", "sunflower-earrings-choker-set", "cherry-blossom-ring-bracelet", "micro-crochet-ring"]],
    ],
    faqs: [
      ["How much do crochet earrings cost?", "Our crochet earrings start at {red-pearls-earrings} and go up to {sakura-earrings}. A sunflower earrings and choker set is {sunflower-earrings-choker-set}."],
      ["Are crochet earrings heavy?", "No. They are made of yarn, so even large ones weigh very little."],
      ["Can I wear crochet jewellery in water?", "Take it off before a bath, a swim or heavy rain. If it gets wet, press it dry with a towel and lay it flat to dry."],
      ["Can I get crochet earrings to match my outfit?", "Yes. The customisable earrings ({customisable-earrings}) are made in the colours and shapes you choose. Describe them in the order notes at checkout."],
      ["What goes well with crochet earrings?", "They look lovely with cotton kurtas, sarees, plain dresses and denim. Flowers suit festivals, haldi and college days, while black or deep red suits an evening out."],
    ],
  },

  "hair-accessories": {
    blocks: [
      ["h2", "Scrunchies, headbands, bandanas and clips"],
      ["ul", [
        "**Scrunchies:** a puffy [tulip stitch scrunchie](/product/tulip-scrunchie) or a ruffled [two-colour scrunchie](/product/two-color-scrunchie), {tulip-scrunchie} each.",
        "**Headbands and bandanas:** a lacy [mesh headband](/product/mesh-headband), a [hairband that doubles as a jeans belt](/product/hairband-jeans-belt) and a [2-in-1 bandana](/product/two-in-one-bandana).",
        "**Clips and ties:** [bow clips](/product/bow-hair-clip), [sakura clips](/product/sakura-hair-clips) and a [hanging sunflower hair tie](/product/sunflower-hanging-hair-tie).",
        "**A ready set:** [sunflower clips with a matching headband](/product/sunflower-clips-headband-set) ({sunflower-clips-headband-set}).",
      ]],
      ["p", "All of these make easy small gifts, and gift wrapping is free. Tell us a school, team or outfit colour and we'll match it."],
      ["h2", "Crochet hair accessory prices"],
      ["prices", ["bow-hair-clip", "mini-luffy-hat-hair-clip", "tulip-scrunchie", "two-color-scrunchie", "hairband-jeans-belt", "sunflower-hanging-hair-tie", "sakura-hair-clips", "mesh-headband", "sunflower-clips-headband-set", "two-in-one-bandana"]],
    ],
    faqs: [
      ["How much do crochet hair accessories cost?", "A crochet bow clip is {bow-hair-clip} and a scrunchie is {tulip-scrunchie}. Headbands and bandanas run from {hairband-jeans-belt} to {two-in-one-bandana}."],
      ["Will a crochet headband fit me?", "Crochet has a natural stretch, and our tie-up styles, such as the mesh headband and the hairband, are knotted to fit your head."],
      ["Are crochet scrunchies kinder to hair than rubber bands?", "Usually, yes. The yarn sits between your hair and the elastic, so it grips softly instead of cutting in."],
      ["How do I wash a crochet scrunchie or bandana?", WASH],
    ],
  },

  "winter-wear": {
    blocks: [
      ["h2", "Handmade crochet winter wear"],
      ["ul", [
        "**Beanies:** a slouchy [crochet beanie](/product/crochet-beanie) ({crochet-beanie}), a ribbed [cat ear beanie](/product/cat-ear-beanie) from {cat-ear-beanie} and a fluffy [cat ear fur beanie](/product/cat-ear-fur-beanie) from {cat-ear-fur-beanie}.",
        "**Muffler:** a long ribbed [winter muffler](/product/handmade-winter-muffler) from {handmade-winter-muffler}.",
        "**Matching sets:** a [muffler and beanie](/product/muffler-beanie-combo) ({muffler-beanie-combo}) or a [muffler and wrist warmers](/product/muffler-wrist-warmers-combo) ({muffler-wrist-warmers-combo}) in one colour.",
        "**Shawl:** the [fuzzy shell shawl](/product/fuzzy-shell-shawl), soft and wide enough to wrap up in ({fuzzy-shell-shawl}).",
        "**Wrist warmers:** [fingerless warmers](/product/wrist-warmers) that leave your fingers free to type ({wrist-warmers}).",
      ]],
      ["p", "A muffler and beanie in the same colour make an easy winter gift, and they come as a ready set. Need a special shade? Tell us in the order notes."],
      ["h2", "Crochet beanie, muffler and shawl prices"],
      ["prices", ["wrist-warmers", "crochet-beanie", "cat-ear-beanie", "handmade-winter-muffler", "cat-ear-fur-beanie", "muffler-wrist-warmers-combo", "muffler-beanie-combo", "fuzzy-shell-shawl"]],
    ],
    faqs: [
      ["How much does a crochet cap or muffler cost?", "Our crochet beanie is {crochet-beanie} and the muffler starts at {handmade-winter-muffler}. A matching muffler and beanie set is {muffler-beanie-combo}. The cat ear fur beanie starts at {cat-ear-fur-beanie}."],
      ["Is crochet winter wear warm?", "Yes. Close crochet stitches trap warm air, and that is what keeps you warm. For very cold places, layer a thicker piece like the fur beanie or the fuzzy shawl."],
      ["What size will I get?", "Everything is made to order. Add your head measurement, or the length you'd like, in the order notes at checkout."],
      ["Can I choose the colour?", "Yes. Write your colour in the order notes, or message us on Instagram or WhatsApp to talk it over first."],
      ["How early should I order winter wear?", "Three to four weeks before you need it. Pieces take 2–3 weeks to make and then travel by courier."],
      ["How do I wash a crochet cap or muffler?", WASH],
    ],
  },

  coasters: {
    blocks: [
      ["h2", "Crochet coasters for chai, coffee and cold drinks"],
      ["ul", [
        "**Mix and match:** a single [crochet coaster](/product/crochet-coaster) in 11 designs: apple, lemon, tomato, strawberry, orange, mango, blueberry, sunflower, snowflake, pumpkin or kitty.",
        "**Ready sets:** [fruit coasters](/product/fruit-coasters) packed as a gift ({fruit-coasters}) and a [pair of teddy bears](/product/bear-coasters-pair) ({bear-coasters-pair}).",
        "**Bouquet coasters:** a little bouquet that is also a coaster, in [sunflower](/product/sunflower-bouquet-coaster), [gardenia](/product/gardenia-bouquet-coaster) or [lily](/product/lily-bouquet-coaster).",
      ]],
      ["h2", "Crochet coaster prices"],
      ["prices", ["crochet-coaster", "sunflower-bouquet-coaster", "gardenia-bouquet-coaster", "bear-coasters-pair", "lily-bouquet-coaster", "fruit-coasters"]],
    ],
    faqs: [
      ["Do crochet coasters work well?", "Yes. The yarn soaks up drips from a cold glass and keeps a hot cup off the table. A crochet coaster doesn't scratch or clatter, and you can wash it."],
      ["What material is best for coasters?", "Cotton yarn is the best all-rounder. It absorbs water, copes with a hot cup and washes well. If you have a preference, write it in the order notes."],
      ["How much do crochet coasters cost?", "Single coasters run from {crochet-coaster} to {crochet-coaster^} depending on the design. The teddy bear pair is {bear-coasters-pair} and the fruit coaster set is {fruit-coasters}."],
      ["How do I wash crochet coasters?", WASH],
      ["Are crochet coasters a good housewarming gift?", "Yes. They are useful, light to carry and easy to match to any kitchen. A fruit set or a bouquet coaster feels special without costing a lot."],
    ],
  },

  "decor-desk": {
    blocks: [
      ["h2", "Crochet pieces for your desk, car and home"],
      ["ul", [
        "**Devotional:** [baby Krishna](/product/baby-krishna) with a peacock-feather crown ({baby-krishna}), a [Hanuman ji showpiece](/product/hanuman-ji-showpiece) ({hanuman-ji-showpiece}) and a [Hanuman ji car hanging](/product/hanuman-ji-car-hanging) ({hanuman-ji-car-hanging}).",
        "**Desk buddies:** a pink [mini octopus](/product/mini-octopus-deskmate) ({mini-octopus-deskmate}) and a teeny [straw hat](/product/mini-luffy-hat) ({mini-luffy-hat}).",
        "**For readers:** a [morpankh bookmark](/product/morpankh-bookmark) shaped like a peacock feather ({morpankh-bookmark}).",
        "**For a window or wall:** a pink [butterfly wind chime](/product/butterfly-wind-chime) with dangling flowers ({butterfly-wind-chime}).",
      ]],
      ["p", "The stuffed figures are called amigurumi. Here is [what amigurumi means and how it is made](/guides/what-is-amigurumi)."],
      ["h2", "Crochet decor prices"],
      ["prices", ["mini-luffy-hat", "mini-octopus-deskmate", "morpankh-bookmark", "butterfly-wind-chime", "hanuman-ji-showpiece", "hanuman-ji-car-hanging", "baby-krishna"]],
    ],
    faqs: [
      ["What are crochet dolls called?", "Small stuffed crochet figures are called amigurumi, a Japanese word. Our baby Krishna, Hanuman ji and octopus are all amigurumi."],
      ["How much does a crochet Krishna or Hanuman ji cost?", "Our baby Krishna is {baby-krishna}. The Hanuman ji showpiece is {hanuman-ji-showpiece} and the car hanging is {hanuman-ji-car-hanging}."],
      ["Can I hang the crochet Hanuman ji in my car?", "Yes, choose the car hanging version. Hang it short enough that it doesn't block your view of the road."],
      ["Can you make a different deity, pet or animal?", "Yes, as a custom order. Send a photo or describe it on the [custom order page](/custom-order), and we'll share the price and time first."],
      ["How do I clean a crochet showpiece?", "Dust it with a soft, dry brush. If it needs a wash, do it gently by hand in cold water and let it dry fully, as stuffed pieces take longer to dry."],
    ],
  },

  "gifts-hampers": {
    blocks: [
      ["h2", "What's in each crochet hamper?"],
      ["ul", [
        "**[Sunflower hamper](/product/sunflower-hamper) ({sunflower-hamper}):** a bag charm, earrings, clips, a pouch, a choker and a coaster, all sunflowers.",
        "**[Sunflower gift combo](/product/gift-combo) ({gift-combo}):** a smaller sunflower set, ready to gift.",
        "**[Birthday hamper](/product/birthday-hamper) ({birthday-hamper}):** a birthday box full of crochet goodies.",
      ]],
      ["h2", "Make your own handmade gift hamper"],
      ["p", "Tell us who it's for, their favourite colour or flower, and your budget on the [custom order page](/custom-order). We'll suggest a mix and share the price before we start. Good fillers are a [keychain](/collections/crochet-keychains), [earrings](/category/earrings-jewellery), a [scrunchie](/category/hair-accessories), a [coaster](/category/coasters) and a [flower that never wilts](/category/flowers-bouquets)."],
      ["p", "Shopping for a date? See our [birthday gifts](/collections/birthday-gifts) and [Valentine's Day gifts](/collections/valentines-day-gifts)."],
    ],
    faqs: [
      ["How much does a handmade crochet gift hamper cost?", "The sunflower gift combo is {gift-combo}, the sunflower hamper is {sunflower-hamper} and the birthday hamper is {birthday-hamper}. Tell us your budget and we can plan a custom hamper too."],
      ["What is inside the sunflower hamper?", "A bag charm, earrings, hair clips, a pouch, a choker and a coaster, all with crochet sunflowers."],
      ["Can I choose what goes in my hamper?", "Yes. Send a custom order request with your budget and what they like, and we'll suggest a mix before we start."],
      ["Is gift wrapping free?", "Yes. Gift wrapping is free on every order, so hampers arrive ready to give."],
      ["Can you send the hamper straight to them?", "Yes. Enter their name, address and phone number at checkout, but use your own email. The order updates then come to you and the surprise stays safe."],
      ["How early should I order a birthday hamper?", "Three to four weeks before the birthday. It takes 2–3 weeks to make and then a few days with the courier."],
    ],
  },

  tops: {
    blocks: [
      ["h2", "A crochet top made to your measurements"],
      ["p", "[The Daisy Lace Top](/product/daisy-lace-top) is delicate floral openwork that you can layer all year. It is made to order: choose lightweight cotton for summer or cosy acrylic or wool for winter, in vanilla or any colour you like. We'll ask for a few measurements after you order."],
      ["p", "Dreaming of a different crochet top, shrug or dress? Describe it on the [custom order page](/custom-order) and we'll share the price and time first."],
    ],
    faqs: [
      ["How much does a handmade crochet top cost?", "The Daisy Lace Top is {daisy-lace-top}. It is made to order in your size and colour."],
      ["How do I get the right size?", "We make it to your measurements and will ask you for them after you order."],
      ["Can I wear a crochet top in summer?", "Yes. Ask for breathable cotton yarn. The open lace pattern lets air through, and you can layer it over a slip or camisole."],
      ["How do I wash a crochet top?", WASH],
    ],
  },
};
