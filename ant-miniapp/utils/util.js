/**
 * 工具函数库
 */

/**
 * 格式化数字(添加千分位)
 */
function formatNumber(num) {
  if (num === null || num === undefined) return '0';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * 格式化时间(秒转为 HH:MM:SS)
 */
function formatTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  
  const hs = h.toString().padStart(2, '0');
  const ms = m.toString().padStart(2, '0');
  const ss = s.toString().padStart(2, '0');
  return hs + ':' + ms + ':' + ss;
}

/**
 * 格式化游戏时间(天/季节)
 */
function formatGameTime(gameTime) {
  const seasons = {
    spring: '春',
    summer: '夏',
    autumn: '秋',
    winter: '冬'
  };
  
  const seasonName = seasons[gameTime.season] || '春';
  return seasonName + '季 第' + gameTime.dayCount + '天';
}

/**
 * 生成唯一ID
 */
function generateId(prefix) {
  prefix = prefix || '';
  return prefix + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * 深度克隆对象
 */
function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime());
  if (obj instanceof Array) return obj.map(function(item) { return deepClone(item); });
  
  var clonedObj = {};
  for (var key in obj) {
    if (obj.hasOwnProperty(key)) {
      clonedObj[key] = deepClone(obj[key]);
    }
  }
  return clonedObj;
}

/**
 * 防抖函数
 */
function debounce(fn, delay) {
  delay = delay || 300;
  var timer = null;
  return function() {
    var args = arguments;
    if (timer) clearTimeout(timer);
    timer = setTimeout(function() {
      fn.apply(this, args);
    }, delay);
  };
}

/**
 * 节流函数
 */
function throttle(fn, delay) {
  delay = delay || 300;
  var last = 0;
  return function() {
    var args = arguments;
    var now = Date.now();
    if (now - last >= delay) {
      last = now;
      fn.apply(this, args);
    }
  };
}

/**
 * 随机整数
 */
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * 随机选择
 */
function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * 概率计算
 */
function probability(percent) {
  return Math.random() * 100 < percent;
}

/**
 * 百分比格式化
 */
function percentFormat(value, decimals) {
  decimals = decimals || 1;
  return (value * 100).toFixed(decimals) + '%';
}

/**
 * 获取等级颜色
 */
function getLevelColor(level) {
  var colors = {
    1: '#8BC34A',
    2: '#03A9F4',
    3: '#9C27B0',
    4: '#FF9800',
    5: '#F44336'
  };
  
  if (level >= 5) return colors[5];
  if (level >= 4) return colors[4];
  if (level >= 3) return colors[3];
  if (level >= 2) return colors[2];
  return colors[1];
}

/**
 * 获取资源图标
 */
function getResourceIcon(resourceType) {
  var icons = {
    food: '🍖',
    materials: '🪵',
    energy: '⚡',
    royalJelly: '👑',
    pheromones: '🌫️'
  };
  return icons[resourceType] || '📦';
}

/**
 * 获取蚂蚁类型图标
 */
function getAntIcon(antType) {
  var icons = {
    queen: '👸',
    workers: '🐜',
    soldiers: '⚔️',
    nurses: '💕',
    scouts: '🔍'
  };
  return icons[antType] || '🐜';
}

/**
 * 获取季节图标
 */
function getSeasonIcon(season) {
  var icons = {
    spring: '🌸',
    summer: '☀️',
    autumn: '🍂',
    winter: '❄️'
  };
  return icons[season] || '🌤️';
}

/**
 * 显示加载状态
 */
function showLoading(title) {
  title = title || '加载中...';
  wx.showLoading({ title: title, mask: true });
}

/**
 * 隐藏加载状态
 */
function hideLoading() {
  wx.hideLoading();
}

/**
 * 显示确认对话框
 */
function showConfirm(title, content, confirmText, cancelText) {
  confirmText = confirmText || '确定';
  cancelText = cancelText || '取消';
  
  return new Promise(function(resolve) {
    wx.showModal({
      title: title,
      content: content,
      confirmText: confirmText,
      cancelText: cancelText,
      success: function(res) {
        resolve(res.confirm);
      }
    });
  });
}

/**
 * 显示操作菜单
 */
function showActionSheet(items, title) {
  title = title || '';
  
  return new Promise(function(resolve) {
    wx.showActionSheet({
      itemList: items,
      title: title,
      success: function(res) {
        resolve(res.tapIndex);
      },
      fail: function() {
        resolve(-1);
      }
    });
  });
}

module.exports = {
  formatNumber: formatNumber,
  formatTime: formatTime,
  formatGameTime: formatGameTime,
  generateId: generateId,
  deepClone: deepClone,
  debounce: debounce,
  throttle: throttle,
  randomInt: randomInt,
  randomChoice: randomChoice,
  probability: probability,
  percentFormat: percentFormat,
  getLevelColor: getLevelColor,
  getResourceIcon: getResourceIcon,
  getAntIcon: getAntIcon,
  getSeasonIcon: getSeasonIcon,
  showLoading: showLoading,
  hideLoading: hideLoading,
  showConfirm: showConfirm,
  showActionSheet: showActionSheet
};
