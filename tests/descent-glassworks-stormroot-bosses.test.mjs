import test from "node:test";
import assert from "node:assert/strict";
import {attack,castSpell,createGame,heal,step} from "../src/descent/game.js";
import {warningText,warningTiles} from "../src/descent/enemy-warnings.js";
import {drawFigure} from "../src/descent/figures.js";
import {enemyDefinition} from "../src/descent/enemy-catalog.js";

function room(kind) {
  const s=createGame(19);
  s.area="mine";
  const boss={id:"boss",kind,name:enemyDefinition(kind).name,x:5,y:3,hp:115,maxHp:115};
  Object.assign(s.mine,{map:["###########",...Array(9).fill("#.........#"),"###########"],
    enemies:[boss],traps:[],caches:[],drops:[]});
  Object.assign(s.hero,{x:5,y:5,hp:1,maxHp:500,mp:90,maxMp:90,attributes:{might:0,finesse:0}});
  return s;
}
const event = (out,type) => out.events.find(e=>e.type===type);

test("Kiln Regent alternates dodgeable furnace lanes and Cross Draft, with a lit blast target in recovery",()=>{
  const s=room("kiln-regent"), boss=s.mine.enemies[0];
  s.weapon={id:"hammer",name:"Kiln Breaker",style:"kiln-breaker",base:8,bonus:0};
  const lanes=event(heal(s),"windup");
  assert.equal(lanes.attack,"furnace-lanes");
  assert.ok(lanes.tiles.every(t=>[3,5,7].includes(t.x)));
  assert.match(warningText(s.mine.enemies,s.hero).title,/fire$/);
  assert.match(warningText(s.mine.enemies,s.hero).hint,/left or right/);
  const dodge=step(s,6,5);
  assert.equal(event(dodge,"release").hit,false);
  assert.equal(event(dodge,"hit"),undefined,"the newt cannot bite as it leaves the vent");
  const newt=s.mine.enemies[1];
  assert.equal(newt.kind,"glassworks-rat");
  assert.equal(newt.burning.remaining,2);
  assert.match(warningText(s.mine.enemies,s.hero).hint,/detonate the newt/);
  const loaded=JSON.parse(JSON.stringify(s)), before=loaded.mine.enemies[0].hp;
  const blast=attack(loaded,newt.id);
  assert.equal(event(blast,"detonate").target,newt.id);
  assert.ok(loaded.mine.enemies[0].hp < before,"the blast reaches the Regent");
  assert.equal(event(blast,"windup"),undefined,"the Regent is still recovering");
  const draft=event(heal(loaded),"windup");
  assert.equal(draft.attack,"cross-draft");
  assert.ok(draft.tiles.every(t=>[3,5,7].includes(t.y)));
  assert.equal(event(step(loaded,7,6),"release").hit,false);
  assert.equal(loaded.mine.enemies.length,2);
  assert.equal(boss.ventedNewt,true);
});

test("the Regent can vent only one newt, and closing the fight dismisses a living newt without a second reward",()=>{
  function vents() {
    const s=room("kiln-regent");
    s.rift={id:"glassworks",stage:2,tier:1,keeperEntryTurn:s.turn};
    s.mine.enemies[0].riftRank="boss";
    s.weapon={id:"hammer",name:"Ember Maul",style:"ember-maul",base:45,bonus:0};
    Object.assign(s.hero,{x:5,y:4});
    heal(s); step(s,6,4);
    assert.equal(s.mine.enemies.length,2);
    return s;
  }
  const alive=vents(),boss=alive.mine.enemies[0];
  boss.hp=1;
  const clear=attack(alive,boss.id);
  assert.equal(alive.rift.cleared,true);
  assert.equal(alive.mine.enemies.length,0);
  assert.equal(clear.events.filter(e=>e.type==="rift-reward").length,1);
  assert.equal(clear.events.filter(e=>e.type==="kill").length,1);
  assert.ok(!clear.events.some(e=>e.type==="hit"&&e.target==="hero"));

  const morphed=vents(),changed=morphed.mine.enemies[0];
  morphed.hero.talents={ranks:{dominion:5}};
  assert.ok(castSpell(morphed,"transmogrify-monster",changed).ok);
  assert.equal(changed.kind,"rat");
  changed.hp=1; attack(morphed,changed.id);
  assert.equal(morphed.rift.cleared,true);
  assert.equal(morphed.mine.enemies.length,0);

  const spent=vents(),newt=spent.mine.enemies[1];
  assert.ok(event(attack(spent,newt.id),"kill"));
  assert.ok(event(heal(spent),"windup"));
  assert.ok(event(heal(spent),"release"));
  assert.equal(spent.mine.enemies.length,1);
  assert.equal(spent.rift.cleared,undefined);
});

