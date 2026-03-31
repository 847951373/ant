# 图标生成指南

## 快速生成图标

### 方法1: 运行Python脚本生成 (推荐)

```bash
# 1. 安装依赖
pip install Pillow

# 2. 运行脚本
python generate-icons.py
```

### 方法2: 使用在线工具

访问以下网站生成图标:

1. **Flaticon** - https://www.flaticon.com/
   - 搜索: ant, home, colony, map, user 等
   - 下载 PNG 格式

2. **IconFont** - https://www.iconfont.cn/
   - 阿里巴巴图标库
   - 支持多色图标

3. **EmojiAll** - https://www.emojiall.com/
   - 获取高质量emoji图标

## 推荐图标

| 图标名称 | 推荐搜索关键词 | 尺寸 |
|---------|--------------|------|
| 首页 | home, ant | 81x81 |
| 蚁巢 | ant, colony, hill | 81x81 |
| 任务 | task, clipboard | 81x81 |
| 探索 | map, compass, explore | 81x81 |
| 我的 | user, profile | 81x81 |

## 颜色参考

- 主色: `#5d4037` (棕色)
- 强调色: `#ffb300` (金色)
- 背景色: `#3e2723` (深棕)
- 文字色: `#ffffff` (白色)

## 图标命名规范

```
assets/icons/
├── home.png          # 首页未选中
├── home-active.png   # 首页选中
├── colony.png        # 蚁巢未选中
├── colony-active.png # 蚁巢选中
├── mission.png       # 任务未选中
├── mission-active.png # 任务选中
├── map.png           # 探索未选中
├── map-active.png    # 探索选中
├── mine.png          # 我的未选中
└── mine-active.png   # 我的选中
```

## 临时解决方案

如果暂时没有图标，小程序会使用纯文字标签显示。
配置已更新为不强制要求图标。

---

生成图标后，将 PNG 文件放入 `assets/icons/` 目录即可。
