# BodyMovement · 以身体为笔

**将身体动作变成唐卡矿物色与曼陀罗光绘的浏览器交互作品。**

MediaPipe Pose · Canvas 2D · Vanilla JavaScript · MIT

[在线体验](https://harpergo.github.io/BodyMovement/) · [项目仓库](https://github.com/HarperGo/BodyMovement)

[![Check](https://github.com/HarperGo/BodyMovement/actions/workflows/check.yml/badge.svg)](https://github.com/HarperGo/BodyMovement/actions/workflows/check.yml)

![BodyMovement 首页，程序轨迹预览](docs/home.jpg)

<details><summary>创作空间预览</summary>

![程序轨迹演示](docs/studio.jpg)

</details>

打开首页即可看到程序轨迹预览。点击「先看演示」无需摄像头；点击「用摄像头创作」，则用真实的双手与头部动作创作。演示轨迹由数学函数生成，不是真人录制或识别效果评测。

## 运行

无需安装依赖或构建。需要 Python 3：

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

打开 [localhost:8000](http://localhost:8000)。推荐使用较新的 Chrome 或 Edge；移动端提供响应式布局，实际摄像头支持取决于浏览器。

- **先看演示**：离线可用，首次打开也不下载姿态模型。
- **用摄像头创作**：允许摄像头访问，保持双手进入画面；膝部进入画面后才有节律反馈。首次加载模型需要网络。
- **暂停 / 继续**：冻结画面后可保存或清空。
- **保存画作**：下载不透明背景 PNG，只包含生成艺术，不包含摄像头画面或界面按钮。
- **结束创作**：停止摄像头与推理、释放模型、返回首页。
- **Escape**：结束创作。焦点不在按钮或输入控件上时，Space 可暂停，S 可保存。

摄像头模式应通过 localhost 或 HTTPS 运行。直接打开 HTML 文件的兼容性因浏览器而异，不作为推荐运行方式。

## 从动作到画面

```text
摄像头（本机处理）           程序演示（无需摄像头）
        │                            │
MediaPipe Pose：33 个关键点      参数化轨迹：模拟关键点
        └─────────────┬──────────────┘
              可见性与连续性过滤
                     │
     双手 / 鼻部轨迹 → 速度 → 色彩、线宽
     膝部纵向变化 → 节律启发式 → 画面反馈
                     │
             Canvas 2D · 六向对称
                     │
                  PNG 导出
```

| 设计 | 实现 |
| --- | --- |
| 唐卡风格色彩 | 金、朱砂红与深色背景；速度越快，笔触越红、越粗 |
| 曼陀罗结构 | 双手与头部轨迹围绕画面中心生成六个旋转副本 |
| 姿态连续性 | 按点过滤低可见性、非有限值、画面外坐标；遮挡、跳变或间隔过大后另起笔 |
| 有界渲染 | 每条轨迹最多 220 个点，按实际经过时间衰减，设备像素比上限为 2 |
| 摄像头生命周期 | 单一视频流；取消、失败、超时、断开或离开页面时释放轨道；旧会话结果隔离；等待在途推理结束后关闭模型 |
| 导出 | Canvas Blob → PNG，避免把视频内容混入作品 |

核心参数位于 `tibetan-config.js`，可以调整色谱、对称份数、轨迹长度、可见性阈值与膝部节律范围。

## 范围与限制

这是一个**舞蹈启发的交互艺术项目**。它调用预训练姿态模型，没有训练自己的模型，也不提供舞种分类、动作评分、物理重心测量或运动健康建议。

膝部节律只使用左右膝盖纵向坐标的窗口统计、带滞回的零交叉与采样率检查，作为视觉控制信号。镜头移动、遮挡及其他动作均可能影响结果；4–12 Hz 是实验参数范围，尚无真实舞者数据集上的准确率验证。当前不包含敦煌舞、音频映射或视频录制。

## 隐私与外部依赖

演示与绘画逻辑在本机运行，无账号、后端、数据统计或上传接口。摄像头模式仅请求视频，不请求麦克风。

仅在点击摄像头入口后，从 jsDelivr 下载固定版本 `@mediapipe/pose@0.5.1675469404` 的脚本、模型和 WASM。请求会连接该 CDN；应用不会将视频帧或关键点发送到服务器。网站离线可演示，摄像头模式的首次模型加载需要联网。

依赖及其许可证见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 测试

测试需要 Node.js 20+，不需要 `npm install`：

```bash
npm run check
npm test
```

21 项自动化检查覆盖姿态时间计算、遮挡恢复、轨迹上限、信号节律、帧率无关衰减，以及摄像头取消、拒绝、超时、推理中停止、旧会话隔离与资源释放。生命周期测试使用模拟摄像头和模型，不代表真人识别准确率。GitHub Actions 自动执行语法检查与测试。

浏览器验收状态见 [docs/VALIDATION.md](docs/VALIDATION.md)。

## 发布到 GitHub Pages

这是纯静态项目。上传到 GitHub 后，在仓库 **Settings → Pages → Build and deployment** 中选择 **Deploy from a branch**，设置分支为 `main`、目录为 `/ (root)`，保存即可。项目使用相对资源路径，可部署到项目子路径。

详细发布步骤见 [docs/PUBLISH.md](docs/PUBLISH.md)。当前公开部署为 [harpergo.github.io/BodyMovement](https://harpergo.github.io/BodyMovement/)。

## 文件结构

```text
index.html                 首页与创作空间
style.css                  桌面 / 手机布局
main.js                    UI、动态模型加载、摄像头会话与演示调度
visualizer.js              输入过滤、特征映射、绘制与 PNG 导出
tibetan-config.js          可调整的艺术与追踪参数
demo.js                    独立的程序演示输入
favicon.svg                原创矢量图标
tests/                     无外部依赖的回归测试
docs/                      预览图、验证记录与发布说明
.github/workflows/check.yml  自动检查
```

## License

原创代码以 [MIT License](LICENSE) 开源。MediaPipe 的许可证归其上游项目所有。
