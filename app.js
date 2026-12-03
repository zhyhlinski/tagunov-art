"use strict";

const NOTES = {
  tattoo:
    'Booking via <a href="https://www.instagram.com/tahunou" target="_blank" rel="noopener noreferrer">Instagram</a>',
};

const nav = document.getElementById("nav");
const main = document.getElementById("main");
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lb-img");
const lbButtons = ["lb-close", "lb-prev", "lb-next"].map((id) =>
  document.getElementById(id)
);

let gallery = [];
let current = 0;
let lastFocused = null;

async function init() {
  const response = await fetch("images.json");
  if (!response.ok) throw new Error("Failed to load images.json");
  const data = await response.json();

  const links = [];

  for (const section of data.sections) {
    if (!section.images.length) continue;
    links.push(`<a href="#${section.id}">${section.title}</a>`);

    const sectionElement = document.createElement("section");
    sectionElement.id = section.id;
    const note = NOTES[section.id]
      ? `<p class="section-note">${NOTES[section.id]}</p>`
      : "";
    sectionElement.innerHTML = `<h2>${section.title}</h2>${note}<div class="tiles"></div>`;

    const tiles = sectionElement.querySelector(".tiles");
    section.images.forEach((image, index) => {
      const tile = document.createElement("img");
      tile.src = image.thumb;
      tile.width = image.tw;
      tile.height = image.th;
      tile.alt = `${section.title} ${index + 1}`;
      tile.loading = "lazy";
      tile.decoding = "async";
      tile.addEventListener("click", () =>
        openLightbox(section.images, index, tile.alt)
      );
      tiles.appendChild(tile);
    });

    main.appendChild(sectionElement);
  }

  links.push('<a href="#contact">Contact</a>');
  nav.innerHTML = `<div class="nav-inner">${links.join("")}</div>`;
}

function openLightbox(images, index, alt) {
  gallery = images;
  lastFocused = document.activeElement;
  lbImg.alt = alt;
  lightbox.hidden = false;
  document.body.classList.add("no-scroll");
  show(index);
  document.getElementById("lb-close").focus();
}

function closeLightbox() {
  lightbox.hidden = true;
  document.body.classList.remove("no-scroll");
  lbImg.removeAttribute("src");
  gallery = [];
  if (lastFocused && lastFocused.focus) lastFocused.focus();
}

function show(index) {
  current = (index + gallery.length) % gallery.length;
  lbImg.src = gallery[current].full;
  preload(current - 1);
  preload(current + 1);
}

function preload(index) {
  const image = new Image();
  image.src = gallery[(index + gallery.length) % gallery.length].full;
}

document.getElementById("lb-close").addEventListener("click", closeLightbox);
document
  .getElementById("lb-prev")
  .addEventListener("click", () => show(current - 1));
document
  .getElementById("lb-next")
  .addEventListener("click", () => show(current + 1));

lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", (event) => {
  if (lightbox.hidden) return;
  if (event.key === "Escape") {
    closeLightbox();
  } else if (event.key === "ArrowLeft") {
    show(current - 1);
  } else if (event.key === "ArrowRight") {
    show(current + 1);
  } else if (event.key === "Tab") {
    const index = lbButtons.indexOf(document.activeElement);
    const nextIndex = event.shiftKey
      ? (index <= 0 ? lbButtons.length - 1 : index - 1)
      : (index === lbButtons.length - 1 ? 0 : index + 1);
    event.preventDefault();
    lbButtons[nextIndex].focus();
  }
});

init().catch((error) => console.error(error));
