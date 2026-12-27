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
    ["How much does a custom crochet order cost?", "It depends on size, yarn and detail. As a rough guide, our ready designs start at {musical-note-charm} for a keyring, {two-tulip-bouquet} for a bouquet and {phone-bag} for a sling bag. We tell you the exact price before we start."],
    ["Can you make a crochet doll of my pet?", "Yes. Send clear photos from the front and the side, and tell us the size you'd like. We'll reply with a price and a date."],
    ["Can I send a reference picture?", "Yes. Fill in the form first, then send your pictures on [WhatsApp](https://wa.me/918979011405) or Instagram with the same name, so we can match them."],
    ["Do you take larger orders for weddings or events?", "Ask us early. One person makes every piece, so bigger orders need more time. Write the quantity and the date, and we'll tell you honestly what is possible."],
  ],
};

// The return policy page (/return-policy). These are promises to customers, chosen by
// the shop owner on 26 December 2026: change them only when the owner asks. If they
// change, also check the "return" lines in lib/seoContent.js, lib/productInfo.js,
// pages/Checkout.jsx, scripts/prerender.mjs (returnPolicy) and scripts/feeds.mjs.
export const RETURNS = {
  title: "Return Policy — Returns, Refunds & Cancelling an Order",
  description: "What to do if a crochet piece arrives damaged or wrong, how to cancel an order, how refunds work and how long delivery takes at Viku's Little Loops.",
  h1: "Return Policy",
  intro: "Every piece is made by hand after you order it. Here is how we put things right, and how to cancel an order.",
  updated: "2026-12-26",
  blocks: [
    ["short", "**In short:** if your piece arrives damaged, faulty or wrong, tell us within 7 days and we'll make you a new one for free. You can cancel for a full refund until we start making your piece. We can't take a piece back because you changed your mind."],
    ["h2", "If your piece arrives damaged, faulty or wrong"],
    ["ol", [
      "**Tell us within 7 days of delivery.** Message us on [WhatsApp](https://wa.me/918979011405) or write to [hello@vikuslittleloops.com](mailto:hello@vikuslittleloops.com). Send your order number and a photo that shows the problem.",
      "**We tell you what happens next.** If we need the piece back, we pay for the courier.",
      "**We make you a new one, free of charge.** It takes the same time as a new order: 2–3 weeks to make and about 4–6 days with the courier.",
      "**If we can't make it again, you get a full refund.**",
    ]],
    ["h2", "What we can't take back"],
    ["ul", [
      "Pieces you no longer want. Each one is made for you after you order, in the colours you asked for.",
      "Pieces that were damaged by use or washing. Our [washing tips](/guides/how-to-wash-crochet) help them last.",
      "Small differences in shade, size or stitches from the photo. Everything is made by hand, so no two pieces are exactly alike.",
    ]],
    ["p", "The same rules apply to [custom orders](/custom-order). Not sure about a colour or a size? [Ask us](/contact) before you order."],
    ["h2", "Cancelling an order"],
    ["p", "You can cancel and get a full refund until we start making your piece. Message us on [WhatsApp](https://wa.me/918979011405) with your order number as soon as you can, and we'll tell you if we have started. After that, the order can't be cancelled."],
    ["h2", "How refunds are paid"],
    ["p", "We send the money back the way you paid: to your UPI account, card, bank account or wallet, through Razorpay. After we send it, your bank can take a few days to show it."],
    ["h2", "How long delivery takes"],
    ["table", ["Step", "Time"], [
      ["We make your piece", "2–3 weeks"],
      ["The courier brings it to you", "About 4–6 days"],
      ["From order to door", "About 3–4 weeks"],
    ]],
    ["p", "Delivery is free from ₹499. Below that it costs ₹99. Still waiting after four weeks? Message us with your order number and we'll find out where your parcel is."],
    ["p", "This policy doesn't take away any right you have under Indian consumer law."],
  ],
};
export const returnsNote = `Last updated: ${new Date(RETURNS.updated).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}`;
