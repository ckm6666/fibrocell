'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const R = path.resolve(__dirname, '..');
const C = require('../dist/assets/contracts.js');
const A = require('../dist/assets/contract-adapters.js');
const CE = require('../dist/assets/culture-engine.js');
const NE = require('../dist/assets/nutrient-engine.js');
const AE = require('../dist/assets/apoptosis-engine.js');

const growth = JSON.parse(fs.readFileSync(path.join(R, 'source-data/culture/growth.json'), 'utf8'));
const nutrient = JSON.parse(fs.readFileSync(path.join(R, 'source-data/culture/nutrient.json'), 'utf8'));
const assay = JSON.parse(fs.readFileSync(path.join(R, 'source-data/apoptosis/assay.json'), 'utf8'));

const cultureDefaults = {
  temperature_c: 37,
  co2_percent: 5,
  o2_percent: 5,
  fbs_percent: 10,
  medium: 'DMEM_21885108',
  ph: null,
  elapsed_days: 0,
};
const nutrientDefaults = {
  context: 'Table2_source_only',
  time_h: 48,
  extra_stimulus: 'none',
  factors: { EGF: 5, IGF1: 5, IGF2: 5, ITS: 2.5, PDGFCC: 5 },
};
const apoptosisBase = {
  kind: 'observed_assay',
  context: 'MYC_paper_Fig1E',
  background: 'MYC',
  medium: 'GLN_MINUS',
  time_h: 0,
};

let cultureChecked = 0;
for (const point of growth.points) {
  const request = { ...cultureDefaults, elapsed_days: point.source_day - 1 };
  const raw = CE.evaluate(request, growth);
  const adapted = A.culture(request, growth, CE);
  assert.equal(adapted.spec.module, 'culture_history');
  assert.equal(adapted.result.status, 'observed');
  assert.equal(adapted.result.value, raw.pdl);
  assert.equal(adapted.result.value, point.pdl);
  assert.equal(adapted.result.unit, 'PDL');
  assert.equal(adapted.result.canReplaceWetExperiment, false);
  assert.equal(adapted.result.provenance.specHash.length, 8);
  cultureChecked++;
}

const cultureMid = { ...cultureDefaults, elapsed_days: 0.5 };
const cultureMidRaw = CE.evaluate(cultureMid, growth);
const cultureMidAdapted = A.culture(cultureMid, growth, CE);
assert.equal(cultureMidAdapted.result.status, 'interpolated');
assert.equal(cultureMidAdapted.result.value, cultureMidRaw.pdl);
assert.equal(cultureMidAdapted.result.details.intervalNetPdlPerDay, cultureMidRaw.interval_net_pdl_per_day);
cultureChecked++;

const cultureUnsupported = A.culture({ ...cultureDefaults, temperature_c: 40 }, growth, CE);
assert.equal(cultureUnsupported.result.status, 'unsupported');
assert.equal(cultureUnsupported.result.value, null);
assert(cultureUnsupported.result.reasons.length > 0);
assert.equal(cultureUnsupported.result.details.liveCellCount, null);
assert.equal(cultureUnsupported.result.details.apoptosisFraction, null);
cultureChecked++;

let nutrientChecked = 0;
for (const row of nutrient.rows) {
  const request = { ...nutrientDefaults, factors: row.factors };
  const raw = NE.evaluate(request, nutrient);
  const adapted = A.nutrient(request, nutrient, NE);
  assert.equal(adapted.spec.module, 'nutrient_response');
  assert.equal(adapted.result.status, 'source_observed');
  assert.equal(adapted.result.value, raw.response);
  assert.equal(adapted.result.details.survivalFraction, null);
  assert.equal(adapted.result.details.apoptosisFraction, null);
  assert.equal(adapted.result.canReplaceWetExperiment, false);
  nutrientChecked++;
}

