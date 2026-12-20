import test from 'node:test';
import assert from 'node:assert/strict';
import { createActionPolicy } from '../core/action-policy.js';
import { createPlanner } from '../core/planner.js';

test('action policy blocks destructive actions by default', () => {
  const policy = createActionPolicy({ capabilities: { allows: () => true } });
  const result = policy.inspect('delete_chat', { avatar: 'x', chatName: 'old' }, { allowDestructiveActions: false });
  assert.equal(result.allowed, false);
});

test('action policy rejects secret settings paths', () => {
  const policy = createActionPolicy({ capabilities: { allows: () => true } });
  const result = policy.inspect('set_setting', { scope: 'extensionSettings', path: 'provider.api_key', value: 'x' }, {});
  assert.equal(result.allowed, false);
});

test('planner creates, updates and completes an initiative', () => {
  let state = { plans: [] };
  const storage = {
    get: () => state,
    setPlans: plans => { state = { ...state, plans }; },
    addAudit: () => {}
  };
  const planner = createPlanner(storage);
  const item = planner.create({ title: 'Review a new chat', priority: 4 });
  assert.equal(planner.active().length, 1);
  planner.update(item.id, { status: 'in_progress' });
  assert.equal(planner.next().status, 'in_progress');
  planner.complete(item.id);
  assert.equal(planner.active().length, 0);
});
