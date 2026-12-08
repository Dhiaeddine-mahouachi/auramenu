export const gameVersion = 1;

export const games = [
  {
    id: "chef-buddy",
    format: "frame",
    featured: true,
    available: true,
    devices: ["touch", "keyboard"],
    version: gameVersion,
    thumbnail: "/am2/mascot-run.svg",
    entry: "/menu-v2/games/chef-buddy.html",
    assets: [
      "/menu-v2/games/chef-buddy.css",
      "/menu-v2/games/chef-buddy.js",
      "/fonts/v2/baloo-2-latin-wght-normal.woff2",
      "/fonts/v2/baloo-2-latin-ext-wght-normal.woff2",
      "/fonts/v2/baloo-bhaijaan-2-arabic-wght-normal.woff2",
    ],
    labels: {
      en: ["Chef Buddy", "Run, jump and slide in the Infinite Chase."],
      tr: ["Chef Buddy", "Sonsuz Kovalamaca’da koş, zıpla ve kay."],
      fr: ["Chef Buddy", "Courez, sautez et glissez dans la Course infinie."],
      ar: ["Chef Buddy", "اركض واقفز وانزلق في المطاردة اللانهائية."],
    },
  },
  {
    id: "snake",
    format: "snake",
    available: true,
    devices: ["touch", "keyboard"],
    version: gameVersion,
    thumbnail: "🐍",
    entry: "/menu-v2/snake.js",
    assets: [],
    labels: {
      en: ["Snack Snake", "Swipe or use the arrow keys to steer."],
      tr: ["Atıştırmalık Yılan", "Yön vermek için kaydır veya ok tuşlarını kullan."],
      fr: ["Snack Snake", "Glissez ou utilisez les flèches pour vous diriger."],
      ar: ["ثعبان الوجبات", "اسحب أو استخدم مفاتيح الأسهم للتحكم."],
    },
  },
];

export const sharedGameAssets = [
  "/menu-v2/engine.js",
  "/menu-v2/engine.css",
  "/menu-v2/data.js",
  "/menu-v2/designs.js",
  "/menu-v2/fonts.css",
  "/menu-v2/order.js",
  "/menu-v2/games/registry.mjs",
  "/menu-v2/games/game-manager.mjs",
  "/menu-v2/games/game-manager.css",
  "/menu-sw.js",
];