const nutrientInterior = { ...nutrientDefaults, factors: { EGF: 6, IGF1: 5, IGF2: 5, ITS: 3, PDGFCC: 5 } };
const nutrientInteriorRaw = NE.evaluate(nutrientInterior, nutrient);
const nutrientInteriorAdapted = A.nutrient(nutrientInterior, nutrient, NE);
assert.equal(nutrientInteriorAdapted.result.status, 'source_math_approximation');
assert.equal(nutrientInteriorAdapted.result.value, nutrientInteriorRaw.response);
assert.equal(nutrientInteriorAdapted.result.details.sourceMean, null);
nutrientChecked++;

const nutrientUnsupported = A.nutrient({ ...nutrientDefaults, time_h: 24 }, nutrient, NE);
assert.equal(nutrientUnsupported.result.status, 'unsupported');
assert.equal(nutrientUnsupported.result.value, null);
assert(nutrientUnsupported.result.reasons.length > 0);
nutrientChecked++;

let apoptosisChecked = 0;
for (const condition of assay.conditions) {
  for (const time of assay.times_h) {
    const request = { ...apoptosisBase, background: condition.background, medium: condition.medium, time_h: time };
    const raw = AE.query(request, assay);
    const adapted = A.apoptosis(request, assay, AE);
    assert.equal(adapted.spec.module, 'apoptosis_signal');
    assert.equal(adapted.result.status, 'source_observed');
    assert.equal(adapted.result.value, raw.activity_source_value);
    assert.equal(adapted.result.condition, condition.source_label);
    assert.equal(adapted.result.details.observations.length, 3);
    assert.equal(adapted.result.details.survivalFraction, null);
    assert.equal(adapted.result.details.apoptosisCellFraction, null);
    assert.equal(adapted.result.canReplaceWetExperiment, false);
    apoptosisChecked++;
  }
}

const apoptosisUnsupported = A.apoptosis({ ...apoptosisBase, time_h: 1.5 }, assay, AE);
assert.equal(apoptosisUnsupported.result.status, 'unsupported');
assert.equal(apoptosisUnsupported.result.value, null);
assert(apoptosisUnsupported.result.reasons.length > 0);
apoptosisChecked++;

const state = C.makeRunState(cultureMidAdapted.spec);
C.setCurrentTime(state, 0.5);
C.recordEvent(state, { type: 'evaluate', at: 0.5 });
C.setResult(state, cultureMidAdapted.result);
assert.equal(state.status, 'done');
const session = C.serializeSession(state, { conditions: cultureDefaults });
const restored = C.parseSession(JSON.stringify(session));
assert.equal(restored.runState.spec.module, 'culture_history');
assert.equal(restored.runState.status, 'done');
assert.equal(restored.runState.currentTime, 0.5);
assert.equal(restored.runState.events.length, 1);
assert.equal(restored.runState.lastResult.value, cultureMidAdapted.result.value);
assert.deepEqual(restored.extra.conditions, cultureDefaults);

assert.throws(() => C.parseSession('{}'), /会话文件版本无效/);
assert.throws(() => C.makeResult({ status: 'bogus', reasons: [] }), /结果状态无效/);
assert.throws(() => C.makeResult({ status: 'unsupported', value: 1, reasons: ['x'] }), /value 必须为 null/);
assert.throws(() => C.makeResult({ status: 'unsupported', value: null, reasons: [] }), /必须包含原因/);
assert.throws(() => C.makeResult({ status: 'observed', value: 1, reasons: ['x'] }), /不应包含拒绝原因/);

console.log(JSON.stringify({
  contract_schema: C.SCHEMA_VERSION,
  culture_requests_checked: cultureChecked,
  nutrient_requests_checked: nutrientChecked,
  apoptosis_requests_checked: apoptosisChecked,
  statuses: C.STATUSES,
  session_roundtrip: 'passed',
  invalid_status_rejected: true,
  scientific_values_unchanged: true,
}, null, 2));
