// Buildings face south. Keeping the original door coordinates preserves saved town positions.
export const townDoors = {
  I: {x: 4, y: 7},
  F: {x: 15, y: 8},
  E: {x: 10, y: 4},
  A: {x: 4, y: 16},
  O: {x: 10, y: 16},
  R: {x: 16, y: 16},
};

export function townBuildingAt(x, y) {
  return Object.keys(townDoors).find(type => {
    const door = townDoors[type];
    return y === door.y && x === door.x ||
      (y < door.y && y >= door.y - 3 && Math.abs(x - door.x) <= 2);
  });
}

function townMap() {
  const grid = Array.from({ length: 20 }, (_, y) =>
    Array.from({ length: 21 }, (_, x) => {
      if (x === 0 || x === 20 || y === 0 || y === 19) return "#";
      if (y >= 10 && y <= 13 && x <= 3 + (y % 2)) return "w";
      if (x + y < 5 || x - y > 14 || (y < 13 && x + y > 29)) return "#";
      const marketLoop = (y === 11 && x >= 7 && x <= 13) ||
        (y >= 11 && y <= 17 && (x === 7 || x === 13)) ||
        (y === 17 && x >= 4 && x <= 16);
      const oldSquare = y === 8 && x >= 4 && x <= 15;
      if (x === 10 || oldSquare || marketLoop) return ":";
      return ".";
    }),
  );
  for (const [t, {x, y}] of Object.entries(townDoors)) {
    for (let row = y - 3; row < y; row++)
      for (let col = x - 2; col <= x + 2; col++) grid[row][col] = "B";
    grid[y][x] = t;
  }
  for (const [x, y] of [
    [8, 5],
    [12, 5],
    [3, 8],
    [17, 8],
  ])
    grid[y][x] = "L";
  return grid.map((row) => row.join(""));
}
export const TOWN_MAP = townMap();
