// pages/home/home.js
const app = getApp();
const { formatNumber, formatGameTime, getResourceIcon, getAntIcon, getSeasonIcon } = require('../../utils/util');

Page({
  data: {
    // 玩家信息
    player: null,
    // 蚁群信息
    colony: null,
    // 资源
    resources: null,
    storageLimit: null,
    productionRate: null,
    // 游戏时间
    gameTime: null,
    // 季节图标
    seasonIcon: '',
    // 当前区域
    currentArea: null,
    // 离线收益
    offlineEarnings: null,
    // 资源列表
    resourceList: [
      { key: 'food', name: '食物', icon: '🍖' },
      { key: 'materials', name: '材料', icon: '🪵' },
      { key: 'energy', name: '能量', icon: '⚡' },
      { key: 'royalJelly', name: '蜂王浆', icon: '👑' },
      { key: 'pheromones', name: '信息素', icon: '🌫️' }
    ],
    // 蚂蚁类型列表
    antTypeList: [
      { key: 'queen', name: '蚁后' },
      { key: 'workers', name: '工蚁' },
      { key: 'soldiers', name: '兵蚁' },
      { key: 'nurses', name: '护理蚁' },
      { key: 'scouts', name: '侦察蚁' }
    ],
    // 快捷操作
    quickActions: [
      { id: 'collect', name: '采集', icon: '🍖', action: 'collectFood' },
      { id: 'explore', name: '探索', icon: '🔍', action: 'explore' },
      { id: 'feed', name: '喂养', icon: '🍗', action: 'feedColony' },
      { id: 'rest', name: '休息', icon: '😴', action: 'rest' }
    ],
    // 提示信息
    tips: [
      '提示: 保持食物充足可以让蚁群更健康',
      '提示: 侦察蚁可以帮助你发现更多资源',
      '提示: 兵蚁可以保护蚁群免受敌人攻击',
      '提示: 科技可以大幅提升蚁群效率'
    ],
    currentTip: '',
    // 刷新计时器
    refreshTimer: null
  },

  onLoad() {
    // 初始化数据
    this.initData();
    
    // 加载离线收益提示
    this.checkOfflineEarnings();
    
    // 随机选择提示
    this.selectRandomTip();
  },

  onShow() {
    // 刷新数据
    this.refreshData();
    
    // 启动定时刷新
    this.startRefreshTimer();
  },

  onHide() {
    // 停止定时刷新
    this.stopRefreshTimer();
  },

  onUnload() {
    this.stopRefreshTimer();
  },

  // 初始化数据
  initData() {
    const gameData = app.globalData.gameData;
    if (gameData) {
      this.setData({
        player: gameData.player,
        colony: gameData.colony,
        resources: gameData.resources,
        storageLimit: gameData.storageLimit,
        productionRate: gameData.productionRate,
        gameTime: gameData.gameTime,
        seasonIcon: getSeasonIcon(gameData.gameTime.season),
        currentArea: app.globalData.gameEngine.config.areas[gameData.exploration.currentArea],
        offlineEarnings: app.globalData.offlineEarnings
      });
    }
  },

  // 刷新数据
  refreshData() {
    this.initData();
  },

  // 检查离线收益
  checkOfflineEarnings() {
    const earnings = app.globalData.offlineEarnings;
    if (earnings) {
      // 显示离线收益弹窗
      setTimeout(() => {
        wx.showModal({
          title: '🌟 离线收益',
          content: `离线${earnings.hours}小时\n获得食物: +${earnings.food}\n获得材料: +${earnings.materials}\n获得能量: +${earnings.energy}`,
          showCancel: false,
          confirmText: '收下'
        });
        // 清除离线收益标记
        app.globalData.offlineEarnings = null;
      }, 500);
    }
  },

  // 随机选择提示
  selectRandomTip() {
    const tips = this.data.tips;
    const randomTip = tips[Math.floor(Math.random() * tips.length)];
    this.setData({ currentTip: randomTip });
  },

  // 启动定时刷新
  startRefreshTimer() {
    this.refreshTimer = setInterval(() => {
      this.refreshData();
    }, 5000); // 每5秒刷新
  },

  // 停止定时刷新
  stopRefreshTimer() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  },

  // 快捷操作
  onQuickAction(e) {
    const action = e.currentTarget.dataset.action;
    switch (action) {
      case 'collectFood':
        this.collectFood();
        break;
      case 'explore':
        wx.switchTab({ url: '/pages/map/map' });
        break;
      case 'feedColony':
        this.feedColony();
        break;
      case 'rest':
        this.showRestInfo();
        break;
    }
  },

  // 采集食物
  collectFood() {
    const engine = app.globalData.gameEngine;
    const areaId = app.globalData.gameData.exploration.currentArea;
    const result = engine.collectResource(areaId, 'food');
    
    if (result.success) {
      app.showToast(`+${result.amount} 食物`, 'success');
      app.vibrate('short');
      this.refreshData();
    } else {
      app.showToast(result.message, 'none');
    }
  },

  // 喂养蚁群
  feedColony() {
    const resources = this.data.resources;
    const colony = this.data.colony;
    
    // 计算喂养量
    const feedAmount = Math.min(50, resources.food);
    
    if (feedAmount <= 0) {
      app.showToast('食物不足', 'none');
      return;
    }
    
    // 喂养效果
    app.globalData.gameData.resources.food -= feedAmount;
    app.globalData.gameData.colony.morale = Math.min(100, app.globalData.gameData.colony.morale + 5);
    
    app.showToast(`喂养 +${feedAmount} 食物`, 'success');
    app.vibrate('short');
    this.refreshData();
  },

  // 显示休息信息
  showRestInfo() {
    const playTime = app.globalData.gameData.statistics.totalPlayTime;
    const hours = Math.floor(playTime / 3600);
    const minutes = Math.floor((playTime % 3600) / 60);
    
    wx.showModal({
      title: '😴 休息一下',
      content: `已游玩 ${hours}小时${minutes}分钟\n蚁群正在自动运作中...`,
      showCancel: false,
      confirmText: '知道了'
    });
  },

  // 跳转到蚁巢页面
  goToColony() {
    wx.switchTab({ url: '/pages/colony/colony' });
  },

  // 跳转到任务页面
  goToMission() {
    wx.switchTab({ url: '/pages/mission/mission' });
  },

  // 跳转到探索页面
  goToExplore() {
    wx.switchTab({ url: '/pages/map/map' });
  },

  // 计算资源百分比
  getResourcePercent(current, max) {
    if (!max) return 0;
    return Math.min(100, (current / max) * 100);
  },

  // 获取蚂蚁图标
  getAntIcon(key) {
    return getAntIcon(key);
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.refreshData();
    wx.stopPullDownRefresh();
  }
});
