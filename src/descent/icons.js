// Sixteen-pixel inventory glyphs share the metal, leather and rune palette of the field.
const patterns = {
  "map-toggle": [
    "  ggg    gg",
    " gwwwggggwwg",
    " gwwwgwwgwwg",
    " gwccgwcgwwg",
    " gwcwgccgwwg",
    " gwwwgwwgccg",
    " gwwcgwwgcwg",
    " gwccgwwgwwg",
    " gwwwggggwwg",
    "  ggg    gg",
  ],
  menu: [
    "  ggggggggg",
    "  gwwwwwwwg",
    "",
    "",
    "  ggggggggg",
    "  gwwwwwwwg",
    "",
    "",
    "  ggggggggg",
    "  gwwwwwwwg",
  ],
  pack: [
    "    bbbbbb",
    "   bggggggb",
    "   bg    gb",
    "  bbbbbbbbbb",
    " baaaaaaaaaab",
    " baGGGGGGGGab",
    "  baaggggaab",
    "  baagGggaab",
    "  baaaggaaab",
    "  baaaaaaaab",
    "   bbbbbbbb",
  ],
  spells: [
    "  ggg   ggg",
    " gwccg gwccg",
    " gwccwgwccwg",
    " gwccwgwccwg",
    " gwwwwgwwwwg",
    " gwccwgwccwg",
    " gwwwwgwwwwg",
    " gggggGggggg",
    "     gGg",
  ],
  heal: [
    "     cc",
    "    cwwc",
    "     cc",
    "   gggggg",
    "    bwwb",
    "    bwwb",
    "   bwrrwb",
    "  bwrrrrrb",
    "  bwrrrrrb",
    "  bwwrrrrb",
    "   bbbbbb",
  ],
  portal: [
    "    ccccc",
    "  ccwwwwwcc",
    " ccw     cwc",
    " cw   c   wc",
    "cw   cw    wc",
    "cw    c    wc",
    "cw    cc   wc",
    " cw       wc",
    " ccw     cwc",
    "  ccwwwwwcc",
    "   bgggggb",
  ],
};
const colors = {
  a: "#966643",
  b: "#302a26",
  g: "#a68b56",
  G: "#f5d894",
  w: "#d7e5cd",
  r: "#d16e53",
  c: "#70b6ba",
};
export function paintIcon(canvas, kind) {
  canvas.width = canvas.height = 16;
  const pen = canvas.getContext("2d");
  patterns[kind].forEach((row, y) =>
    [...row].forEach((v, x) => {
      if (colors[v]) {
        pen.fillStyle = colors[v];
        pen.fillRect(x + 1, y + 2, 1, 1);
      }
    }),
  );
}
