// pages/colony/colony.js
const app = getApp();
const { formatNumber, getAntIcon, getLevelColor } = require('../../utils/util');

Page({
  data: {
    colony: null,
    antDetails: [],
    facilities: [],
    morale: 0,
    prosperity: 0,
    selectedAnt: null,
    showActionSheet: false,
    actionType: '',
    dispatch: { workers: 0, soldiers: 0, patrolMode: 'collect' }
  },

  onLoad() {
    this.loadColonyData();
    this.loadDispatchData();
  },

  onShow() {
    this.loadColonyData();
    this.loadDispatchData();
  },

  onPullDownRefresh() {
    this.loadColonyData();
    wx.stopPullDownRefresh();
  },

  loadColonyData() {
    const gameData = app.globalData.gameData;
    if (gameData) {
      const antTypes = [
        { key: 'queen', name: '蚁后', ability: '繁殖' },
        { key: 'workers', name: '工蚁', ability: '采集' },
        { key: 'soldiers', name: '兵蚁', ability: '战斗' },
        { key: 'nurses', name: '护理蚁', ability: '护理' },
        { key: 'scouts', name: '侦察蚁', ability: '侦察' }
      ];

      const antDetails = antTypes.map(type => ({
        ...type,
        count: gameData.colony.ants[type.key],
        icon: getAntIcon(type.key),
        color: this.getAntColor(type.key)
      }));

      this.setData({
        colony: gameData.colony,
        antDetails: antDetails,
        morale: gameData.colony.morale,
        prosperity: gameData.colony.prosperity
      });
    }
  },

  loadDispatchData() {
    const gameData = app.globalData.gameData;
    if (gameData) {
      if (!gameData.dispatch) {
        gameData.dispatch = { workers: 0, soldiers: 0, patrolMode: 'collect' };
      }
      if (gameData.dispatch.workers === undefined) gameData.dispatch.workers = 0;
      if (gameData.dispatch.soldiers === undefined) gameData.dispatch.soldiers = 0;
      if (!gameData.dispatch.patrolMode) gameData.dispatch.patrolMode = 'collect';
      
      this.setData({
        dispatch: gameData.dispatch
      });
    }
  },

  onDispatchMinus(e) {
    const type = e.currentTarget.dataset.type;
    const dispatch = this.data.dispatch;
    const current = dispatch[type] || 0;
    if (current > 0) {
      dispatch[type] = current - 1;
      this.setData({ dispatch });
      app.globalData.gameData.dispatch = dispatch;
    }
  },

  onDispatchMinus10(e) {
    const type = e.currentTarget.dataset.type;
    const dispatch = this.data.dispatch;
    const current = dispatch[type] || 0;
    const reduce = Math.min(10, current);
    if (reduce > 0) {
      dispatch[type] = current - reduce;
      this.setData({ dispatch });
      app.globalData.gameData.dispatch = dispatch;
    }
  },

  onDispatchPlus(e) {
    const type = e.currentTarget.dataset.type;
    const dispatch = this.data.dispatch;
    const selectedAnt = this.data.selectedAnt;
    const available = selectedAnt ? selectedAnt.count - (dispatch[type] || 0) : 0;
    
    if (available > 0) {
      dispatch[type] = (dispatch[type] || 0) + 1;
      this.setData({ dispatch });
      app.globalData.gameData.dispatch = dispatch;
    }
  },

  onDispatchPlus10(e) {
    const type = e.currentTarget.dataset.type;
    const dispatch = this.data.dispatch;
    const selectedAnt = this.data.selectedAnt;
    const current = dispatch[type] || 0;
    const max = selectedAnt ? selectedAnt.count : 0;
    const add = Math.min(10, max - current);
    if (add > 0) {
      dispatch[type] = current + add;
      this.setData({ dispatch });
      app.globalData.gameData.dispatch = dispatch;
    }
  },

  onModeSelect(e) {
    const mode = e.currentTarget.dataset.mode;
    const dispatch = this.data.dispatch;
    dispatch.patrolMode = mode;
    this.setData({ dispatch });
    app.globalData.gameData.dispatch = dispatch;
  },

  getAntColor(type) {
    const colors = {
      queen: '#ffb300',
      workers: '#8bc34a',
      soldiers: '#f44336',
      nurses: '#e91e63',
      scouts: '#03a9f4'
    };
    return colors[type] || '#8d6e63';
  },

  onSelectAnt(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      selectedAnt: this.data.antDetails.find(a => a.key === type)
    });
  },

  showOperations() {
    if (!this.data.selectedAnt) {
      app.showToast('请先选择蚂蚁类型', 'none');
      return;
    }

    const antKey = this.data.selectedAnt.key;
    let actions = [];

    if (antKey === 'queen') {
      actions = ['喂养蚁后', '查看状态'];
    } else if (antKey === 'workers') {
      actions = ['训练工蚁', '派遣到世界', '查看采集统计'];
    } else if (antKey === 'soldiers') {
      actions = ['训练兵蚁', '派遣到世界', '设置防御', '查看战斗记录'];
    } else if (antKey === 'nurses') {
      actions = ['训练护理蚁', '查看护理统计'];
    } else if (antKey === 'scouts') {
      actions = ['训练侦察蚁', '派去侦察', '查看侦察报告'];
    }

    wx.showActionSheet({
      itemList: actions,
      success: (res) => {
        this.handleAntAction(res.tapIndex, actions[res.tapIndex]);
      }
    });
  },

  handleAntAction(index, action) {
    const ant = this.data.selectedAnt;
    
    switch (action) {
      case '喂养蚁后':
        this.feedQueen();
        break;
      case '训练工蚁':
      case '训练兵蚁':
      case '训练护理蚁':
      case '训练侦察蚁':
        this.trainAnt(ant.key);
        break;
      case '派去侦察':
        this.sendScout();
        break;
      case '设置防御':
        this.setDefense();
        break;
      case '派遣到世界':
        this.dispatchToWorld(ant.key);
        break;
      default:
        this.showAntInfo(ant);
    }
  },

  feedQueen() {
    const resources = app.globalData.gameData.resources;
    
    if (resources.food < 50) {
      app.showToast('食物不足50单位', 'none');
      return;
    }

    wx.showModal({
      title: '喂养蚁后',
      content: '消耗50食物，增加工蚁繁殖速度',
      success: (res) => {
        if (res.confirm) {
          resources.food -= 50;
          app.globalData.gameEngine.config.antTypes.queen.reproductionRate += 0.5;
          app.showToast('喂养成功', 'success');
          app.vibrate('short');
          this.loadColonyData();
        }
      }
    });
  },

  trainAnt(type) {
    const antNames = {
      workers: '工蚁',
      soldiers: '兵蚁',
      nurses: '护理蚁',
      scouts: '侦察蚁'
    };

    wx.showModal({
      title: '训练' + antNames[type],
      content: '每次训练消耗：10材料 + 5能量',
      editable: true,
      placeholderText: '输入训练数量',
      success: (res) => {
        if (res.confirm && res.content) {
          const count = parseInt(res.content) || 0;
          if (count <= 0) {
            app.showToast('请输入有效数量', 'none');
            return;
          }
          
          const resources = app.globalData.gameData.resources;
          const cost = { materials: 10, energy: 5 };
          const totalMaterials = cost.materials * count;
          const totalEnergy = cost.energy * count;
          
          if (resources.materials < totalMaterials || resources.energy < totalEnergy) {
            app.showToast('资源不足，无法训练' + count + '只', 'none');
            return;
          }
          
          const maxPop = app.globalData.gameData.colony.maxPopulation;
          const currentPop = app.globalData.gameData.colony.population;
          const canTrain = Math.min(count, maxPop - currentPop);
          
          if (canTrain <= 0) {
            app.showToast('蚁巢已满，无法训练更多', 'none');
            return;
          }
          
          resources.materials -= cost.materials * canTrain;
          resources.energy -= cost.energy * canTrain;
          app.globalData.gameData.colony.ants[type] += canTrain;
          app.globalData.gameData.colony.population += canTrain;

          app.showToast('训练成功 +' + canTrain + ' ' + antNames[type], 'success');
          app.vibrate('short');
          this.loadColonyData();
        }
      }
    });
  },

  onTrainAnt(e) {
    const type = e.currentTarget.dataset.type;
    const count = parseInt(e.currentTarget.dataset.count) || 1;
    this.trainAntWithCount(type, count);
  },

  onTrainMax(e) {
    const type = e.currentTarget.dataset.type;
    const antNames = { workers: '工蚁', soldiers: '兵蚁', nurses: '护理蚁', scouts: '侦察蚁' };
    const resources = app.globalData.gameData.resources;
    const cost = { materials: 10, energy: 5 };
    
    const maxByMaterials = Math.floor(resources.materials / cost.materials);
    const maxByEnergy = Math.floor(resources.energy / cost.energy);
    const maxByCapacity = app.globalData.gameData.colony.maxPopulation - app.globalData.gameData.colony.population;
    
    const maxCount = Math.min(maxByMaterials, maxByEnergy, maxByCapacity);
    
    if (maxCount <= 0) {
      if (maxByCapacity <= 0) {
        app.showToast('蚁巢已满', 'none');
      } else {
        app.showToast('资源不足', 'none');
      }
      return;
    }
    
    this.trainAntWithCount(type, maxCount);
  },

  onTrainCustom(e) {
    const type = e.currentTarget.dataset.type;
    this.trainAnt(type);
  },

  trainAntWithCount(type, count) {
    const antNames = { workers: '工蚁', soldiers: '兵蚁', nurses: '护理蚁', scouts: '侦察蚁' };
    const resources = app.globalData.gameData.resources;
    const cost = { materials: 10, energy: 5 };
    
    const totalMaterials = cost.materials * count;
    const totalEnergy = cost.energy * count;
    
    if (resources.materials < totalMaterials || resources.energy < totalEnergy) {
      app.showToast('资源不足，无法训练' + count + '只', 'none');
      return;
    }
    
    const maxPop = app.globalData.gameData.colony.maxPopulation;
    const currentPop = app.globalData.gameData.colony.population;
    const canTrain = Math.min(count, maxPop - currentPop);
    
    if (canTrain <= 0) {
      app.showToast('蚁巢已满，无法训练更多', 'none');
      return;
    }
    
    resources.materials -= cost.materials * canTrain;
    resources.energy -= cost.energy * canTrain;
    app.globalData.gameData.colony.ants[type] += canTrain;
    app.globalData.gameData.colony.population += canTrain;

    app.showToast('训练成功 +' + canTrain + ' ' + antNames[type], 'success');
    app.vibrate('short');
    this.loadColonyData();
  },

  sendScout() {
    const gameData = app.globalData.gameData;
    
    if (gameData.colony.ants.scouts < 1) {
      app.showToast('没有可派遣的侦察蚁', 'none');
      return;
    }

    wx.showModal({
      title: '派侦察蚁',
      content: '侦察蚁将探索附近区域，可能发现新资源点',
      success: (res) => {
        if (res.confirm) {
          const result = app.globalData.gameEngine.exploreArea('underground');
          if (result.success) {
            app.showToast(result.message, 'success');
          } else {
            app.showToast('探索失败: ' + result.message, 'none');
          }
          this.loadColonyData();
        }
      }
    });
  },

  setDefense() {
    wx.showModal({
      title: '防御设置',
      content: '兵蚁将进入防御状态，保护蚁巢安全',
      success: (res) => {
        if (res.confirm) {
          app.showToast('防御已设置', 'success');
          this.loadColonyData();
        }
      }
    });
  },

  showAntInfo(ant) {
    const gameData = app.globalData.gameData;
    const config = app.globalData.gameEngine.config.antTypes[ant.key];

    let info = ant.name + ' x ' + ant.count;
    info += '\n消耗: ' + config.foodConsumption + '食物/小时';
    info += '\n寿命: ' + Math.floor(config.lifespan / 24) + '天';
    info += '\n能力: ' + ant.ability;

    if (ant.key === 'workers') {
      info += '\n采集效率: ' + config.gatherCapacity + '/小时';
    } else if (ant.key === 'soldiers') {
      info += '\n攻击加成: ' + config.attackBonus;
      info += '\n防御加成: ' + config.defenseBonus;
    } else if (ant.key === 'queen') {
      info += '\n繁殖速率: ' + config.reproductionRate + '/小时';
    }

    wx.showModal({
      title: ant.icon + ' ' + ant.name,
      content: info,
      showCancel: false,
      confirmText: '知道了'
    });
  },

  viewFacilities() {
    wx.showToast('功能开发中', 'none');
  },

  upgradeNest() {
    const colony = this.data.colony;
    const nextLevel = colony.level + 1;
    
    if (colony.population >= 20 && colony.prosperity >= 30) {
      wx.showModal({
        title: '升级蚁巢',
        content: '升级到Lv.' + nextLevel + '需要满足条件，是否升级？',
        success: (res) => {
          if (res.confirm) {
            app.globalData.gameEngine.upgradeColony(nextLevel);
            this.loadColonyData();
          }
        }
      });
    } else {
      app.showToast('条件不足，无法升级', 'none');
    }
  },

  dispatchSelectedToWorld() {
    if (!this.data.selectedAnt) {
      app.showToast('请先选择蚂蚁', 'none');
      return;
    }
    this.dispatchToWorld(this.data.selectedAnt.key);
  },

  dispatchToWorld(antKey) {
    if (!app.globalData.gameData.dispatch) {
      app.globalData.gameData.dispatch = { workers: 0, soldiers: 0, patrolMode: 'collect' };
    }
    
    const antNames = { workers: '工蚁', soldiers: '兵蚁' };
    
    if (antKey !== 'workers' && antKey !== 'soldiers') {
      app.showToast('只有工蚁和兵蚁可以派遣', 'none');
      return;
    }
    
    wx.showModal({
      title: '派遣' + antNames[antKey],
      content: '设置派遣数量',
      editable: true,
      placeholderText: '0',
      success: (res) => {
        if (res.confirm) {
          const count = parseInt(res.content) || 0;
          const available = app.globalData.gameData.colony.ants[antKey];
          
          if (count < 0 || count > available) {
            app.showToast('数量无效', 'none');
            return;
          }
          
          app.globalData.gameData.dispatch[antKey] = count;
          app.showToast('已设置派遣 ' + antNames[antKey] + ' x' + count, 'success');
          
          wx.switchTab({ url: '/pages/simulation/simulation' });
        }
      }
    });
  },

  goToWorld() {
    wx.switchTab({
      url: '/pages/simulation/simulation'
    });
  }
});
