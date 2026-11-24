// Hand-cut arenas use the ordinary mine terrain and movement rules. The
// approach, exit and elite spawn are kept in the same sketch as the walls.
const chambers = [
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

export function createRiftRoom(stage) {
  const chamber = chambers[stage];
  if (!chamber) throw new RangeError("Unknown Rift chamber " + stage);
  function position(mark) {
    const y = chamber.rows.findIndex(row => row.includes(mark));
    return {x:chamber.rows[y].indexOf(mark), y};
  }
  return {
    layoutVersion:3, style:"winch", plan:chamber.title, planId:stage,
    map:chamber.rows.map(row => row.replace("@", ".")),
    entry:position("<"), exit:position(">"), spawn:position("@"),
    rooms:[{cx:7,cy:6,w:9,h:6}],
    features:[{...chamber.feature}], props:chamber.props.map(p => ({...p})),
    traps:[], caches:[], enemies:[], drops:[],
  };
}
