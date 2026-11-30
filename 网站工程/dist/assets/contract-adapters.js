(function (root, factory) {
  const contracts = root.FibroContracts || (typeof module === 'object' && module.exports ? require('./contracts.js') : null);
  const api = factory(contracts);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FibroContractAdapters = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Contracts) {
  'use strict';

  if (!Contracts) throw new Error('FibroContracts 未加载');

  const G = typeof globalThis !== 'undefined' ? globalThis : {};
  const LIMITATIONS = Object.freeze({
    culture_history: [
      'PDL 是累计群体倍增，不是当前活细胞数；仅一条代表性传代记录；没有配对存活、凋亡或 RNA 数据；改变培养条件后的响应未知。',
    ],
    nutrient_response: [
      'WST-8 相关检测读数不是存活率、活细胞数或凋亡率；仅表 2 的 48 h 条件；系数没有不确定性或独立验证。',
    ],
    apoptosis_signal: [
      'Caspase-3/7 图像面积信号不是死亡细胞比例或存活率；仅 17 个原观测时点；VEC/MYC-ERT2 背景；与 PDL/RNA 轨迹不联动。',
    ],
  });

  function fail(message) {
    throw new Error(String(message));
  }

  function dataVersion(data) {
    const parts = [];
    if (data && data.version) parts.push(String(data.version));
    if (data && data.source && data.source.sha256) parts.push(String(data.source.sha256).slice(0, 12));
    if (data && data.source && data.source.plan_sha256) parts.push(String(data.source.plan_sha256).slice(0, 12));
    return parts.length ? parts.join(':') : 'unknown';
  }

  function sourceOf(data, extra) {
    const source = data && data.source ? data.source : {};
    return Object.assign({
      doi: source.doi || null,
      sheet: source.sheet || null,
      url: source.url || null,
    }, extra || {});
  }

  function culture(request, data, engine) {
    const D = data || (G.FibroCultureData && G.FibroCultureData.growth);
    const E = engine || G.FibroCultureEngine;
    if (!D || !E) fail('培养历史数据或引擎未加载');
    const raw = E.evaluate(request, D);
    const spec = Contracts.makeSpec('culture_history', {
      context: {
        medium: request.medium,
        temperature_c: request.temperature_c,
        co2_percent: request.co2_percent,
        o2_percent: request.o2_percent,
        fbs_percent: request.fbs_percent,
        ph: request.ph,
      },
      time: { elapsedDays: request.elapsed_days },
      inputs: {},
      sourceVersion: dataVersion(D),
    });
    const supported = raw.status !== 'unsupported';
    const result = Contracts.makeResult({
      status: raw.status,
      resultType: supported ? raw.result_type : 'unsupported',
      value: supported ? raw.pdl : null,
      unit: supported ? 'PDL' : null,
      time: request.elapsed_days,
      condition: null,
      source: sourceOf(D, { experiment: D.source && D.source.experiment_label }),
      reasons: raw.reasons || [],
      limitations: LIMITATIONS.culture_history,
      details: {
        sourceDay: supported ? raw.source_day : null,
        intervalNetPdlPerDay: supported ? raw.interval_net_pdl_per_day : null,
        intervalStartDay: supported ? raw.interval_start_day : null,
        intervalEndDay: supported ? raw.interval_end_day : null,
        sourceRow: supported ? raw.source_row : null,
        liveCellCount: null,
        apoptosisFraction: null,
      },
      provenance: { dataVersion: dataVersion(D), specHash: Contracts.hashSpec(spec) },
    });
    return { spec, result };
  }

  function nutrient(request, data, engine) {
    const D = data || G.FibroNutrientData;
    const E = engine || G.FibroNutrientEngine;
    if (!D || !E) fail('培养因子数据或引擎未加载');
    const raw = E.evaluate(request, D);
    const spec = Contracts.makeSpec('nutrient_response', {
      context: { mode: request.context },
      time: { timeH: request.time_h },
      inputs: {
        factors: request.factors,
        extraStimulus: request.extra_stimulus,
      },
      sourceVersion: dataVersion(D),
    });
    const supported = raw.status !== 'unsupported';
    const result = Contracts.makeResult({
      status: raw.status,
      resultType: supported ? raw.result_type : 'unsupported',
      value: supported ? raw.response : null,
      unit: supported ? raw.unit : null,
      time: request.time_h,
      condition: null,
      source: sourceOf(D, { table: 'Table 2' }),
      reasons: raw.reasons || [],
      limitations: LIMITATIONS.nutrient_response,
      details: {
        sourceRuns: supported ? raw.source_runs : [],
        sourceValues: supported ? raw.source_values : [],
        sourceMean: supported ? raw.source_mean : null,
        survivalFraction: null,
        apoptosisFraction: null,
        independentlyValidated: false,
        qualification: supported ? raw.qualification : null,
      },
      provenance: { dataVersion: dataVersion(D), specHash: Contracts.hashSpec(spec) },
    });
    return { spec, result };
  }

  function apoptosis(request, data, engine) {
    const D = data || G.FibroApoptosisData;
    const E = engine || G.FibroApoptosisAssay;
    if (!D || !E) fail('凋亡数据或引擎未加载');
    const raw = E.query(request, D);
    const spec = Contracts.makeSpec('apoptosis_signal', {
      context: {
        assayContext: request.context,
        background: request.background,
        medium: request.medium,
      },
      time: { timeH: request.time_h },
      inputs: { kind: request.kind },
      sourceVersion: dataVersion(D),
    });
    const supported = raw.status !== 'unsupported';
    const result = Contracts.makeResult({
      status: raw.status,
      resultType: supported ? raw.result_type : 'unsupported',
      value: supported ? raw.activity_source_value : null,
      unit: supported ? 'Caspase-3/7 来源值（图像面积比）' : null,
      time: supported ? raw.time_h : request.time_h,
      condition: supported ? raw.source_label : null,
      source: sourceOf(D, { figure: '1E', planSha256: D.source && D.source.plan_sha256 }),
      reasons: raw.reasons || [],
      limitations: LIMITATIONS.apoptosis_signal,
      details: {
        sourceSd: supported ? raw.source_sd : null,
        nSourceColumns: supported ? raw.n_source_columns : null,
        observations: supported ? raw.observations : [],
        survivalFraction: null,
        apoptosisCellFraction: null,
        deathHazardPerHour: null,
      },
      provenance: { dataVersion: dataVersion(D), specHash: Contracts.hashSpec(spec) },
    });
    return { spec, result };
  }

  function evaluate(module, request, data, engine) {
    if (module === 'culture_history') return culture(request, data, engine);
    if (module === 'nutrient_response') return nutrient(request, data, engine);
    if (module === 'apoptosis_signal') return apoptosis(request, data, engine);
    fail('未知实验模块：' + module);
  }

  return { culture, nutrient, apoptosis, evaluate, dataVersion, LIMITATIONS };
});
