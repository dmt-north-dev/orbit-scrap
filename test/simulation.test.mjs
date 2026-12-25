import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SALVAGE_TYPES,
  SECTORS,
  UPGRADE_BRANCHES,
  ALL_UPGRADES,
  RELICS,
  ACHIEVEMENTS,
  getSectorConfig,
  getUpgradeCost,
  createInitialSave
} from '../src/data.js';

test('all sector configs have valid positive quotas and weights matching SALVAGE_TYPES', () => {
  for (let i = 1; i <= 10; i++) {
    const cfg = getSectorConfig(i);
    assert.ok(cfg.quota > 0, `sector ${i} quota must be > 0`);
    assert.ok(cfg.duration >= 90, `sector ${i} duration too short`);
    assert.ok(cfg.valueMult > 0, `sector ${i} valueMult must be > 0`);
    const weightKeys = Object.keys(cfg.weights);
    assert.ok(weightKeys.length >= 4);
    for (const k of weightKeys) {
      assert.ok(SALVAGE_TYPES[k], `unknown salvage type ${k} in sector ${i}`);
      assert.ok(cfg.weights[k] > 0);
    }
    if (i > 1) {
      assert.ok(cfg.quota > getSectorConfig(i - 1).quota, `quota should scale strictly at sector ${i}`);
    }
  }
});

test('all upgrades scale monotonically and return null at maxLevel', () => {
  assert.ok(ALL_UPGRADES.length >= 10);
  for (const up of ALL_UPGRADES) {
    let prevCredits = 0;
    for (let lvl = 0; lvl < up.maxLevel; lvl++) {
      const cost = getUpgradeCost(up.id, lvl);
      assert.ok(cost && cost.credits > prevCredits, `upgrade ${up.id} lvl ${lvl} must increase cost`);
      assert.ok(Number.isFinite(cost.credits) && Number.isFinite(cost.cores));
      assert.ok(typeof up.fmt(lvl) === 'string' && up.fmt(lvl).length > 0);
      prevCredits = cost.credits;
    }
    assert.equal(getUpgradeCost(up.id, up.maxLevel), null);
  }
});

test('relics, achievements, branches and initial save are well-formed', () => {
  assert.ok(SECTORS.length >= 5);
  assert.ok(UPGRADE_BRANCHES.length === 4);
  assert.ok(RELICS.length >= 12);
  assert.ok(ACHIEVEMENTS.length >= 10);
  const save = createInitialSave();
  assert.equal(save.unlockedSector, 1);
  assert.equal(save.settings.autoTractor, true);
});
