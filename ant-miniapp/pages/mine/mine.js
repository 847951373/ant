// pages/mine/mine.js
const app = getApp();
const { formatNumber, formatTime } = require('../../utils/util');

Page({
  data: {
    // 玩家信息
    player: null,
    // 设置
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      notifications: true,
      autoSave: true
    },
    // 关于信息
    version: '1.0.0',
    buildTime: '2026-03-28'
  },

  onLoad() {
    this.loadData();
  },

  onShow() {
    this.loadData();
  },

  loadData() {
    const gameData = app.globalData.gameData;
    if (gameData) {
      this.setData({
        player: gameData.player,
        settings: gameData.settings || this.data.settings
      });
    }
  },

  // 开关设置
  onSettingChange(e) {
    const key = e.currentTarget.dataset.key;
    const value = e.detail.value;
    
    this.setData({
      [`settings.${key}`]: value
    });

    // 保存设置
    app.globalData.gameData.settings[key] = value;
    app.saveGameData();

    // 应用设置
    if (key === 'soundEnabled' || key === 'musicEnabled') {
      if (value) {
        app.globalData.bgAudio?.play();
      } else {
        app.globalData.bgAudio?.pause();
      }
    }
  },

  // 切换音效
  toggleSound() {
    const newValue = !this.data.settings.soundEnabled;
    this.setData({ 'settings.soundEnabled': newValue });
    app.globalData.gameData.settings.soundEnabled = newValue;
    app.saveGameData();
  },

  // 切换音乐
  toggleMusic() {
    const newValue = !this.data.settings.musicEnabled;
    this.setData({ 'settings.musicEnabled': newValue });
    app.globalData.gameData.settings.musicEnabled = newValue;
    app.saveGameData();

    if (newValue) {
      app.globalData.bgAudio?.play();
    } else {
      app.globalData.bgAudio?.pause();
    }
  },

  // 重置游戏
  resetGame() {
    wx.showModal({
      title: '⚠️ 警告',
      content: '确定要重置游戏吗？所有数据将被清除！',
      success: (res) => {
        if (res.confirm) {
          wx.showModal({
            title: '再次确认',
            content: '此操作不可逆，是否继续？',
            success: (res2) => {
              if (res2.confirm) {
                const StorageService = require('../../services/StorageService');
                StorageService.deleteGameData();
                app.createNewGame();
                app.showToast('游戏已重置', 'success');
                wx.reLaunch({ url: '/pages/home/home' });
              }
            }
          });
        }
      }
    });
  },

  // 导出存档
  exportSave() {
    const StorageService = require('../../services/StorageService');
    const data = StorageService.exportSaveData();
    
    if (data) {
      wx.shareFileMessage({
        filePath: `${wx.env.USER_DATA_PATH}/ant_colony_save.dat`,
        success: () => {
          app.showToast('存档已导出', 'success');
        },
        fail: () => {
          app.showToast('导出失败', 'none');
        }
      });
    }
  },

  // 导入存档
  importSave() {
    wx.chooseMessageFile({
      count: 1,
      success: (res) => {
        const file = res.tempFiles[0];
        wx.getFileSystemManager().readFile({
          filePath: file.path,
          encoding: 'base64',
          success: (data) => {
            const StorageService = require('../../services/StorageService');
            if (StorageService.importSaveData(data.data)) {
              app.showToast('存档导入成功', 'success');
              app.loadGameData();
              this.loadData();
            } else {
              app.showToast('存档格式错误', 'none');
            }
          }
        });
      }
    });
  },

  // 反馈
  feedback() {
    wx.showToast('反馈功能开发中...', 'none');
  },

  // 关于
  about() {
    wx.showModal({
      title: '🐜 关于蚂蚁世界',
      content: `版本: ${this.data.version}\n构建时间: ${this.data.buildTime}\n\n一款模拟蚂蚁生存的小游戏\n真实还原蚂蚁社会结构\n\n© 2026 All Rights Reserved`,
      showCancel: false,
      confirmText: '知道了'
    });
  }
});
