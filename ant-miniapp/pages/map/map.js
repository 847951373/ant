// pages/map/map.js
const app = getApp();
const { formatNumber, randomInt } = require('../../utils/util');

Page({
  data: {
    // 当前区域
    currentArea: null,
    // 已发现区域
    discoveredAreas: [],
    // 可探索区域
    availableAreas: [],
    // 敌人信息
    enemies: [],
    // 资源点
    resourcePoints: [],
    // 探索进度
    explorationProgress: 0,
    // 事件
    currentEvent: null
  },

  onLoad() {
    this.loadMapData();
  },

  onShow() {
    this.loadMapData();
  },

  // 加载地图数据
  loadMapData() {
    const gameData = app.globalData.gameData;
    const engine = app.globalData.gameEngine;
    const config = engine.config;

    if (gameData) {
      const currentAreaId = gameData.exploration.currentArea;
      const discoveredIds = gameData.exploration.discoveredAreas;

      // 处理区域数据
      const areas = Object.values(config.areas);
      const discovered = areas.filter(a => discoveredIds.includes(a.id));
      const available = areas.filter(a => !discoveredIds.includes(a.id) && a.unlocked);

      this.setData({
        currentArea: config.areas[currentAreaId],
        discoveredAreas: discovered,
        availableAreas: available,
        enemies: this.generateEnemies(currentAreaId),
        resourcePoints: this.generateResourcePoints(currentAreaId)
      });
    }
  },

  // 生成区域敌人
  generateEnemies(areaId) {
    const area = app.globalData.gameEngine.config.areas[areaId];
    if (!area || !area.dangers || area.dangers.length === 0) return [];

    return area.dangers.map(dangerId => {
      const enemy = app.globalData.gameEngine.config.enemies[dangerId];
      return {
        id: dangerId,
        ...enemy,
        level: area.level
      };
    });
  },

  // 生成资源点
  generateResourcePoints(areaId) {
    const area = app.globalData.gameEngine.config.areas[areaId];
    if (!area) return [];

    return Object.entries(area.resources).map(([type, amount]) => ({
      type,
      amount,
      icon: this.getResourceIcon(type),
      name: this.getResourceName(type)
    }));
  },

  getResourceIcon(type) {
    const icons = { food: '🍖', materials: '🪵', energy: '⚡', pheromones: '🌫️', royalJelly: '👑' };
    return icons[type] || '📦';
  },

  getResourceName(type) {
    const names = { food: '食物', materials: '材料', energy: '能量', pheromones: '信息素', royalJelly: '蜂王浆' };
    return names[type] || type;
  },

  // 探索区域
  onExploreArea(e) {
    const areaId = e.currentTarget.dataset.areaid;
    const result = app.globalData.gameEngine.exploreArea(areaId);

    if (result.success) {
      app.showToast(result.message, 'success');
      app.vibrate('short');
      
      // 显示发现的区域信息
      wx.showModal({
        title: '🎉 发现新区域',
        content: `${result.area.name}\n\n${result.area.description}\n\n安全度: ${result.area.safety}%\n可容纳: ${result.area.capacity}只蚂蚁`,
        showCancel: false,
        confirmText: '进入探索'
      });

      this.loadMapData();
    } else {
      app.showToast(result.message, 'none');
    }
  },

  // 进入已探索区域
  onEnterArea(e) {
    const areaId = e.currentTarget.dataset.areaid;
    app.globalData.gameData.exploration.currentArea = areaId;
    this.loadMapData();
    app.showToast(`进入 ${app.globalData.gameEngine.config.areas[areaId].name}`, 'success');
  },

  // 采集资源
  onCollect(e) {
    const resourceType = e.currentTarget.dataset.type;
    const areaId = app.globalData.gameData.exploration.currentArea;
    const result = app.globalData.gameEngine.collectResource(areaId, resourceType);

    if (result.success) {
      app.showToast(`+${result.amount} ${this.getResourceName(resourceType)}`, 'success');
      app.vibrate('short');
      this.loadMapData();
    } else {
      app.showToast(result.message, 'none');
    }
  },

  // 遭遇战斗
  onEncounterEnemy(e) {
    const enemyId = e.currentTarget.dataset.enemyid;
    const enemy = app.globalData.gameEngine.config.enemies[enemyId];

    wx.showModal({
      title: `⚔️ 遭遇 ${enemy.name}`,
      content: `危险等级: ${enemy.power}\nHP: ${enemy.hp}\n攻击力: ${enemy.attack}\n\n是否战斗?`,
      confirmText: '战斗',
      cancelText: '逃跑',
      success: (res) => {
        if (res.confirm) {
          this.startBattle(enemyId);
        } else {
          // 逃跑
          if (Math.random() > 0.5) {
            app.showToast('逃跑成功！', 'none');
          } else {
            app.showToast('逃跑失败！', 'none');
            // 受到伤害
            app.globalData.gameData.resources.food = Math.max(0, app.globalData.gameData.resources.food - 10);
          }
        }
      }
    });
  },

  // 开始战斗
  startBattle(enemyId) {
    const colony = app.globalData.gameData.colony;
    const troops = {
      soldiers: Math.min(colony.ants.soldiers, 5),
      workers: Math.min(colony.ants.workers, 10)
    };

    if (troops.soldiers < 1) {
      app.showToast('没有可用兵力', 'none');
      return;
    }

    const result = app.globalData.gameEngine.battle(enemyId, troops);

    if (result.result === 'victory') {
      let msg = `击败敌人！获得奖励:\n`;
      if (result.reward.food) msg += `食物 +${result.reward.food}\n`;
      if (result.reward.materials) msg += `材料 +${result.reward.materials}`;

      wx.showModal({
        title: '🎉 战斗胜利',
        content: msg,
        showCancel: false,
        confirmText: '收下奖励'
      });
    } else {
      wx.showModal({
        title: '💀 战斗失败',
        content: `损失 ${result.casualties} 只蚂蚁`,
        showCancel: false,
        confirmText: '知道了'
      });
    }

    this.loadMapData();
  },

  // 随机事件
  triggerRandomEvent() {
    const events = [
      { type: 'food', name: '🍖 发现食物', desc: '发现了遗留的食物残渣', effect: { food: 20 } },
      { type: 'materials', name: '🪵 找到材料', desc: '发现了有用的建筑材料', effect: { materials: 15 } },
      { type: 'ant', name: '🐜 发现游荡蚂蚁', desc: '有蚂蚁想加入你的蚁群', effect: { workers: 2 } },
      { type: 'danger', name: '⚠️ 遭遇危险', desc: '遇到了其他蚁群', effect: { food: -10 } }
    ];

    const event = events[Math.floor(Math.random() * events.length)];
    
    wx.showModal({
      title: event.name,
      content: event.desc,
      showCancel: false,
      confirmText: '确定'
    });

    // 应用效果
    const resources = app.globalData.gameData.resources;
    for (const [key, value] of Object.entries(event.effect)) {
      if (key === 'workers') {
        app.globalData.gameData.colony.ants.workers += value;
        app.globalData.gameData.colony.population += value;
      } else if (resources[key] !== undefined) {
        resources[key] = Math.max(0, resources[key] + value);
      }
    }

    this.loadMapData();
  }
});
