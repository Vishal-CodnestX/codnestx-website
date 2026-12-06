import test from 'node:test';
import assert from 'node:assert/strict';
import { StoryTimeline, formatNumber } from './StoryTimeline.js';
import { stories, ERPStory, CRMStory, HRMSStory, AutomationStory } from './stories/index.js';

test('all stories cover fourteen seconds with six contiguous stages', () => {
  for (const story of stories) {
    const model = new StoryTimeline(story);
    story.scenes.forEach((scene, index) => {
      assert.equal(model.sceneAt(scene.start), index);
      assert.equal(model.sceneAt(scene.end - .001), index);
      assert.equal(model.progressAt(scene.start, index), 0);
      assert.equal(model.progressAt(scene.end, index), 1);
    });
    assert.equal(model.sceneAt(14), 5);
    assert.equal(model.sceneAt(-2), 0);
  }
});
test('ERP production reconciles precisely to the original order quantity', () => {
  const stock = ERPStory.scenes[1];
  const production = ERPStory.scenes[3];
  assert.equal(stock.required - stock.available, stock.shortfall);
  assert.equal(production.from + production.quantity, production.to);
  assert.equal(production.to, ERPStory.scenes[4].quantity);
  assert.equal(production.quantity, stock.shortfall);
});
test('quotation and won revenue preserve the same amount and Indian formatting', () => {
  assert.equal(CRMStory.scenes[3].value, CRMStory.scenes[5].value);
  assert.equal(formatNumber(245000, true), '₹2,45,000');
  assert.equal(formatNumber(185000, true), '₹1,85,000');
});
test('payroll is explicitly separated from the daily attendance narrative', () => {
  assert.match(HRMSStory.scenes[4].title, /Month-end/);
  assert.equal(HRMSStory.scenes[1].label, '09:58 AM');
  assert.equal(HRMSStory.scenes[0].profile, HRMSStory.scenes[1].profile);
});
test('extracted purchase-order details survive the structured order handoff', () => {
  const extracted = AutomationStory.scenes[2].fields.map(([,value]) => value);
  const structured = AutomationStory.scenes[3].fields.map(([,value]) => value);
  assert.deepEqual(extracted, structured);
});
test('timeline rejects gaps and inverted stages rather than silently skipping transactions', () => {
  const broken = structuredClone(ERPStory);
  broken.scenes[2].start = 4.5;
  assert.throws(() => new StoryTimeline(broken), /Non-contiguous/);
});
