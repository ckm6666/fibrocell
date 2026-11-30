(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FibroContracts = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SCHEMA_VERSION = '1.0';
  const MODULES = Object.freeze({
    culture_history: '培养历史',
    nutrient_response: '培养因子',
    apoptosis_signal: '营养撤除与凋亡',
  });
  const STATUSES = Object.freeze([
    'observed',
    'source_observed',
    'interpolated',
    'source_math_approximation',
    'unsupported',
  ]);
  const RUN_STATUSES = Object.freeze(['idle', 'running', 'paused', 'done', 'unsupported']);

  function fail(message) {
    throw new Error(String(message));
  }

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function clone(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }

  function stable(value) {
    if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
    if (isObject(value)) {
      return '{' + Object.keys(value).sort().map((key) => JSON.stringify(key) + ':' + stable(value[key])).join(',') + '}';
    }
    return JSON.stringify(value);
  }

  function fnv1a(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  function hashSpec(spec) {
    return fnv1a(stable(spec));
  }

  function specTime(spec) {
    if (spec.time && spec.time.elapsedDays !== undefined) return spec.time.elapsedDays;
    if (spec.time && spec.time.timeH !== undefined) return spec.time.timeH;
    return null;
  }

  function makeSpec(module, parts) {
    const source = parts || {};
    if (!MODULES[module]) fail('未知实验模块：' + module);
    return {
      schemaVersion: SCHEMA_VERSION,
      module,
      context: clone(source.context) || {},
      time: clone(source.time) || {},
      inputs: clone(source.inputs) || {},
      sourceVersion: String(source.sourceVersion || 'unknown'),
    };
  }

  function validateSpec(spec) {
    if (!isObject(spec) || spec.schemaVersion !== SCHEMA_VERSION) fail('实验 spec 版本无效');
    if (!MODULES[spec.module]) fail('实验 spec 模块无效：' + spec.module);
    if (!isObject(spec.context) || !isObject(spec.time) || !isObject(spec.inputs)) fail('实验 spec 结构无效');
    return true;
  }

  function makeResult(input) {
    if (!isObject(input)) fail('结果必须是对象');
    const status = input.status;
    if (!STATUSES.includes(status)) fail('结果状态无效：' + status);
    const reasons = Array.isArray(input.reasons) ? input.reasons.map(String) : [];
    const supported = status !== 'unsupported';
    if (supported && reasons.length) fail('受支持结果不应包含拒绝原因');
    if (!supported && !reasons.length) fail('unsupported 结果必须包含原因');
    if (!supported && input.value !== null) fail('unsupported 结果的 value 必须为 null');
    return {
      schemaVersion: SCHEMA_VERSION,
      status,
      resultType: String(input.resultType || status),
      value: input.value === undefined ? null : input.value,
      unit: input.unit === undefined ? null : input.unit,
      time: input.time === undefined ? null : input.time,
      condition: input.condition === undefined ? null : input.condition,
      source: clone(input.source) || {},
      reasons,
      limitations: Array.isArray(input.limitations) ? input.limitations.map(String) : [],
      canReplaceWetExperiment: false,
      details: clone(input.details) || {},
      provenance: {
        dataVersion: String((input.provenance && input.provenance.dataVersion) || 'unknown'),
        specHash: String((input.provenance && input.provenance.specHash) || ''),
      },
    };
  }

  function validateResult(result) {
    makeResult(result);
    return true;
  }

  function makeRunState(spec) {
    validateSpec(spec);
    return {
      schemaVersion: SCHEMA_VERSION,
      spec: clone(spec),
      status: 'idle',
      currentTime: specTime(spec),
      events: [],
      lastResult: null,
    };
  }

  function validateRunState(state) {
    if (!isObject(state) || state.schemaVersion !== SCHEMA_VERSION) fail('运行状态版本无效');
    validateSpec(state.spec);
    if (!RUN_STATUSES.includes(state.status)) fail('运行状态无效：' + state.status);
    if (state.currentTime !== null && typeof state.currentTime !== 'number') fail('currentTime 必须为数字或 null');
    if (!Array.isArray(state.events)) fail('events 必须是数组');
    if (state.lastResult !== null) validateResult(state.lastResult);
    return true;
  }

  function setRunStatus(state, status) {
    validateRunState(state);
    if (!RUN_STATUSES.includes(status)) fail('运行状态无效：' + status);
    state.status = status;
    return state;
  }

  function setCurrentTime(state, currentTime) {
    validateRunState(state);
    if (currentTime !== null && typeof currentTime !== 'number') fail('currentTime 必须为数字或 null');
    state.currentTime = currentTime;
    return state;
  }

  function setResult(state, result) {
    validateRunState(state);
    const normalized = makeResult(result);
    state.lastResult = normalized;
    state.status = normalized.status === 'unsupported' ? 'unsupported' : 'done';
    return state;
  }

  function recordEvent(state, event) {
    validateRunState(state);
    state.events.push(clone(event));
    return state;
  }

  function serializeSession(state, extra) {
    validateRunState(state);
    return {
      schemaVersion: SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
      module: state.spec.module,
      runState: clone(state),
      extra: clone(extra) || {},
    };
  }

  function parseSession(input) {
    const data = typeof input === 'string' ? JSON.parse(input) : input;
    if (!isObject(data) || data.schemaVersion !== SCHEMA_VERSION) fail('会话文件版本无效');
    if (!data.runState || data.runState.spec.module !== data.module) fail('会话模块与运行状态不一致');
    validateRunState(data.runState);
    return { runState: clone(data.runState), extra: clone(data.extra) || {} };
  }

  return {
    SCHEMA_VERSION,
    MODULES,
    STATUSES,
    RUN_STATUSES,
    makeSpec,
    makeResult,
    makeRunState,
    setRunStatus,
    setCurrentTime,
    setResult,
    recordEvent,
    serializeSession,
    parseSession,
    validateSpec,
    validateResult,
    validateRunState,
    hashSpec,
    stable,
  };
});
