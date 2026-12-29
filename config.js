/* =========================================================
   MSocks shop settings. This is the ONLY file you need to edit.
   After changing it: commit and push, and Vercel updates the site.
   ========================================================= */
window.MSOCKS = {
  // WhatsApp number that receives orders: country code 27, no 0, no spaces.
  // Example: 072 123 4567  ->  "27721234567"
  whatsapp: "27657767877",

  // Delivery centre point. Use a PUBLIC spot near the house (a school, church
  // or shop), not the house itself: anyone can read this file.
  // Get it from Google Maps: long-press the spot, copy the two numbers.
  home: { lat: -25.5250, lng: 28.1000 },
  deliveryRadiusKm: 2.6,

  // Delivery fee, and the order total that makes delivery free.
  deliveryFee: 10,
  freeDeliveryFrom: 50,

  // Pickup places and times. days: 0 = Sunday, 1 = Monday ... 6 = Saturday
  pickupPlaces: [
    { id: "home", name: "Pickup at our home", address: "1401 Block NN, Seloba Street, Soshanguve",
      slots: [ { days: [1,2,3,4,5,6], from: "08:00", to: "18:00" } ] },
    { id: "mall", name: "Pickup at Soshanguve Mall", address: "Soshanguve Mall, main entrance",
      slots: [ { days: [3], from: "16:00", to: "17:30" }, { days: [6], from: "10:00", to: "12:00" } ] }
  ],
  farPickup: "mall", // customers outside the delivery area are switched to this pickup
  holdDays: 7, // orders not collected within this many days of the pickup time are cancelled

  // Wholesale section on the site: true to show it, false to hide it.
  wholesale: false,

  // Stock from a Google Sheet (see README). Paste the "Publish to web" CSV link here.
  // Leave it empty ("") to use the product list below instead.
  sheetCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRJvmVO3u162s6IFzQvB8TW51ZFg8wdfvFx2lQdNXXJEfuJLkS0KMH_xuZ-AoRXjNsyjLMQbwGwBO7-/pub?gid=1506199937&single=true&output=csv",

  payment: "Pay cash when you get your socks.",

  // Deals: any `qty` pairs from a group for `price`. Mix and match within the group.
  deals: [
    { group: "light", qty: 3, price: 25, label: "3 for R25" },
    { group: "thick", qty: 2, price: 25, label: "2 for R25" }
  ],

  // Products. price in rand. stock = pairs available (0 = sold out).
  // colour = the sock drawing colour until real photos are added.
  // style = drawing: ankle, noshow, crew, kids, thick, work.  cat = filter chip: light, thick, kids
  products: [
    { id: "ankle-light",  name: "Ankle socks",      note: "Light and short. Everyday wear.",         price: 10, group: "light", cat: "light", style: "ankle",  stock: 40, colour: "#141210", tag: "Best seller" },
    { id: "noshow-light", name: "No-show socks",    note: "Hidden in sneakers and school shoes.",     price: 10, group: "light", cat: "light", style: "noshow", stock: 25, colour: "#FFF6E8" },
    { id: "crew-light",   name: "Crew socks",       note: "Light, mid-calf. Plain colours.",          price: 10, group: "light", cat: "light", style: "crew",   stock: 18, colour: "#8a959e" },
    { id: "kids-light",   name: "Kids socks",       note: "Soft, bright colours for little feet.",    price: 10, group: "light", cat: "kids",  style: "kids",   stock: 3,  colour: "#3b82c4" },
    { id: "thick-crew",   name: "Thick crew socks", note: "Warm and cushioned. Lasts longer.",        price: 15, group: "thick", cat: "thick", style: "thick",  stock: 20, colour: "#6b5241", tag: "Warm" },
    { id: "thick-work",   name: "Thick work socks", note: "Extra padding for boots and long days.",   price: 15, group: "thick", cat: "thick", style: "work",   stock: 0,  colour: "#3c4a3c" }
  ],

  // Ready-made packs: one tap adds all these pairs. Price is worked out with the deal.
  packs: [
    { name: "School week",  note: "A pair for every school day, plus a spare", items: { "noshow-light": 3, "ankle-light": 3 } },
    { name: "Family pack",  note: "Something for everyone",       items: { "ankle-light": 3, "kids-light": 3, "thick-crew": 2 } }
  ]
};
