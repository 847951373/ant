// app.js
const GameEngine = require('./services/GameEngine');
const StorageService = require('./services/StorageService');
const AudioService = require('./services/AudioService');

App({
  // 全局数据
  globalData: {
    userInfo: null,
    gameData: null,
    gameEngine: null,
    isGameRunning: false,
    lastSaveTime: 0,
    // 音效配置
    soundEnabled: true,
    musicEnabled: true
  },

  onLaunch() {
    // 初始化游戏引擎
    this.initGameEngine();
    
    // 加载存档
    this.loadGameData();
    
    // 注册音效
    this.registerSounds();
    
    // 监听应用事件
    this.setupEventListeners();
    
    console.log('🐜 蚂蚁世界 已启动');
  },

  onShow() {
    // 检查离线时间，计算资源产出
    if (this.globalData.gameData) {
      this.calculateOfflineEarnings();
    }
  },

  onHide() {
    // 保存游戏数据
    this.saveGameData();
  },

  // 初始化游戏引擎
  initGameEngine() {
    this.globalData.gameEngine = new GameEngine(this);
  },

  // 加载游戏数据
  loadGameData() {
    const savedData = StorageService.getGameData();
    if (savedData) {
      this.globalData.gameData = savedData;
      // 恢复游戏引擎状态
      if (this.globalData.gameEngine) {
        this.globalData.gameEngine.loadState(savedData);
      }
    } else {
      // 创建新游戏
      this.createNewGame();
    }
  },

  // 创建新游戏
  createNewGame() {
    const initData = {
      // 玩家信息
      player: {
        id: 'player_' + Date.now(),
        name: '蚁后',
        avatar: '',
        createTime: Date.now(),
        level: 1,
        experience: 0,
        title: '新生蚁后'
      },
      // 蚁群信息
      colony: {
        id: 'colony_' + Date.now(),
        name: '新生蚁巢',
        level: 1,
        // 蚂蚁数量
        ants: {
          queen: 1,           // 蚁后
          workers: 10,        // 工蚁
          soldiers: 2,        // 兵蚁
          nurses: 3,          // 护理蚁
          scouts: 1           // 侦察蚁
        },
        // 总蚁口
        population: 17,
        // 最大蚁口容量
        maxPopulation: 50,
        // 蚁巢等级
        nestLevel: 1,
        // 繁荣度
        prosperity: 50,
        // 士气
        morale: 80
      },
      // 资源
      resources: {
        food: 100,           // 食物
        materials: 50,       // 材料
        energy: 80,          // 能量
        royalJelly: 5,      // 蜂王浆(繁殖用)
        pheromones: 20       // 信息素
      },
      // 资源存储上限
      storageLimit: {
        food: 500,
        materials: 300,
        energy: 200,
        royalJelly: 20,
        pheromones: 100
      },
      // 生产速率(每小时)
      productionRate: {
        food: 10,
        materials: 5,
        energy: 3,
        royalJelly: 0.5,
        pheromones: 2
      },
      // 消耗速率(每小时)
      consumptionRate: {
        food: 5,
        materials: 2,
        energy: 1
      },
      // 探索
      exploration: {
        discoveredAreas: ['anthill'],  // 已发现区域
        currentArea: 'anthill',        // 当前位置
        explorationProgress: 0,
        totalExplored: 1
      },
      // 任务
      missions: {
        current: null,
        completed: [],
        dailyTasks: this.generateDailyTasks()
      },
      // 科技树
      technology: {
        unlocked: ['basic_collection'],
        researchPoints: 0,
        currentResearch: null
      },
      // 成就
      achievements: {
        unlocked: [],
        progress: {}
      },
      // 统计
      statistics: {
        totalPlayTime: 0,
        totalFoodCollected: 0,
        totalAntsBorn: 0,
        totalAntsDied: 0,
        missionsCompleted: 0,
        areasDiscovered: 1
      },
      // 设置
      settings: {
        soundEnabled: true,
        musicEnabled: true,
        notifications: true,
        autoSave: true
      },
      // 时间
      gameTime: {
        lastUpdate: Date.now(),
        dayCount: 1,
        season: 'spring'
      }
    };

    this.globalData.gameData = initData;
    this.saveGameData();
  },

  // 计算离线收益
  calculateOfflineEarnings() {
    const lastTime = this.globalData.gameData.gameTime.lastUpdate;
    const now = Date.now();
    const offlineSeconds = Math.floor((now - lastTime) / 1000);
    const offlineHours = offlineSeconds / 3600;

    if (offlineHours < 0.1) return; // 少于6分钟不计算

    // 资源产出
    const resources = this.globalData.gameData.resources;
    const production = this.globalData.gameData.productionRate;
    const consumption = this.globalData.gameData.consumptionRate;

    // 离线最多计算24小时
    const hours = Math.min(offlineHours, 24);

    const earnedFood = Math.floor((production.food - consumption.food) * hours);
    const earnedMaterials = Math.floor((production.materials - consumption.materials) * hours);
    const earnedEnergy = Math.floor((production.energy - consumption.energy) * hours);

    if (earnedFood > 0) resources.food += earnedFood;
    if (earnedMaterials > 0) resources.materials += earnedMaterials;
    if (earnedEnergy > 0) resources.energy += earnedEnergy;

    // 更新统计
    this.globalData.gameData.statistics.totalPlayTime += offlineSeconds;

    // 更新离线提示
    this.globalData.offlineEarnings = {
      hours: hours.toFixed(1),
      food: earnedFood,
      materials: earnedMaterials,
      energy: earnedEnergy
    };

    console.log(`离线${hours.toFixed(1)}小时，获得食物+${earnedFood}，材料+${earnedMaterials}，能量+${earnedEnergy}`);
  },

  // 保存游戏数据
  saveGameData() {
    if (!this.globalData.gameData) return;
    
    this.globalData.gameData.gameTime.lastUpdate = Date.now();
    StorageService.saveGameData(this.globalData.gameData);
    this.globalData.lastSaveTime = Date.now();
  },

  // 注册音效
  registerSounds() {
    // 音效功能暂时禁用
    // this.globalData.bgAudio = null;
  },

  // 设置事件监听
  setupEventListeners() {
    // 监听错误
    wx.onError(err => {
      console.error('应用错误:', err);
    });
  },

  // 获取用户信息
  getUserInfo() {
    return new Promise((resolve, reject) => {
      if (this.globalData.userInfo) {
        resolve(this.globalData.userInfo);
        return;
      }

      wx.getUserProfile({
        desc: '用于展示您的蚂蚁世界形象',
        success: res => {
          this.globalData.userInfo = res.userInfo;
          resolve(res.userInfo);
        },
        fail: err => {
          console.log('获取用户信息失败', err);
          resolve(null);
        }
      });
    });
  },

  // 播放音效
  playSound(soundName) {
    if (!this.globalData.settings?.soundEnabled) return;
    
    const audio = wx.createInnerAudioContext();
    audio.src = `assets/sounds/${soundName}.mp3`;
    audio.play();
    audio.onEnded(() => audio.destroy());
  },

  // 显示提示
  showToast(title, icon = 'none', duration = 1500) {
    wx.showToast({ title, icon, duration });
  },

  // 震动反馈
  vibrate(type = 'short') {
    if (type === 'short') {
      wx.vibrateShort();
    } else {
      wx.vibrateLong();
    }
  },

  // 生成每日任务
  generateDailyTasks() {
    const tasks = [
      {
        id: 'daily_collect_food',
        name: '采集食物',
        description: '收集50单位食物',
        target: 50,
        progress: 0,
        reward: { food: 20, exp: 10 }
      },
      {
        id: 'daily_explore',
        name: '探索新区域',
        description: '发现1个新区域',
        target: 1,
        progress: 0,
        reward: { pheromones: 10, exp: 20 }
      },
      {
        id: 'daily_feed_ants',
        name: '喂养蚁群',
        description: '消耗100单位食物',
        target: 100,
        progress: 0,
        reward: { morale: 10, exp: 15 }
      }
    ];
    return tasks;
  }
});
