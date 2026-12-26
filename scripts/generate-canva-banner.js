const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { Compass, MapPin, Mountain, Tent } = require('lucide-react');
const sharp = require('sharp');

const WIDTH = 2400;
const HEIGHT = 1800;
const output = path.join(__dirname, '../public/canva-featured-banner.png');

function icon(component, x, y, size, color) {
  const svg = renderToStaticMarkup(React.createElement(component, {
    size,
    color,
    strokeWidth: 1.65,
  }));

  return `<g transform="translate(${x}, ${y})">${svg}</g>`;
}

// Editorial listing image showing the imported Lucide icons in an icon-only design.
const artwork = `
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#F2EDFF" />

  <rect x="160" y="180" width="1340" height="1440" rx="120" fill="#DCCAFF" />
  <path d="M280 1500C483 1215 469 1058 333 917S316 480 555 391s469 48 545-103"
    fill="none" stroke="#F2EDFF" stroke-width="12" stroke-linecap="round" stroke-dasharray="2 33" />
  <path d="M943 1446c63-122 262-177 408-137" fill="none" stroke="#C9AEFF" stroke-width="8" />
  <path d="M908 1513c81-160 295-230 471-148" fill="none" stroke="#C9AEFF" stroke-width="8" />
  <circle cx="830" cy="900" r="440" fill="#F2EDFF" />
  ${icon(Compass, 387, 457, 886, '#371F71')}

  <rect x="1550" y="180" width="690" height="480" rx="105" fill="#F9DAFF" />
  ${icon(Mountain, 1725, 250, 340, '#692665')}

  <rect x="1550" y="710" width="690" height="430" rx="105" fill="#D5F4EC" />
  ${icon(Tent, 1745, 775, 300, '#20594E')}

  <rect x="1550" y="1190" width="690" height="430" rx="105" fill="#FFEAC3" />
  ${icon(MapPin, 1750, 1260, 290, '#733C16')}
</svg>
`;

sharp(Buffer.from(artwork))
  .png()
  .toFile(output)
  .then(() => console.log(`Wrote ${output}`))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