test("Briar Matron holds the marked fork and hedge through a reload, each followed by a free turn",()=>{
  const s=room("briar-matron"), fork=event(heal(s),"windup");
  assert.equal(fork.attack,"root-line");
  assert.equal(fork.tiles.length,5);
  assert.ok(warningTiles(s.mine.enemies,()=>true).every(t=>t.riftAttack==="root-line"));
  const loaded=JSON.parse(JSON.stringify(s)), crossed=event(step(loaded,4,5),"release");
  assert.equal(crossed.hit,false);
  assert.deepEqual(crossed.tiles,fork.tiles);
  assert.match(warningText(loaded.mine.enemies,loaded.hero).hint,/branches droop/);
  assert.equal(event(heal(loaded),"windup"),undefined);
  const hedge=event(heal(loaded),"windup");
  assert.equal(hedge.attack,"thorn-fold");
  assert.ok(hedge.tiles.some(t=>t.x===4&&t.y===5));
  assert.ok(!hedge.tiles.some(t=>t.x===4&&t.y===4));
  assert.equal(event(step(loaded,4,4),"release").hit,false);
  assert.equal(event(heal(loaded),"windup"),undefined);
  assert.equal(event(heal(loaded),"windup").attack,"root-line");
});

test("either boss holds fire if the only exit is a stair, and interrupted attacks have no release or summon",()=>{
  for (const kind of ["kiln-regent","briar-matron"]) {
    const blocked=room(kind), boss=blocked.mine.enemies[0];
    Object.assign(boss,{x:4,y:5});
    blocked.mine.map[5]="#.....>...#";
    blocked.mine.map[4]="#...###...#"; blocked.mine.map[6]="#...###...#";
    const wait=heal(blocked);
    assert.equal(event(wait,"windup"),undefined);
    assert.equal(event(wait,"hit"),undefined);
    const s=room(kind);
    assert.ok(event(heal(s),"windup"));
    assert.equal(event(castSpell(s,"cold-bolt",s.mine.enemies[0]),"release"),undefined);
    assert.equal(s.mine.enemies[0].intent,undefined);
    assert.equal(s.mine.enemies.length,1);
    assert.ok(event(heal(s),"windup"));
    const hit=heal(s);
    assert.equal(event(hit,"release").hit,true);
    assert.ok(hit.events.some(e=>e.target==="hero"&&e.type==="hit"&&e.amount>0));
  }
});

test("both bosses change silhouette for each windup and for recovery at native phone scale",()=>{
  function render(kind,options) {
    const pixels=new Map();
    const ctx={save(){},restore(){},translate(){},scale(){},globalAlpha:1,
      fillRect(x,y,w,h) { for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) pixels.set(i+","+j,this.fillStyle); }};
    drawFigure(ctx,kind,0,0,0,options);
    return pixels;
  }
  const kiln=render("kiln-regent",{});
  assert.notDeepEqual(kiln,render("briar-matron",{}));
  for(const [kind,first,second] of [["kiln-regent","furnace-lanes","cross-draft"],["briar-matron","root-line","thorn-fold"]]) {
    const idle=render(kind,{});
    const windup=render(kind,{intent:{attack:first}});
    assert.ok(idle.size>200);
    assert.notDeepEqual(idle,windup);
    assert.notDeepEqual(windup,render(kind,{intent:{attack:second}}));
    assert.notDeepEqual(idle,render(kind,{recovering:true}));
  }
});
