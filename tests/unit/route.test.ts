import { describe, expect, it } from 'vitest';
import { planRoute } from '../../src/game/Journey';
import { TRACK_RADIUS } from '../../src/scene/ground';
import { circleAt, Route } from '../../src/scene/route';
import { CREWS } from '../../src/world/animals';
import { WORLDS } from '../../src/world/worlds';

describe.each([
  ['phone', 0.46],
  ['tablet', 1],
  ['wide screen', 2.1],
])('the way to the next world on a %s', (_, aspect) => {
  const plan = planRoute(aspect, 12);
  const route = new Route(plan);
  const end = plan.leave + route.length / TRACK_RADIUS;

  it('leaves the round track ahead of the train', () => {
    expect(plan.leave).toBeGreaterThan(12.4);
    expect(plan.leave).toBeLessThan(12.5 + Math.PI * 2 + 0.5);
  });

  it('has no gaps or kinks, also where it meets the round tracks', () => {
    const step = 0.01;
    let last = route.at(plan.leave - 1);
    for (let angle = plan.leave - 1 + step; angle < end + 1; angle += step) {
      const point = route.at(angle);
      const moved = point.position.distanceTo(last.position);
      expect(moved / (step * TRACK_RADIUS)).toBeCloseTo(1, 1);
      expect(point.forward.dot(last.forward)).toBeGreaterThan(0.999);
      expect(point.normal.dot(last.normal)).toBeGreaterThan(0.998);
      expect(Math.abs(point.normal.dot(point.forward))).toBeLessThan(0.001);
      last = point;
    }
  });

  it('ends on the track of the next planet', () => {
    const { position } = route.at(end + 0.5);
    const there = circleAt(route.landed(end + 0.5)).position.add(route.offset);
    expect(position.distanceTo(there)).toBeLessThan(1e-9);
  });
});

it('nobody on the arriving train is also the first one waiting', () => {
  WORLDS.forEach((world, i) => {
    const next = WORLDS[(i + 1) % WORLDS.length] ?? world;
    expect(CREWS[world.id]).not.toContain(CREWS[next.id][0]);
  });
});
