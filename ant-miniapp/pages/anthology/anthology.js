// pages/anthology/anthology.js
const app = getApp();

Page({
  data: {
    // 图鉴分类
    categories: [
      { id: 'ant', name: '蚂蚁图鉴', icon: '🐜' },
      { id: 'enemy', name: '敌人图鉴', icon: '👾' },
      { id: 'area', name: '区域图鉴', icon: '🗺️' },
      { id: 'resource', name: '资源图鉴', icon: '📦' }
    ],
    currentCategory: 'ant',
    // 图鉴数据
    encyclopedia: [],
    // 已解锁数量
    unlockedCount: 0
  },

  onLoad() {
    this.loadEncyclopedia();
  },

  onShow() {
    this.loadEncyclopedia();
  },

  // 切换分类
  onSwitchCategory(e) {
    const category = e.currentTarget.dataset.category;
    this.setData({ currentCategory: category });
    this.loadEncyclopedia();
  },

  // 获取分类图标
  getCategoryIcon(category) {
    const icons = { ant: '🐜', enemy: '👾', area: '🏰', resource: '📦' };
    return icons[category] || '📦';
  },

  // 加载图鉴数据
  loadEncyclopedia() {
    const config = app.globalData.gameEngine.config;
    const gameData = app.globalData.gameData;
    let items = [];

    switch (this.data.currentCategory) {
      case 'ant':
        items = Object.entries(config.antTypes).map(([key, ant]) => ({
          id: key,
          name: ant.name,
          description: `${ant.ability}型蚂蚁`,
          stats: {
            '食物消耗': ant.foodConsumption + '/h',
            '寿命': Math.floor(ant.lifespan / 24) + '天',
            '战力': ant.power || 0
          },
          unlocked: gameData.colony.ants[key] > 0 || key === 'queen'
        }));
        break;

      case 'enemy':
        items = Object.entries(config.enemies).map(([key, enemy]) => ({
          id: key,
          name: enemy.name,
          description: `危险生物`,
          stats: {
            '战力': enemy.power,
            '生命值': enemy.hp,
            '攻击力': enemy.attack
          },
          unlocked: true
        }));
        break;

      case 'area':
        items = Object.entries(config.areas).map(([key, area]) => ({
          id: key,
          name: area.name,
          description: area.description,
          stats: {
            '等级': area.level,
            '安全度': area.safety + '%',
            '容量': area.capacity
          },
          unlocked: gameData.exploration.discoveredAreas.includes(key)
        }));
        break;

      case 'resource':
        items = [
          { id: 'food', name: '食物', description: '蚂蚁生存必需品', stats: { '用途': '喂养蚁群' }, unlocked: true },
          { id: 'materials', name: '材料', description: '建造和升级材料', stats: { '用途': '升级设施' }, unlocked: true },
          { id: 'energy', name: '能量', description: '驱动蚁群活动', stats: { '用途': '特殊行动' }, unlocked: true },
          { id: 'royalJelly', name: '蜂王浆', description: '珍稀繁殖资源', stats: { '用途': '繁殖强化' }, unlocked: true },
          { id: 'pheromones', name: '信息素', description: '蚂蚁通讯物质', stats: { '用途': '科技研究' }, unlocked: true }
        ];
        break;
    }

    // 计算已解锁数量
    const unlockedCount = items.filter(item => item.unlocked).length;

    this.setData({ 
      encyclopedia: items,
      unlockedCount: unlockedCount
    });
  },

  // 查看详情
  onViewDetail(e) {
    const item = {
      id: e.currentTarget.dataset.id,
      name: e.currentTarget.dataset.name,
      description: e.currentTarget.dataset.desc,
      unlocked: e.currentTarget.dataset.unlocked === 'true' || e.currentTarget.dataset.unlocked === true
    };
    
    if (!item.unlocked) {
      wx.showToast('尚未解锁', 'none');
      return;
    }

    wx.showModal({
      title: item.name,
      content: item.description,
      showCancel: false,
      confirmText: '知道了'
    });
  }
});
