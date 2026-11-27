export type Point = readonly [number, number];
export type Stroke = readonly Point[];

function sample(stroke: Stroke, count: number) {
  const distances = [0];
  for (let index = 1; index < stroke.length; index++) {
    distances.push(distances[index - 1] + Math.hypot(
      stroke[index][0] - stroke[index - 1][0], stroke[index][1] - stroke[index - 1][1],
    ));
  }
  const total = distances[distances.length - 1];
  if (!total) return Array<Point>(count).fill(stroke[0]);
  let segment = 1;
  return Array.from({ length: count }, (_, index): Point => {
    const distance = total * index / (count - 1);
    while (segment < distances.length - 1 && distances[segment] < distance) segment++;
    const span = distances[segment] - distances[segment - 1];
    const weight = span ? (distance - distances[segment - 1]) / span : 0;
    const [x, y] = stroke[segment - 1];
    return [x + (stroke[segment][0] - x) * weight, y + (stroke[segment][1] - y) * weight];
  });
}

function normalize(strokes: Stroke[]) {
  const points = strokes.flat();
  const xs = points.map(point => point[0]);
  const ys = points.map(point => point[1]);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const size = Math.max(Math.max(...xs) - left, Math.max(...ys) - top, 1);
  return strokes.map(stroke => sample(stroke, 8).map(([x, y]): Point => [(x - left) / size, (y - top) / size]));
}

export function recognizeCharacter(strokes: Stroke[], models: Record<string, Stroke[]>) {
  if (!strokes.length || strokes.some(stroke => !stroke.length)) return [];
  const input = normalize(strokes);
  return Object.entries(models).filter(([, model]) => model.length === strokes.length)
    .map(([char, model]) => {
      const reference = normalize(model.map(stroke => stroke.map(([x, y]) => [x, -y])));
      const distance = input.reduce((sum, stroke, index) => sum + stroke.reduce((total, [x, y], point) =>
        total + Math.hypot(x - reference[index][point][0], y - reference[index][point][1]), 0), 0);
      return { char, distance };
    }).sort((a, b) => a.distance - b.distance).slice(0, 8).map(item => item.char);
}
