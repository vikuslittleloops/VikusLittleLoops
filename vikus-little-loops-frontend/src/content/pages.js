// Words on the Our Story and Custom Order pages, shared by React and
// scripts/prerender.mjs. Block types and {price} tokens: src/lib/blocks.js.

export const ABOUT = {
  lead: "From a single ball of yarn to a tiny atelier of handmade treasures — everything here is made by hand, one loop at a time.",
  // The middle part is shown in italics.
  story: [
    "Viku's Little Loops began as a quiet way to slow down — and turned into a cozy world of crochet made to be ",
    "treasured, gifted, and kept close",
    " for years to come.",
  ],
  cards: [
    { icon: "🌙", t: "Our Mission", d: "To bring a little handmade warmth into everyday moments — pieces that feel personal, gentle, and made just for you." },
    { icon: "✨", t: "Our Vision", d: "A world that slows down to cherish the handmade: imperfect, soulful, and stitched with intention." },
  ],
  process: [
    { icon: "🧶", title: "Choose the Yarn", text: "The right yarn for the piece, in the colour you asked for." },
    { icon: "🪡", title: "Hand Crochet", text: "Every stitch made slowly, by hand — never rushed." },
    { icon: "🌸", title: "Finishing Touches", text: "Shaped, blocked, and detailed with quiet care." },
    { icon: "🎁", title: "Lovingly Packaged", text: "Wrapped for a warm, joyful unboxing." },
  ],
  quote: "Every loop tells a quiet little story of patience and love.",
  // Used until texts are saved in Admin → Site Content → About Page Texts.
  creator: {
    kicker: "Meet the Creator",
    heading: "Hello, lovely soul ✨",
    paragraphs: [
      "Welcome to my cozy little corner of the internet — stitched together with love, cute vibes, and a whole lot of yarn. I'm a physicist, artist, and empath at heart, happiest when my hands are busy making something beautiful.",
      "Crochet found me during my master's as a gentle escape — a way to make gifts for friends that bloomed into a little shop of the cutest packages. For me it's about joy, not just a product: every order is hand-packed in decorated paper, sealed with cute stickers, and sprinkled with a little extra love.",
      "Here you'll find my crochet goodies alongside my hand-drawn portraits. Thank you for being here, and for letting me be a part of your story.",
    ],
    signature: "With love and gratitude,\nVarnika Agarwal 💗",
  },
};

export const CUSTOM = {
  h1: "Custom Crochet Orders",
  intro: "Dreaming of something one-of-a-kind? Tell us your vision and we'll handcraft it, loop by loop.",
  blocks: [
    ["h2", "How a custom crochet order works"],
    ["ol", [
      "**Tell us the idea.** Fill in the form, or send a photo on [WhatsApp](https://wa.me/918979011405).",
      "**Get a price and a date.** We reply with the cost and how long it will take. You decide after that.",
      "**We make it.** Most custom pieces take one to two weeks to crochet.",
      "**It arrives gift-wrapped.** We send it to you, or straight to the person you're gifting.",
    ]],
    ["h2", "Ideas you can ask for"],
    ["ul", [
      "A small doll of your pet or a favourite character, like our [amigurumi pieces](/guides/what-is-amigurumi)",
      "A [flower bouquet](/category/flowers-bouquets) in your wedding or party colours",
      "A [phone cover](/category/charms-phone-cases) for your exact model, to match an outfit",
      "Caps, mufflers and [winter wear](/category/winter-wear) in your size",
      "Return gifts, bridesmaid favours or [keychains](/collections/crochet-keychains) in one colour theme",
      "A [gift hamper](/category/gifts-hampers) built around one person and one budget",
    ]],
  ],
  faqs: [
    ["How much does a custom crochet order cost?", "It depends on size, yarn and detail. As a rough guide, our ready designs start at {musical-note-charm} for a keyring, {rose-bud-bouquet} for a bouquet and {phone-bag} for a sling bag. We tell you the exact price before we start."],
    ["Can you make a crochet doll of my pet?", "Yes. Send clear photos from the front and the side, and tell us the size you'd like. We'll reply with a price and a date."],
    ["Can I send a reference picture?", "Yes. Fill in the form first, then send your pictures on [WhatsApp](https://wa.me/918979011405) or Instagram with the same name, so we can match them."],
    ["Do you take larger orders for weddings or events?", "Ask us early. One person makes every piece, so bigger orders need more time. Write the quantity and the date, and we'll tell you honestly what is possible."],
  ],
};
