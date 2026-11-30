# 软件工程同学接手说明

当前目标是把已有数据、计算和三维展示整理成可维护的实验系统。运行说明见项目根目录 README；功能基线为平台 2.4.0。

## 首周任务

1. 完成构建、自动检查和本地启动，记录环境与失败项。
2. 梳理培养历史、培养因子、营养撤除三个模块，从输入、计算、来源到输出画出调用关系。
3. 与医学、算法负责人提出统一结果接口草案，保留原单位、背景和 unsupported 原因；暂不改动科研数值。
4. 提交一个可审查的修改，附运行步骤、检查结果及尚未验证的浏览器行为。

首周产物为运行记录、模块关系图、接口草案和一个可运行修改。

## 核心入口

| 模块 | 数据与证据 | 计算或查询 | 界面 |
| --- | --- | --- | --- |
| 表达与分类 | data.js、source-data根目录 | core.js | app.js |
| M1四状态 | model-data.js、source-data/cell-model | model-engine.js | model-workbench.js |
| 独立数据复核 | review-data.js、source-data/research-review | 已保存的分析结果 | model-review.js |
| 动力学识别边界 | identification-data.js及对应source-data | response-domain.js | identification-workbench.js |
| 科研图 | scientific-data.js、source-data/scientific-figures | 保存的统计结果与PCA投影 | scientific-figures.js |
| 培养历史 | culture-data.js、source-data/culture | culture-engine.js | culture-workbench.js |
| 培养因子 | nutrient-data.js、source-data/culture | nutrient-engine.js | nutrient-workbench.js |
| RNA状态 | rna-data.js、source-data/rna | rna-engine.js | rna-workbench.js |
| 凋亡图像信号 | apoptosis-data.js、source-data/apoptosis | apoptosis-engine.js | apoptosis-workbench.js |

表内JS均位于 `dist/assets/`。三维由 `cell3d.js` 负责；路由、挂载和部分通用交互由 `app.js` 负责。

## 结果接口原则

接口至少表达：请求条件、数据或模型版本、结果类型、数值、单位、来源、适用范围，以及不支持的原因。当前状态名包括 observed、source_observed、interpolated、source_math_approximation、unsupported；统一名称时保留各自科学含义。

观察值、来源内插值、经验近似和生物学预测分别标识。缺参数、单位或背景时保留 null，不默认补零，不生成未经验证的精度或置信度。

“运行、暂停、完成”是软件流程；“增殖、衰老、凋亡”是生物学状态。计时器推进，不自动证明细胞发生对应变化。

不同研究的温度、气体、营养、细胞改造和终点不能自动共用。不把 Caspase 图像信号或 WST-8 读数当作死亡比例，也不让 3D 动画暗示已校准的形态预测。

## 修改与协作

医学负责人确认研究问题、背景、指标含义与结论；算法负责人负责拟合、可识别性和留出验证；软件负责人负责结构、接口、流程、导出、设备测试与发布；三维负责人负责几何、交互和表现，并与模型接口协作。

每完成一个可运行部分就整合、检查和保存。先改源文件，再重建 `.output/public`，不直接编辑生成的内嵌页面。科研数值变化同时提交输入依据、方法和结果检查。

统一接口、实验记录恢复、模型驱动三维变化及经过时间留出的新预测模型仍是后续任务，不能作为已完成功能介绍。

运行现有工程不需要账号令牌。线上站点为当前账号私有；协作访问、Git托管及发布权限另外配置，备份不包含凭据。
