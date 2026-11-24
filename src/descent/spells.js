// Progression and turn events refer to the original spell IDs. Effect values are expressed
// in dungeon turns, Life and mana so the spellbook can describe the same rules.
const entries = [];
function spell(id, name, category, cost, target, description, effect = {}) {
  entries.push({ id, name, category, cost, target, description, ...effect });
}
function attack(id, name, cost, element, power, burst, extra = "") {
  const description = power + " + Spirit damage" +
    (burst ? " at a visible tile. Adjacent foes take half." : " to one visible foe.") + extra;
  spell(id, name, "attack", cost, burst ? "tile" : "enemy", description, {element, power, burst});
}

attack("magic-arrow", "Magic Arrow", 1, "arcane", 5, false);
attack("cold-bolt", "Cold Bolt", 2, "cold", 7, false, " Freezes for one turn.");
attack("fire-bolt", "Fire Bolt", 3, "fire", 15, false);
attack("lightning-bolt", "Lightning Bolt", 3, "lightning", 11, false, " Arcs once for half damage.");
attack("cold-ball", "Cold Ball", 4, "cold", 12, true, " Freezes each foe hit.");
attack("ball-lightning", "Ball Lightning", 4, "lightning", 17, true);
attack("fire-ball", "Fire Ball", 5, "fire", 23, true);

spell("heal-minor-wounds", "Heal Minor Wounds", "healing", 2, "self", "Restore 8 Life plus your healing bonus.", {power:8});
spell("heal-medium-wounds", "Heal Medium Wounds", "healing", 3, "self", "Restore at least 16 Life plus your healing bonus, or 35% of maximum Life.", {power:16, fraction:0.35});
spell("heal-major-wounds", "Heal Major Wounds", "healing", 5, "self", "Restore at least 28 Life plus your healing bonus, or 60% of maximum Life.", {power:28, fraction:0.6});
spell("healing", "Healing", "healing", 6, "self", "Restore all missing Life.", {power:0, fraction:1});

spell("shield", "Shield", "defense", 2, "self", "Reduce enemy hits by 3 damage for 6 turns, including this turn.", {turns:6, power:3});
spell("sleep-monster", "Sleep Monster", "control", 3, "enemy", "Put a foe to sleep for 5 turns. Any damage wakes it.", {turns:5});
spell("slow-monster", "Slow Monster", "control", 3, "enemy", "A foe skips every other action for 6 turns, starting now.", {turns:6});
spell("transmogrify-monster", "Transmogrify Monster", "control", 6, "enemy", "Turn a foe into a frail rat with half its maximum Life.");
spell("time-stop", "Time Stop", "control", 8, "self", "Freeze every enemy action on this turn and the next two.", {turns:3});

spell("phase-door", "Phase Door", "movement", 2, "tile", "Blink to a visible, unoccupied patch of ground within 5 tiles.", {range:5});
spell("levitation", "Levitation", "movement", 2, "self", "Float safely over floor traps for the next 8 turns.", {turns:9});
spell("teleport", "Teleport", "movement", 3, "self", "Escape to a random safe landing elsewhere on this floor.");

spell("light", "Light", "divination", 1, "self", "Extend sight from 5 to 8 tiles for 12 turns.", {turns:12, range:8});
spell("detect-objects", "Detect Objects", "divination", 1, "self", "Mark loose equipment and unopened caches on the floor map.");
spell("detect-monsters", "Detect Monsters", "divination", 2, "self", "Mark foes’ last known positions on the floor map.");
spell("detect-traps", "Detect Traps", "divination", 2, "self", "Mark every armed trap within 10 tiles on the floor map.", {range:10});
spell("clairvoyance", "Clairvoyance", "divination", 3, "self", "Chart terrain and traps within 5 tiles, even through walls.", {range:5});

export const SPELLS = Object.fromEntries(entries.map(entry => [entry.id, entry]));


export function spellDamage(spell, spirit) {
  return Math.max(1, spell.power + spirit);
}
