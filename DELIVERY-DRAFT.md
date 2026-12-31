《夜市上线评审》商业化上线项目试玩评审专家包已交付：仓库 <REPO_URL>，commit <COMMIT>（v0.1/v0.2/v0.3 三 tag，须完整克隆验收）。

交付结构：game/ 为原创小店经营游戏，PlayCanvas v2.25.0 离线入口（game/index.html，零外部请求）即录制入口，60Hz 确定性 sim，商城/内购模拟（宝石扩容与装饰）、广告埋点（ad_impression/click/reward 漏斗事件）、新手引导三步锁流、留存循环（每日目标、回流礼包、连单 streak）与经济数值表（docs/economy.md）全部真实接入状态机，三画像（新手/付费/回流）开局存档驱动不同状态。traces/ 为 15 局录制（每版 5 局，WebM 960×540 + 毫秒级 JSONL 统一时钟），盈利/亏损/保本/高分/边界五类经营终局每版全覆盖，含关键帧与 manifest；策略 agent 与键盘 agent 均如实标注，非真人。review/ 为逐版逐场景评分矩阵、三画像试玩评价、商业化专项（留存钩子、付费点时机与回本、广告时机×收益×打扰度）、跨版本平衡分析与 4 个结构化 Bug（套餐双折扣、队首耐心不衰减、补货超容量、广告奖励堆叠，均含 commit、复现与修复版本）。

验收：npm ci && npm run verify:traces，实测 PASS（121 项 + Bug 双断言 8/8，exit 0）；视频帧-JSONL 时钟漂移最大 200ms（门禁 ≤200ms，视觉标记解码实测），单局 2.28–2.76MiB。README 含数据 Schema 与复现命令，LICENSES.md 列明来源与授权（原创 MIT，授权覆盖 AI 训练/评测/改写/再分发；PlayCanvas MIT、Playwright Apache-2.0 附哈希），无真实生产数据、凭证或隐私，商业化均为模拟。 可供量：本单 1 套，后续每月 3–4 套同规格评审包。含 2 轮缺陷修订。
