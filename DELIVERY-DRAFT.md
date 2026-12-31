《夜市上线评审》商业化上线项目试玩评审专家包已交付：仓库 <REPO_URL>，commit <COMMIT>（v0.1/v0.2/v0.3 三 tag；Bug 双断言需跨 tag 检出，请完整克隆，勿浅克隆或下 ZIP）。

game/ 原创小店经营，PlayCanvas v2.25.0 离线入口即录制入口，60Hz 确定性 sim，商城/内购模拟、广告埋点漏斗、新手引导锁流、留存循环与经济数值表（docs/economy.md）真实接入状态机，三画像开局驱动不同状态。traces/ 15 局（每版 5 局，WebM 960×540 + 毫秒 JSONL），盈利/亏损/保本/高分/边界五类经营终局按实际终局每版全覆盖（manifest 如实标注目标与实际偏差），含 60 张关键帧与 manifest；视频帧、输入操作、状态与商业化事件日志三要素统一时钟对齐；策略 agent 与键盘 agent 均如实标注，非真人。docs/ 设计草案/经济数值/CHANGELOG，logs/alignment-check.json 对齐证据；review/ 为逐版评分矩阵、三画像评价、商业化专项（留存/付费点/广告时机×收益×打扰度）、平衡分析与 4 个结构化 Bug（含 commit、复现与修复版本）。

验收：npm ci && npm test && npm run verify:traces，实测 npm test 14/14、verify 共 144 项 PASS（136 项轨迹/结构校验 + Bug 双断言 8/8），exit 0；视频帧-JSONL 时钟漂移最大 150ms（门禁 ≤200ms，视觉标记解码实测），单局 2.28–2.76MiB。README 含 Schema 与复现命令；LICENSES.md 列明授权（原创 MIT 覆盖 AI 训练/评测/改写/再分发；PlayCanvas MIT 附哈希、Playwright Apache-2.0 锁文件锁定；运行环境与浏览器依赖按实申报），无真实数据/凭证/隐私，商业化均为模拟。可供量：本单 1 套，后续每月 3–4 套同规格评审包。含 2 轮缺陷修订。
