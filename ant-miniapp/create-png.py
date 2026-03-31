{
  "pages": [
    "pages/home/home",
    "pages/colony/colony",
    "pages/mission/mission",
    "pages/map/map",
    "pages/mine/mine",
    "pages/anthology/anthology"
  ],
  "window": {
    "navigationBarBackgroundColor": "#5d4037",
    "navigationBarTitleText": "🐜 蚂蚁世界",
    "navigationBarTextStyle": "white",
    "backgroundColor": "#3e2723",
    "backgroundTextStyle": "dark"
  },
  "tabBar": {
    "color": "#8d6e63",
    "selectedColor": "#ffb300",
    "backgroundColor": "#4e342e",
    "borderStyle": "black",
    "list": [
      {
        "pagePath": "pages/home/home",
        "text": "首页",
        "iconPath": "assets/icons/home.png",
        "selectedIconPath": "assets/icons/home-active.png"
      },
      {
        "pagePath": "pages/colony/colony",
        "text": "蚁巢",
        "iconPath": "assets/icons/colony.png",
        "selectedIconPath": "assets/icons/colony-active.png"
      },
      {
        "pagePath": "pages/mission/mission",
        "text": "任务",
        "iconPath": "assets/icons/mission.png",
        "selectedIconPath": "assets/icons/mission-active.png"
      },
      {
        "pagePath": "pages/map/map",
        "text": "探索",
        "iconPath": "assets/icons/map.png",
        "selectedIconPath": "assets/icons/map-active.png"
      },
      {
        "pagePath": "pages/mine/mine",
        "text": "我的",
        "iconPath": "assets/icons/mine.png",
        "selectedIconPath": "assets/icons/mine-active.png"
      }
    ]
  },
  "permission": {
    "scope.userLocation": {
      "desc": "你的位置信息将用于探索新区域"
    }
  },
  "requiredBackgroundModes": ["audio"],
  "networkTimeout": {
    "request": 10000,
    "downloadFile": 10000
  },
  "style": "v2",
  "sitemapLocation": "sitemap.json",
  "lazyCodeLoading": "requiredComponents"
}
