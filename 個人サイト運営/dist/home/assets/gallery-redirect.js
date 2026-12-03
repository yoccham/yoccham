"use strict";

const portfolioLink = document.querySelector("[data-gallery-destination]");
const portfolioURL = new URL(portfolioLink.href);
const oldHeadingLinks = new Set(["#gallery", "#gallery_title", "#gallery_cover_exhibit"]);

portfolioURL.search = window.location.search;
portfolioURL.hash = oldHeadingLinks.has(window.location.hash) ? "#works" : window.location.hash;
window.location.replace(portfolioURL.href);
