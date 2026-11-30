# 纤胞智演 FibroCell AI

当前平台版本为 **2.4.0**，文档更新于 **2026-11-30**。这是面向肺纤维化研究的虚拟细胞原型，包含三维结构示意、公开实验数据分析、观测回放和受限的计算模块。关键目标细胞动力学参数与初值尚未识别，当前不能替代湿实验。

线上地址：https://fibrocell-lab-2026.thankfultetra4.chatgpt.site/

## 本地启动

需要 Python 3 与 Node.js。当前检查环境为 Python 3.12.14、Node.js 24.22.3、npm 11.19.1。网站依赖的 Three.js 已随源码提供，运行现有网站不需要安装 npm 包，也不需要安装科研分析 Python 包。

在本目录执行：

```sh
npm run build
npm run check
python -m http.server 8000 --directory dist
```

浏览器打开 http://localhost:8000 。最后一个命令是持续运行的本地静态服务器；结束时按 Ctrl+C。如果机器的 Python 命令为 `python3`，构建命令也可直接使用 `python3 scripts/build_self_contained.py`。

`dist/` 是可编辑网站源码，`.output/public/` 是构建生成的发布目录。修改页面、样式、脚本或资源后，需要重新构建并检查。打包发布时使用 `.openai/hosting.json` 所指的 `.output/public`。

生成的 `.output/public/index.html` 可直接打开，展示所需 CSS、脚本、图片、科研图与非 ZIP 导出已经内嵌。大型 ZIP 下载仍链接线上站点；本地完整资料位于 `dist/downloads/`。开发和本地下载检查建议使用上面的 `dist` 静态服务器。

## 已实现的模块

| 页面或模块 | 已实现内容 | 主要限制 |
| --- | --- | --- |
| 三维细胞 | 几何结构、旋转、剖切、结构聚焦、截图与备用图 | 未经过显微定量标定，不是形态或细胞器活动预测 |
| TGF-β 公开实验与科研图 | GSE97829 六样本分析，火山图、PCA、热图及五基因图 | 10 ng/mL、24 h观测；不能外推任意剂量和时间 |
| 数据判别 | 五基因小样本逻辑回归演示及留出结果 | 无临床或独立研究诊断验证 |
| 模型与证据 | M1四状态方程、来源审查、可识别性与响应范围检查 | 9项参数和4个初值仍为null；人为软件检查参数不是细胞参数 |
| 培养历史 | 32个有效PDL观测及来源内插值 | 累积PDL不是当前活细胞数；条件改变后的响应未知 |
| 培养因子 | 46条配方记录及附条件48 h二次经验近似 | WST-8相关读数不是存活率；组合范围限制保留 |
| RNA状态 | GSE262856六样本、11基因、66条逐样本观测 | GEO 5% FBS与论文通用10% FBS差异未核实，不与PDL逐日联动 |
| 营养撤除与凋亡信号 | 六组合、17个原时点、306条Caspase-3/7读出 | VEC与MYC-ERT2均经过载体和4-OHT处理；面积信号不是死亡细胞比例 |

各模块保持来源背景与测量单位。不能把不同研究拼成同一个细胞的生命周期，也不能将 RNA、蛋白、代谢读数和细胞数量直接互换。

## 工程组织

- `dist/index.html`、`dist/assets/styles.css`：页面、导航和样式。
- `dist/assets/cell3d.js`：三维结构与交互。
- `dist/assets/*-engine.js`、`response-domain.js`、`core.js`：计算、查询与适用范围检查。
- `dist/assets/*-data.js`、`data.js`：已审查的浏览器数据快照。
- `dist/assets/*-workbench.js`、`app.js`：界面绑定、实验操作与导出。
- `source-data/`：模型定义、参数状态、证据、分析计划、来源和交付哈希。
- `dist/figures/`、`dist/downloads/`：图件及公开数据分析资料。
- `scripts/build_self_contained.py`：发布构建；`scripts/check-*.cjs`：既有自动检查。
- `.openai/hosting.json`：现有站点身份和发布目录；访问权限由站点服务控制。

## 研究材料与复算

完整备份另外包含 `研究材料/`，保存各阶段原始公开输入、分析脚本、结果、科研图和来源记录。网站下载 ZIP 也保留相应阶段快照；小型 RNA、凋亡源码 ZIP 通过下载脚本获取完整输入，完整备份已保存原始文件。

研究复算的 Python 依赖与网站构建依赖不同。尤其 PyDESeq2 转录组分析使用独立环境，不将它的版本与其他阶段混成一个未经验证的环境。应分别阅读备份根目录的环境记录与阶段 requirements。

`scripts/sync_*.py` 是原工作区成果同步工具，部分包含 `/workspace/deliverables` 和桌面的绝对路径。网站运行、构建和检查不需要执行这些工具。换机器后需要先配置路径，再同步新的研究结果。

## 交接与检查状态

先读 [软件工程交接](docs/HANDOFF.md) 和 [模型能力状态](docs/MODEL_STATUS.md)。前期说明见 [历史记录](docs/HISTORY.md)，其中版本号和页面结构不代表当前状态。

自动检查覆盖原值、范围拒绝、模型数值求解、来源哈希、界面数据绑定、三维几何、导出和自包含发布。完整浏览器实际交互、WebGL 显示与手机适配验收仍未完成；自动检查不替代这些验收。

本次归档更新工程说明和交接资料，保留现有模型方程、参数状态和科学结果。
