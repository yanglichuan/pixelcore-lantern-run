# 提灯石岭 · Lantern Ridge

基于 [`xikhar/pixelcore`](https://github.com/xikhar/pixelcore) Agent Skill 与其零依赖 WebGL2 延迟光照像素引擎构建的横版像素平台动作小游戏。

全项目**无任何 Sprite Sheet / 外部贴图 / 外部音频文件**——每一帧画面均由程序化深度平面（Depth Planes）、表面法线（Forms）、材质（Materials）、实时 2D 延迟光照（Deferred Lighting）与动态生态（Life Kits）计算生成，并搭配零依赖 Web Audio 合成音效。

---

## 实机截图

### 1. 开场山岭（Opening View）
暮色深蓝夜空与圆月、远山大气雾、中景尖顶古镇与钟楼、随身提灯实时照亮石屋与石砖法线：

![Opening View](screenshots/opening.png)

### 2. 途中探索（Mid-Course Platforming）
奔跑时青色围巾随风飘动，沿途收集悬浮发光星火、拨开草丛、惊起石台山雀：

![Midgame Platforming](screenshots/midgame.png)

### 3. 点燃东侧灯塔（Beacon Finale）
抵达终点点燃灯塔圣火台，触发大范围暖金色圣光脉冲与庆典星火：

![Beacon Tower Lit](screenshots/beacon.png)

### 4. WebGL2 延迟光照调试视图（G-Buffer）
`pixelcore` 引擎在渲染管线中实时计算每个像素的法线与光照，而不是手绘阴影：

| 实时光照缓冲区 (`light`) | 表面法线缓冲区 (`normal`) |
| :---: | :---: |
| ![Light Pass](screenshots/opening_light.png) | ![Normal Pass](screenshots/opening_normal.png) |

---

## 核心特性

- **实时 WebGL2 2D 延迟光照**：主角随身提灯、8 颗星火碎片、悬吊感应灯笼与终点灯塔均为真实点光源，实时与石砖岩层法线交互，并自动吸附至 124 色暮色暖光调色板。
- **多层视差与大气雾**：`sky`（暮色夜空与圆月）→ `far`（远山剪影）→ `mid`（古镇钟楼暖窗）→ `play`（石桥阶梯与建筑）→ `fore`（前景暗色剪影）。
- **互动生态（Life Kits）**：共享风场驱动的摇曳草丛（走过会被拨开）、靠近自动点燃的悬吊铁艺灯笼、受惊飞起的山雀、光束漂浮微尘与着陆尘埃粒子。
- **零依赖 Web Audio 合成音效**：在 `sfx.js` 中使用 Web Audio API 实时合成跳跃、着陆、递增五声音阶收集铃音与点灯塔和弦。
- **内置自动驾驶演示**：支持 `?demo=1` 自动驾驶完整通关，便于回归测试与画面录制。

---

## 操作方式

| 按键 | 功能 |
| :--- | :--- |
| `A` / `D` 或 `←` / `→` | 左右移动 |
| `Space` / `W` / `↑` / `Z` | 跳跃 |
| `R` | 重新开始关卡 |
| `M` | 开关音效 |

---

## 本地启动与运行

无需 `npm install`、打包工具或外部 CDN，仅需任意静态 HTTP 服务（浏览器需支持 WebGL2）：

```bash
# 方式 1：使用 Python 内置静态服务器
python3 -m http.server 8324

# 方式 2：使用 Node（需安装 pixelcore skill 或任意静态服务如 npx serve）
npx serve -l 8324 .
```

启动后在浏览器访问：
- 手动游玩：`http://localhost:8324/`
- 自动驾驶演示：`http://localhost:8324/?demo=1`

---

## 项目结构

```text
pixelcore-lantern-run/
├── index.html          # 页面入口、像素画布与 HUD / 通关弹窗
├── main.js             # 游戏主逻辑（关卡烘焙、主角控制、动态光源、Life Kits、收集物）
├── sfx.js              # 零依赖 Web Audio 程序化音效合成器
├── brief.json          # 场景描述蓝图（平面、形状、材质、光源、调色板）
├── plan.json           # 由 pixelcore refkit.mjs 编译生成的结构化场景与碰撞蓝图
├── DECISIONS.md        # 画面规格与设计决策文档
├── engine/             # pixelcore 零依赖 WebGL2 + Web Audio 引擎模块（ES Modules）
└── screenshots/        # 实机与 G-buffer 光照截图
```

---

## 致谢

- 像素渲染引擎与 Agent Skill 方法论来自 [xikhar/pixelcore](https://github.com/xikhar/pixelcore)（MIT License）。
