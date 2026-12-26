"use strict";

const assert = require("node:assert/strict");
const iconSearchTailwind = require("../index.cjs");

assert.equal(
  iconSearchTailwind.buildIconMaskUrl("lucide--home"),
  "https://www.iconsearch.info/api/svg/lucide/home?v=v1",
);

assert.equal(
  iconSearchTailwind.buildIconMaskUrl("lucide:search"),
  "https://www.iconsearch.info/api/svg/lucide/search?v=v1",
);

assert.equal(
  iconSearchTailwind.buildIconMaskUrl("iconify-mdi--account", { source: "iconify" }),
  "https://api.iconify.design/mdi/account.svg",
);

assert.equal(
  iconSearchTailwind.buildIconMaskUrl("home", { defaultCollection: "lucide" }),
  "https://www.iconsearch.info/api/svg/lucide/home?v=v1",
);

assert.equal(
  iconSearchTailwind.buildIconMaskUrl("bootstrap-icons--alarm", { source: "iconsearch" }),
  "https://www.iconsearch.info/api/svg/bootstrap-icons/alarm?v=v1",
);

assert.equal(
  iconSearchTailwind.buildIconMaskUrl("https://example.com/icons/home.svg"),
  "https://example.com/icons/home.svg",
);

assert.deepEqual(iconSearchTailwind.parseIconValue("tabler/brand-github"), {
  collection: "tabler",
  name: "brand-github",
});

const utility = iconSearchTailwind.createIconUtility("heroicons--academic-cap", { scale: 1.25 });
assert.equal(utility.display, "inline-block");
assert.equal(utility.width, "1.25em");
assert.equal(utility.height, "1.25em");
assert.match(utility.mask, /https:\/\/www\.iconsearch\.info\/api\/svg\/heroicons\/academic-cap\?v=v1/);
assert.match(utility["-webkit-mask"], /contain/);

assert.equal(typeof iconSearchTailwind, "function");

console.log("IconSearch Tailwind helper tests passed.");
