import { describe, expect, it } from 'vitest';
import { bump } from '../../scripts/bump-version.mjs';
import { INSTRUMENTS } from '../../src/audio/instruments';
import { Seats } from '../../src/game/Seats';
import { SONGS } from '../../src/music/songs';
import { WAITING_SPOTS } from '../../src/scene/ground';
import { ALL_ANIMALS, CREWS, ROSTERS } from '../../src/world/animals';
import { nextSkin, PLAIN } from '../../src/world/skins';
import { WORLDS } from '../../src/world/worlds';

describe('animals', () => {
  it('are all different', () => {
    expect(ALL_ANIMALS).toHaveLength(44);
    expect(new Set(ALL_ANIMALS.map((animal) => animal.id)).size).toBe(44);
  });

  it('live in ten worlds, each with its own music', () => {
    expect(WORLDS).toHaveLength(10);
    expect(WORLDS.map((world) => world.id).sort()).toEqual(Object.keys(SONGS).sort());
    expect(Object.keys(ROSTERS).sort()).toEqual(Object.keys(SONGS).sort());
  });

  it.each(Object.entries(ROSTERS))(
    '%s has a complete band and a spot for everyone',
    (_, roster) => {
      expect(roster).toHaveLength(WAITING_SPOTS.length - 3);
      expect(new Set(roster.map((animal) => animal.role))).toEqual(
        new Set(['drums', 'bass', 'chords', 'lead', 'sparkle']),
      );
      expect(new Set(roster.map((animal) => animal.instrument)).size).toBe(roster.length);
      for (const { role, instrument } of roster) {
        expect(INSTRUMENTS[instrument].kind === 'drums').toBe(role === 'drums');
      }
    },
  );

  it.each(Object.entries(ROSTERS))('%s has one of each part at its stations', (world, roster) => {
    const crew = CREWS[world as keyof typeof CREWS];
    const roles = crew.map((id) => roster.find((animal) => animal.id === id)?.role);
    expect(roles).toEqual(['drums', 'chords', 'bass', 'lead', 'sparkle']);
  });

  it('come back in different clothes', () => {
    let skin = PLAIN;
    for (let i = 0; i < 50; i++) {
      const next = nextSkin(skin);
      expect(next).not.toEqual(skin);
      expect(next.color).not.toBe(skin.color);
      skin = next;
    }
  });
});

describe('Seats', () => {
  it('fills seats in order and reuses free ones', () => {
    const seats = new Seats(3);
    expect(['a', 'b', 'c'].map((id) => seats.board(id).seat)).toEqual([0, 1, 2]);
    seats.leave('b');
    expect(seats.board('d')).toEqual({ seat: 1, evicted: null });
  });

  it('swaps out the longest rider when full', () => {
    const seats = new Seats(2);
    seats.board('a');
    seats.board('b');
    expect(seats.board('c')).toEqual({ seat: 0, evicted: 'a' });
    expect(seats.board('d')).toEqual({ seat: 1, evicted: 'b' });
    expect(seats.riders).toEqual(['c', 'd']);
  });
});

describe('version bump', () => {
  it('raises the chosen part and resets the smaller ones', () => {
    expect(bump('1.4.9')).toBe('1.4.10');
    expect(bump('1.4.9', 'minor')).toBe('1.5.0');
    expect(bump('1.4.9', 'major')).toBe('2.0.0');
    expect(() => bump('1.4')).toThrow('not a version');
    expect(() => bump('1.4.0', 'huge')).toThrow('Unknown part');
  });
});
