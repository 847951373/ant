// pages/mission/mission.js
const app = getApp();
const { formatNumber } = require('../../utils/util');

Page({
  data: {
    // 任务分类
    taskTypes: [
      { id: 'daily', name: '每日任务', icon: '📅' },
      { id: 'main', name: '主线任务', icon: '📜' },
      { id: 'side', name: '支线任务', icon: '📋' }
    ],
    currentType: 'daily',
    // 任务列表
    tasks: [],
    // 统计数据
    statistics: null,
    // 成就列表
    achievements: [],
    // 科技列表
    technologies: [],
    availableTechs: []
  },

  onLoad() {
    this.loadMissionData();
  },

  onShow() {
    this.loadMissionData();
  },

  // 加载任务数据
  loadMissionData() {
    const gameData = app.globalData.gameData;
    if (gameData) {
      // 任务数据
      const dailyTasks = gameData.missions.dailyTasks || [];
      const mainTasks = this.generateMainTasks(gameData);
      const sideTasks = this.generateSideTasks(gameData);

      let tasks = [];
      switch (this.data.currentType) {
        case 'daily':
          tasks = dailyTasks;
          break;
        case 'main':
          tasks = mainTasks;
          break;
        case 'side':
          tasks = sideTasks;
          break;
      }

      this.setData({
        tasks,
        statistics: gameData.statistics,
        achievements: this.processAchievements(gameData.achievements),
        technologies: gameData.technology,
        availableTechs: app.globalData.gameEngine.getAvailableTechs()
      });
    }
  },

  // 生成主线任务
  generateMainTasks(gameData) {
    const colony = gameData.colony;
    const tasks = [];

    // 任务1: 蚁口达到50
    tasks.push({
      id: 'main_population_50',
      name: '蚁口兴旺',
      description: '蚁群数量达到50',
      target: 50,
      progress: Math.min(colony.population, 50),
      reward: { food: 100, pheromones: 20 },
      completed: colony.population >= 50
    });

    // 任务2: 繁荣度达到60
    tasks.push({
      id: 'main_prosperity_60',
      name: '繁荣昌盛',
      description: '繁荣度达到60%',
      target: 60,
      progress: Math.min(colony.prosperity, 60),
      reward: { royalJelly: 5 },
      completed: colony.prosperity >= 60
    });

    // 任务3: 蚁巢升级
    tasks.push({
      id: 'main_upgrade',
      name: '蚁巢升级',
      description: '蚁巢升级到Lv.2',
      target: 2,
      progress: colony.level,
      reward: { materials: 50 },
      completed: colony.level >= 2
    });

    return tasks;
  },

  // 生成支线任务
  generateSideTasks(gameData) {
    const tasks = [];

    // 收集100食物
    tasks.push({
      id: 'side_collect_100',
      name: '储备粮食',
      description: '累计收集100食物',
      target: 100,
      progress: Math.min(gameData.statistics.totalFoodCollected, 100),
      reward: { food: 30 },
      completed: gameData.statistics.totalFoodCollected >= 100
    });

    // 发现新区域
    tasks.push({
      id: 'side_explore',
      name: '探索者',
      description: '发现3个新区域',
      target: 3,
      progress: Math.min(gameData.exploration.totalExplored, 3),
      reward: { pheromones: 15 },
      completed: gameData.exploration.totalExplored >= 3
    });

    return tasks;
  },

  // 处理成就数据
  processAchievements(achievementData) {
    const config = app.globalData.gameEngine.config.achievements;
    const unlocked = achievementData?.unlocked || [];
    const progress = achievementData?.progress || {};

    return Object.entries(config).map(([id, achievement]) => ({
      id,
      ...achievement,
      unlocked: unlocked.includes(id),
      progress: progress[id] || 0
    }));
  },

  // 切换任务类型
  onSwitchType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ currentType: type });
    this.loadMissionData();
  },

  // 领取任务奖励
  claimReward(e) {
    const taskId = e.currentTarget.dataset.taskid;
    const task = this.data.tasks.find(t => t.id === taskId);
    
    if (!task || task.completed) {
      app.showToast('任务未完成或已领取', 'none');
      return;
    }

    if (task.progress < task.target) {
      app.showToast('任务未完成', 'none');
      return;
    }

    // 发放奖励
    const resources = app.globalData.gameData.resources;
    if (task.reward.food) resources.food += task.reward.food;
    if (task.reward.materials) resources.materials += task.reward.materials;
    if (task.reward.pheromones) resources.pheromones += task.reward.pheromones;
    if (task.reward.royalJelly) resources.royalJelly += task.reward.royalJelly;

    // 标记为完成
    task.completed = true;

    app.showToast('奖励已领取！', 'success');
    app.vibrate('short');
    this.loadMissionData();
  },

  // 研究科技
  researchTech(e) {
    const techId = e.currentTarget.dataset.techid;
    const result = app.globalData.gameEngine.researchTech(techId);

    if (result.success) {
      app.showToast(`研究成功: ${result.technology.name}`, 'success');
      app.vibrate('short');
      this.loadMissionData();
    } else {
      app.showToast(result.message, 'none');
    }
  },

  // 查看成就详情
  viewAchievement(e) {
    const achievement = {
      name: e.currentTarget.dataset.name,
      description: e.currentTarget.dataset.desc,
      unlocked: e.currentTarget.dataset.unlocked === 'true' || e.currentTarget.dataset.unlocked === true
    };
    
    wx.showModal({
      title: `${achievement.unlocked ? '🏆' : '🔒'} ${achievement.name}`,
      content: `${achievement.description}\n\n${achievement.unlocked ? '已解锁' : '未解锁'}`,
      showCancel: false,
      confirmText: '知道了'
    });
  }
});
