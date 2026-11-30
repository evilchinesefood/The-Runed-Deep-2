// Hand-cut arenas use the ordinary mine terrain and movement rules. The
// approach, exit and elite spawn are kept in the same sketch as the walls.
const winch = [
  {
    title: "Chain Yard",
    rows: [
      "###############", "###############", "######...######",
      "###....>....###", "##...rrr.....##", "##.##r..@....##",
      "#....r...##..##", "##...rrr......#", "##....<......##",
      "###........####", "######....#####", "###############",
    ],
    feature: {x:7, y:1, kind:"cable-drum"},
    props: [{x:10,y:6,kind:"coil"}],
  },
  {
    title: "Slag Crossing",
    rows: [
      "###############", "###############", "###...#########",
      "##..>........##", "###..rrr@rr...#", "###..r........#",
      "##...r..###..##", "#....r.......##", "##...r<.....###",
      "###.......#####", "####....#######", "###############",
    ],
    feature: {x:8, y:2, kind:"ore-chute"},
    props: [{x:9,y:6,kind:"rail-cart"}],
  },
  {
    title: "The Toll House",
    rows: [
      "###############", "###############", "###############",
      "####.......####", "###.....@..>.##", "##...........##",
      "##...........##", "##...........##", "###...<.....###",
      "####.......####", "######...######", "###############",
    ],
    feature: {x:7, y:2, kind:"foundry-bell"},
    props: [{x:3,y:3,kind:"coil"}, {x:11,y:3,kind:"coil"}],
  },
];

const cut = [
  {
    title: "Reed Landing",
    rows: [
      "###############", "###############", "###...#########",
      "##..>.......w##", "#ww.....@...ww#", "#www..=.....ww#",
      "##wwww=ww...w##", "##ww..=......##", "###...<....####",
      "#####.....#####", "######...######", "###############",
    ],
    feature: {x:8, y:2, kind:"bucket-crane"},
    props: [{x:4,y:9,kind:"mooring"}],
  },
  {
    title: "Breakwater Bridge",
    rows: [
      "###############", "###############", "######...######",
      "###.......>..##", "##....@......##", "#ww.....ww...##",
      "#www==w=www...#", "##....w=ww...##", "##...<.......##",
      "####.......####", "#####....######", "###############",
    ],
    feature: {x:4, y:2, kind:"pump-wheel"},
    props: [{x:12,y:9,kind:"barrel"}],
  },
  {
    title: "The Sluice Works",
    rows: [
      "###############", "###############", "###############",
      "###w.......w###", "##ww...@...ww##", "#ww.........ww#",
      "#w...........w#", "#w...........w#", "##.....<....>##",
      "###.........###", "#####.....#####", "###############",
    ],
    feature: {x:7, y:2, kind:"sluice-gate"},
    props: [{x:2,y:3,kind:"mooring"},{x:12,y:3,kind:"mooring"}],
  },
];

const barrow = [
  {
    title: "Ash Urn Gallery",
    rows: [
      "###############", "###############", "#####...#######",
      "###........>###", "##....@......##", "##...........##",
      "###..##..##.###", "#............##", "##....<.....###",
      "###.......#####", "#####....######", "###############",
    ],
    feature: {x:10, y:2, kind:"burial-arch"},
    props: [{x:5,y:6,kind:"urns"}, {x:10,y:6,kind:"urns"}],
  },
  {
    title: "Cantor’s Crossing",
    rows: [
      "###############", "###############", "######...######",
      "#####.....#####", "##..........>##", "#......@......#",
      "###.........###", "####.......####", "##...<.......##",
      "###....#....###", "#####.###.#####", "###############",
    ],
    feature: {x:3, y:3, kind:"rune-slab"},
    props: [{x:11,y:3,kind:"votives"}, {x:7,y:9,kind:"votives"}],
  },
  {
    title: "The Crown Vault",
    rows: [
      "###############", "###############", "###############",
      "####.......####", "##...........##", "##.....@.....##",
      "#.............#", "#.............#", "##.....<....>##",
      "###.........###", "#####.....#####", "###############",
    ],
    feature: {x:7, y:2, kind:"burial-throne"},
    props: [{x:3,y:3,kind:"votives"}, {x:11,y:3,kind:"urns"}],
  },
];

const cloister = [
  {
    title: "Glass Walk",
    rows: [
      "###############", "###############", "###..##########",
      "##.......>..###", "##......@....##", "###..........##",
      "###..##....####", "##....#.....###", "###...<......##",
      "####.......####", "######...######", "###############",
    ],
    feature: {x:8, y:2, kind:"rose-window"},
    props: [{x:5,y:6,kind:"votive-tree"},{x:11,y:6,kind:"choir-stall"}],
  },
  {
    title: "The Vesper Steps",
    rows: [
      "###############", "###############", "####...########",
      "###......>...##", "##....@.....###", "###........####",
      "####......#####", "###.......#####", "##....<.....###",
      "####.........##", "#######...#####", "###############",
    ],
    feature: {x:9, y:2, kind:"vesper-bell"},
    props: [{x:10,y:6,kind:"votive-tree"},{x:3,y:6,kind:"choir-stall"}],
  },
  {
    title: "The Storm Choir",
    rows: [
      "###############", "###############", "###############",
      "#####.....#####", "###........>###", "##.....@.....##",
      "#.............#", "##...........##", "##.....<.....##",
      "####.......####", "######...######", "###############",
    ],
    feature: {x:7, y:2, kind:"storm-organ"},
    props: [{x:2,y:4,kind:"choir-stall"},{x:12,y:4,kind:"choir-stall"}],
  },
];

