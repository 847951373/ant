/**
 * 存储服务 - 本地数据持久化
 */
class StorageService {
  static STORAGE_KEY = 'ant_colony_game_data';
  static SETTINGS_KEY = 'ant_colony_settings';

  /**
   * 保存游戏数据
   */
  static saveGameData(data) {
    try {
      const saveData = {
        ...data,
        _version: '1.0.0',
        _lastSave: Date.now()
      };
      wx.setStorageSync(this.STORAGE_KEY, saveData);
      return true;
    } catch (e) {
      console.error('保存游戏数据失败:', e);
      return false;
    }
  }

  /**
   * 读取游戏数据
   */
  static getGameData() {
    try {
      const data = wx.getStorageSync(this.STORAGE_KEY);
      if (data) {
        // 版本兼容检查
        if (data._version !== '1.0.0') {
          console.log('数据版本不匹配，可能需要迁移');
        }
        return data;
      }
      return null;
    } catch (e) {
      console.error('读取游戏数据失败:', e);
      return null;
    }
  }

  /**
   * 删除游戏数据
   */
  static deleteGameData() {
    try {
      wx.removeStorageSync(this.STORAGE_KEY);
      return true;
    } catch (e) {
      console.error('删除游戏数据失败:', e);
      return false;
    }
  }

  /**
   * 保存设置
   */
  static saveSettings(settings) {
    try {
      wx.setStorageSync(this.SETTINGS_KEY, settings);
      return true;
    } catch (e) {
      console.error('保存设置失败:', e);
      return false;
    }
  }

  /**
   * 读取设置
   */
  static getSettings() {
    try {
      return wx.getStorageSync(this.SETTINGS_KEY) || {};
    } catch (e) {
      console.error('读取设置失败:', e);
      return {};
    }
  }

  /**
   * 导出存档(用于分享)
   */
  static exportSaveData() {
    const data = this.getGameData();
    if (data) {
      return wx.base64ToArrayBuffer(JSON.stringify(data));
    }
    return null;
  }

  /**
   * 导入存档
   */
  static importSaveData(base64Data) {
    try {
      const arrayBuffer = wx.base64ToArrayBuffer(base64Data);
      const jsonStr = String.fromCharCode.apply(null, new Uint8Array(arrayBuffer));
      const data = JSON.parse(jsonStr);
      
      if (data && data.colony && data.resources) {
        this.saveGameData(data);
        return true;
      }
      return false;
    } catch (e) {
      console.error('导入存档失败:', e);
      return false;
    }
  }

  /**
   * 获取缓存大小
   */
  static getCacheSize() {
    try {
      const info = wx.getStorageInfoSync();
      return {
        currentSize: info.currentSize,
        limitSize: info.limitSize,
        keys: info.keys
      };
    } catch (e) {
      console.error('获取缓存大小失败:', e);
      return null;
    }
  }

  /**
   * 清理旧存档
   */
  static clearOldSaves() {
    try {
      const keys = wx.getStorageInfoSync().keys;
      const saveKeys = keys.filter(k => k.startsWith('ant_save_'));
      
      // 只保留最新的3个存档
      if (saveKeys.length > 3) {
        const sortedKeys = saveKeys.sort((a, b) => {
          const dataA = wx.getStorageSync(a);
          const dataB = wx.getStorageSync(b);
          return (dataB._lastSave || 0) - (dataA._lastSave || 0);
        });
        
        const keysToDelete = sortedKeys.slice(3);
        keysToDelete.forEach(k => wx.removeStorageSync(k));
      }
      return true;
    } catch (e) {
      console.error('清理旧存档失败:', e);
      return false;
    }
  }
}

module.exports = StorageService;