const glassworks = [
  {
    title:"Blowpipe Gallery",
    rows:[
      "###############", "###############", "###..##########",
      "##......>...###", "##...w...@...##", "###..ww......##",
      "####.ww==w..###", "###...w.....###", "##...<.....####",
      "###......######", "####....#######", "###############",
    ],
    feature:{x:8,y:2,kind:"casting-bed"},
    props:[{x:3,y:6,kind:"blowpipes"},{x:12,y:7,kind:"glass-batch"}],
  },
  {
    title:"The Quenching Pits",
    rows:[
      "###############", "###############", "#######...#####",
      "###........>###", "##....@......##", "##.......ww..##",
      "##ww==wwwww..##", "##ww..w......##", "##...<.....####",
      "####......#####", "######...######", "###############",
    ],
    feature:{x:4,y:2,kind:"pot-furnace"},
    props:[{x:1,y:5,kind:"glass-batch"},{x:11,y:8,kind:"blowpipes"}],
  },
  {
    title:"The Crown Kiln",
    rows:[
      "###############", "###############", "###############",
      "###........w###", "##ww...@....w##", "#ww..........w#",
      "#w...........w#", "##..........w##", "##.....<....>##",
      "###.........###", "#####....######", "###############",
    ],
    feature:{x:7,y:2,kind:"crown-kiln"},
    props:[{x:2,y:3,kind:"blowpipes"},{x:12,y:3,kind:"glass-batch"}],
  },
];

const stormroot = [
  {
    title:"The Split Antler Ford",
    rows:[
      "###############", "###############", "#########..####",
      "###........>###", "##......@....##", "#..www.......##",
      "#wwww==ww..####", "##w....w....###", "###...<......##",
      "####.......####", "#####...#######", "###############",
    ],
    feature:{x:6,y:2,kind:"root-bridge"},
    props:[{x:2,y:8,kind:"shelf-caps"},{x:11,y:6,kind:"sap-spile"}],
  },
  {
    title:"The Sapwell",
    rows:[
      "###############", "###############", "####...########",
      "###.......>..##", "##.....@....###", "##........w..##",
      "###..##...ww.##", "#...www=ww...##", "##.....=....###",
      "###...<....####", "#####....######", "###############",
    ],
    feature:{x:10,y:2,kind:"amber-heart"},
    props:[{x:5,y:6,kind:"sap-spile"},{x:12,y:4,kind:"shelf-caps"}],
  },
  {
    title:"Under the Thorn Crown",
    rows:[
      "###############", "###############", "###############",
      "#####.....#####", "##w.........w##", "#ww....@....ww#",
      "#w...........w#", "#............w#", "##.....<....>##",
      "###.........###", "######...######", "###############",
    ],
    feature:{x:7,y:2,kind:"thorn-crown"},
    props:[{x:4,y:3,kind:"shelf-caps"},{x:10,y:3,kind:"sap-spile"}],
  },
];

const binding = [{
  style:"barrow", title:"The Last Binding",
  rows:[
    "###############", "###############", "###############",
    "#####.....#####", "###....@....###", "##...........##",
    "#.............#", "#.............#", "##.........>.##",
    "###....<....###", "#####.....#####", "###############",
  ],
  feature:{x:7,y:2,kind:"giant-shackle"},
  props:[{x:4,y:3,kind:"urns"}, {x:10,y:3,kind:"votives"}],
}];

const chambers = {winch, cut, barrow, cloister, glassworks, stormroot, binding};

export function createRiftRoom(stage, id = "winch") {
  const chamber = chambers[id]?.[stage];
  if (!chamber) throw new RangeError("Unknown Rift chamber " + stage);
  function position(mark) {
    const y = chamber.rows.findIndex(row => row.includes(mark));
    return {x:chamber.rows[y].indexOf(mark), y};
  }
  return {
    layoutVersion:3, style:chamber.style ?? id, plan:chamber.title, planId:stage,
    map:chamber.rows.map(row => row.replace("@", ".")),
    entry:position("<"), exit:position(">"), spawn:position("@"),
    rooms:[{cx:7,cy:6,w:9,h:6}],
    features:[{...chamber.feature}], props:chamber.props.map(p => ({...p})),
    traps:[], caches:[], enemies:[], drops:[],
  };
}
