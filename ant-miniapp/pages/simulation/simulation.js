// pages/simulation/simulation.js
// 世界页面 - 蚂蚁在世界中的移动、战斗和采集
var app = getApp();

Page({
  data: {
    isRunning: true,
    speed: 1,
    colonyResources: { food: 100, materials: 50 },
    dispatchConfig: { workers: 3, soldiers: 1, patrolMode: 'collect' },
    stats: { collected: 0, fought: 0, won: 0, totalFood: 0, totalMaterials: 0 },
    antCount: 4,
    enemyCount: 2,
    foodCount: 0
  },

  onLoad: function() {
    this.canvasId = 'worldCanvas';
    this.timerId = null;
    this.entities = [];
    this.lastTime = 0;
    this.worldWidth = 0;
    this.worldHeight = 0;
    this.worldGrid = [];
    this.homeBase = null;
    this.scrollX = 0;
    this.scrollY = 0;
    this.lastTouchX = 0;
    this.lastTouchY = 0;
    this.isPanning = false;
    this.lastPanTime = 0;
  },

  onReady: function() {
    this.initCanvas();
  },

  onShow: function() {
    this.syncColonyResources();
    this.loadDispatchConfig();
    
    if (!this.data.isRunning) {
      this.data.isRunning = true;
      this.setData({ isRunning: true });
      this.startSimulation();
    }
  },

  onHide: function() {
  },

  onUnload: function() {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  },

  syncColonyResources: function() {
    var gameData = app.globalData.gameData;
    if (gameData) {
      this.setData({
        colonyResources: {
          food: gameData.resources.food,
          materials: gameData.resources.materials
        }
      });
    }
  },

  loadDispatchConfig: function() {
    var gameData = app.globalData.gameData;
    if (gameData && gameData.dispatch) {
      var oldWorkers = this.data.dispatchConfig ? this.data.dispatchConfig.workers : 0;
      var oldSoldiers = this.data.dispatchConfig ? this.data.dispatchConfig.soldiers : 0;
      
      this.setData({
        dispatchConfig: gameData.dispatch,
        antCount: (gameData.dispatch.workers || 0) + (gameData.dispatch.soldiers || 0)
      });
      
      // 如果派遣数量变化了，重新初始化世界
      var newWorkers = gameData.dispatch.workers || 0;
      var newSoldiers = gameData.dispatch.soldiers || 0;
      if (oldWorkers !== newWorkers || oldSoldiers !== newSoldiers) {
        this.initWorld();
      }
    } else if (gameData && !gameData.dispatch) {
      // 初始化派遣配置
      gameData.dispatch = { workers: 0, soldiers: 0, patrolMode: 'collect' };
      this.setData({
        dispatchConfig: gameData.dispatch,
        antCount: 0
      });
    }
  },

  initCanvas: function() {
    var page = this;
    var systemInfo = wx.getSystemInfoSync();
    var width = systemInfo.windowWidth;
    var height = systemInfo.windowHeight - 180;
    
    this.worldWidth = width * 2;
    this.worldHeight = height * 2;
    
    this.viewWidth = width;
    this.viewHeight = height;
    
    this.ctx = wx.createCanvasContext(this.canvasId, this);
    
    // 先加载派遣配置
    this.loadDispatchConfig();
    
    wx.createSelectorQuery().select('#' + this.canvasId).boundingClientRect(function(rect) {
      if (rect) {
        page.width = rect.width;
        page.height = rect.height;
        page.viewWidth = rect.width;
        page.viewHeight = rect.height;
        page.initWorld();
        page.draw();
        page.startSimulation();
      }
    }).exec();
  },

  initWorld: function() {
    var width = this.worldWidth;
    var height = this.worldHeight;
    var foodCount = 25;
    var enemyCount = 4;
    
    this.entities = [];
    this.worldGrid = [];
    
    var gridSize = 30;
    var cols = Math.ceil(width / gridSize);
    var rows = Math.ceil(height / gridSize);
    var zones = [
      { id: 'forest', name: 'forest', color: '#2E7D32', resourceRate: 1.5 },
      { id: 'grassland', name: 'grass', color: '#4CAF50', resourceRate: 1.0 },
      { id: 'path', name: 'path', color: '#8BC34A', resourceRate: 0.5 },
      { id: 'water', name: 'water', color: '#2196F3', resourceRate: 0 }
    ];
    
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var zoneIndex = (r + c) % 4;
        this.worldGrid.push({
          x: c * gridSize,
          y: r * gridSize,
          w: gridSize,
          h: gridSize,
          zone: zones[zoneIndex]
        });
      }
    }

    this.homeBase = {
      x: width / 2,
      y: height / 2,
      radius: 35,
      type: 'home',
      safeRadius: 120
    };

    var workers = this.data.dispatchConfig ? (this.data.dispatchConfig.workers || 0) : 0;
    var soldiers = this.data.dispatchConfig ? (this.data.dispatchConfig.soldiers || 0) : 0;
    
    for (var i = 0; i < workers; i++) {
      var angle = (Math.PI * 2 * i) / workers + Math.random() * 0.5;
      this.entities.push({
        id: 'worker_' + i,
        type: 'worker',
        x: this.homeBase.x + Math.cos(angle) * 60,
        y: this.homeBase.y + Math.sin(angle) * 60,
        targetX: null,
        targetY: null,
        state: 'idle',
        carrying: { food: 0, materials: 0 },
        capacity: 12,
        speed: 1.3 + Math.random() * 0.3,
        angle: angle,
        hp: 100,
        maxHp: 100,
        color: '#5D4037',
        size: 8
      });
    }

    for (var j = 0; j < soldiers; j++) {
      var soldierAngle = (Math.PI * 2 * (j + workers)) / (workers + soldiers);
      this.entities.push({
        id: 'soldier_' + j,
        type: 'soldier',
        x: this.homeBase.x + Math.cos(soldierAngle) * 70,
        y: this.homeBase.y + Math.sin(soldierAngle) * 70,
        targetX: null,
        targetY: null,
        state: 'idle',
        hp: 150,
        maxHp: 150,
        attackPower: 25,
        speed: 1.1 + Math.random() * 0.3,
        angle: soldierAngle,
        color: '#C62828',
        size: 10
      });
    }

    for (var k = 0; k < foodCount; k++) {
      var pos = this.getRandomPosition(120);
      var zone = this.getZoneAt(pos.x, pos.y);
      this.entities.push({
        id: 'food_' + k,
        type: 'food',
        x: pos.x,
        y: pos.y,
        amount: 35 + Math.floor(Math.random() * 35),
        maxAmount: 70,
        materials: 5 + Math.floor(Math.random() * 10),
        color: zone.id === 'forest' ? '#81C784' : zone.id === 'water' ? '#64B5F6' : '#AED581',
        size: 15,
        zone: zone
      });
    }

    for (var m = 0; m < enemyCount; m++) {
      var enemyPos = this.getRandomPosition(200, true);
      this.entities.push({
        id: 'enemy_' + m,
        type: 'enemy',
        x: enemyPos.x,
        y: enemyPos.y,
        targetX: null,
        targetY: null,
        hp: 130,
        maxHp: 130,
        attackPower: 20,
        speed: 0.6 + Math.random() * 0.3,
        angle: Math.random() * Math.PI * 2,
        state: 'wandering',
        wanderTarget: null,
        color: '#7B1FA2',
        size: 18
      });
    }

    this.updateEntityCount();
  },

  getRandomPosition: function(margin, avoidHome) {
    avoidHome = avoidHome || false;
    var width = this.worldWidth;
    var height = this.worldHeight;
    var x, y, attempts = 0;
    
    do {
      x = margin + Math.random() * (width - margin * 2);
      y = margin + Math.random() * (height - margin * 2);
      attempts++;
    } while (avoidHome && this.distance(x, y, this.homeBase.x, this.homeBase.y) < 200 && attempts < 20);
    
    return { x: x, y: y };
  },

  getZoneAt: function(x, y) {
    var gridSize = 30;
    var cols = Math.ceil(this.worldWidth / gridSize);
    var index = Math.floor(y / gridSize) * cols + Math.floor(x / gridSize);
    return this.worldGrid[index] ? this.worldGrid[index].zone : { id: 'grassland', resourceRate: 1.0 };
  },

  distance: function(x1, y1, x2, y2) {
    return Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
  },

  updateEntityCount: function() {
    var workers = 0, enemies = 0, foods = 0;
    for (var i = 0; i < this.entities.length; i++) {
      if (this.entities[i].type === 'worker') workers++;
      else if (this.entities[i].type === 'enemy') enemies++;
      else if (this.entities[i].type === 'food' && this.entities[i].amount > 0) foods++;
    }
    this.setData({ antCount: workers, enemyCount: enemies, foodCount: foods });
  },

  startSimulation: function() {
    if (this.timerId) return;
    this.lastTime = Date.now();
    this.simulationLoop();
  },

  simulationLoop: function() {
    var now = Date.now();
    var deltaTime = Math.min((now - this.lastTime) / 16.67, 3);
    this.lastTime = now;
    this.update(deltaTime);
    this.draw();
    var page = this;
    this.timerId = setTimeout(function() {
      page.timerId = null;
      page.simulationLoop();
    }, 50);
  },

  update: function(dt) {
    var speed = this.data.speed * dt;
    var width = this.worldWidth;
    var height = this.worldHeight;
    
    var hasFood = false;
    for (var fi = 0; fi < this.entities.length; fi++) {
      if (this.entities[fi].type === 'food' && this.entities[fi].amount > 0) {
        hasFood = true;
        break;
      }
    }

    for (var i = 0; i < this.entities.length; i++) {
      var ant = this.entities[i];
      if (ant.type !== 'worker') continue;
      
      switch (ant.state) {
        case 'idle':
          if (ant.targetFood && ant.targetFood.amount > 0) {
            ant.targetX = ant.targetFood.x;
            ant.targetY = ant.targetFood.y;
            ant.state = 'moving';
          } else {
            ant.targetFood = null;
            var nearestFood = null;
            var nearestDist = Infinity;
            for (var j = 0; j < this.entities.length; j++) {
              var e = this.entities[j];
              if (e.type === 'food' && e.amount > 0) {
                var d = this.distance(ant.x, ant.y, e.x, e.y);
                if (d < nearestDist) {
                  nearestDist = d;
                  nearestFood = e;
                }
              }
            }
            if (nearestFood) {
              ant.targetFood = nearestFood;
              ant.targetX = nearestFood.x;
              ant.targetY = nearestFood.y;
              ant.state = 'moving';
            } else {
              ant.targetX = 100 + Math.random() * (width - 200);
              ant.targetY = 100 + Math.random() * (height - 200);
              ant.state = 'exploring';
            }
          }
          break;
          
        case 'moving':
        case 'exploring':
          this.moveTo(ant, ant.targetX, ant.targetY, speed);
          if (this.distance(ant.x, ant.y, ant.targetX, ant.targetY) < 12) {
            if (ant.targetFood && ant.targetFood.amount > 0) ant.state = 'collecting';
            else ant.state = 'idle';
          }
          break;
          
        case 'collecting':
          if (!ant.targetFood || ant.targetFood.amount <= 0) {
            ant.targetFood = null;
            ant.targetX = this.homeBase.x;
            ant.targetY = this.homeBase.y;
            ant.state = 'returning';
            break;
          }
          
          var rate = ant.targetFood.zone ? ant.targetFood.zone.resourceRate : 1;
          var collectAmount = 0.5 * speed * rate;
          ant.targetFood.amount -= collectAmount;
          ant.carrying.food += collectAmount * 1.5;
          ant.carrying.materials += collectAmount * 0.5 * rate;
          
          if (ant.carrying.food + ant.carrying.materials >= ant.capacity || ant.targetFood.amount <= 0) {
            ant.targetFood = null;
            ant.targetX = this.homeBase.x;
            ant.targetY = this.homeBase.y;
            ant.state = 'returning';
          }
          break;
          
        case 'returning':
          this.moveTo(ant, ant.targetX, ant.targetY, speed);
          if (this.distance(ant.x, ant.y, this.homeBase.x, this.homeBase.y) < 40) {
            var foodGain = Math.floor(ant.carrying.food);
            var materialsGain = Math.floor(ant.carrying.materials);
            var newFood = this.data.colonyResources.food + foodGain;
            var newMaterials = this.data.colonyResources.materials + materialsGain;
            
            this.setData({
              'colonyResources.food': newFood,
              'colonyResources.materials': newMaterials,
              'stats.collected': this.data.stats.collected + 1,
              'stats.totalFood': this.data.stats.totalFood + foodGain,
              'stats.totalMaterials': this.data.stats.totalMaterials + materialsGain
            });
            
            if (app.globalData.gameData) {
              app.globalData.gameData.resources.food = newFood;
              app.globalData.gameData.resources.materials = newMaterials;
            }
            
            ant.carrying = { food: 0, materials: 0 };
            ant.state = 'idle';
          }
          break;
      }
    }

    for (var s = 0; s < this.entities.length; s++) {
      var soldier = this.entities[s];
      if (soldier.type !== 'soldier') continue;
      
      switch (soldier.state) {
        case 'idle':
          soldier.targetX = 100 + Math.random() * (width - 200);
          soldier.targetY = 100 + Math.random() * (height - 200);
          soldier.state = 'patrolling';
          break;
          
        case 'patrolling':
          this.moveTo(soldier, soldier.targetX, soldier.targetY, speed * 0.8);
          if (this.distance(soldier.x, soldier.y, soldier.targetX, soldier.targetY) < 25) {
            soldier.state = 'idle';
          }
          for (var se = 0; se < this.entities.length; se++) {
            var senemy = this.entities[se];
            if (senemy.type === 'enemy' && senemy.hp > 0 && this.distance(soldier.x, soldier.y, senemy.x, senemy.y) < 200) {
              soldier.targetEnemy = senemy;
              soldier.state = 'chasing';
              break;
            }
          }
          break;
          
        case 'chasing':
          if (!soldier.targetEnemy || soldier.targetEnemy.hp <= 0) {
            soldier.state = 'idle';
          } else {
            soldier.targetX = soldier.targetEnemy.x;
            soldier.targetY = soldier.targetEnemy.y;
            this.moveTo(soldier, soldier.targetX, soldier.targetY, speed * 1.3);
            
            if (this.distance(soldier.x, soldier.y, soldier.targetEnemy.x, soldier.targetEnemy.y) < 30) {
              soldier.state = 'fighting';
            }
          }
          break;
          
        case 'fighting':
          if (soldier.targetEnemy && soldier.targetEnemy.hp > 0) {
            soldier.targetEnemy.hp -= soldier.attackPower * speed * 0.5;
            this.setData({ 'stats.fought': this.data.stats.fought + 1 });
            
            if (soldier.targetEnemy.hp <= 0) {
              for (var ki = 0; ki < this.entities.length; ki++) {
                if (this.entities[ki].id === soldier.targetEnemy.id) {
                  this.entities.splice(ki, 1);
                  break;
                }
              }
              this.setData({ 'stats.won': this.data.stats.won + 1 });
              soldier.targetEnemy = null;
              soldier.state = 'idle';
            }
          } else {
            soldier.targetEnemy = null;
            soldier.state = 'idle';
          }
          break;
      }
    }

    for (var en = 0; en < this.entities.length; en++) {
      var enemy = this.entities[en];
      if (enemy.type !== 'enemy') continue;
      
      if (enemy.hp <= 0) continue;
      
      var attackingAnt = null;
      for (var aa = 0; aa < this.entities.length; aa++) {
        var a2 = this.entities[aa];
        if ((a2.type === 'worker' || a2.type === 'soldier') && this.distance(enemy.x, enemy.y, a2.x, a2.y) < 60) {
          attackingAnt = a2;
          break;
        }
      }
      
      if (attackingAnt) {
        attackingAnt.hp -= enemy.attackPower * speed * 0.3;
        if (attackingAnt.hp <= 0) {
          // 通知蚁巢蚂蚁死亡
          this.onAntDeath(attackingAnt);
          
          for (var di = 0; di < this.entities.length; di++) {
            if (this.entities[di].id === attackingAnt.id) {
              this.entities.splice(di, 1);
              break;
            }
          }
        }
      } else {
        if (!enemy.wanderTarget || this.distance(enemy.x, enemy.y, enemy.wanderTarget.x, enemy.wanderTarget.y) < 40) {
          enemy.wanderTarget = {
            x: 100 + Math.random() * (width - 200),
            y: 100 + Math.random() * (height - 200)
          };
        }
        enemy.targetX = enemy.wanderTarget.x;
        enemy.targetY = enemy.wanderTarget.y;
        this.moveTo(enemy, enemy.targetX, enemy.targetY, speed * 0.5);
      }
    }

    var newEntities = [];
    for (var c = 0; c < this.entities.length; c++) {
      var entity = this.entities[c];
      if (entity.type === 'food' && entity.amount <= 0) continue;
      if (entity.type === 'enemy' && entity.hp <= 0) continue;
      // 处理死亡的蚂蚁
      if ((entity.type === 'worker' || entity.type === 'soldier') && entity.hp <= 0) {
        this.onAntDeath(entity);
        continue;
      }
      newEntities.push(entity);
    }
    this.entities = newEntities;

    var foodCount = 0;
    for (var f = 0; f < this.entities.length; f++) {
      if (this.entities[f].type === 'food') foodCount++;
    }
    if (foodCount < 30 && Math.random() < 0.06) {
      var newPos = this.getRandomPosition(120);
      var newZone = this.getZoneAt(newPos.x, newPos.y);
      this.entities.push({
        id: 'food_' + Date.now(),
        type: 'food',
        x: newPos.x,
        y: newPos.y,
        amount: 30 + Math.random() * 35,
        maxAmount: 65,
        materials: 5 + Math.random() * 10,
        color: newZone.id === 'forest' ? '#81C784' : newZone.id === 'water' ? '#64B5F6' : '#AED581',
        size: 15,
        zone: newZone
      });
    }

    var enemyCount = 0;
    for (var ne = 0; ne < this.entities.length; ne++) {
      if (this.entities[ne].type === 'enemy') enemyCount++;
    }
    if (enemyCount < 6 && Math.random() < 0.003) {
      var enemyPos = this.getRandomPosition(200, true);
      this.entities.push({
        id: 'enemy_' + Date.now(),
        type: 'enemy',
        x: enemyPos.x,
        y: enemyPos.y,
        hp: 130,
        maxHp: 130,
        attackPower: 20,
        speed: 0.6 + Math.random() * 0.3,
        angle: Math.random() * Math.PI * 2,
        state: 'wandering',
        wanderTarget: null,
        color: '#7B1FA2',
        size: 18
      });
    }

    this.updateEntityCount();
  },

  // 处理蚂蚁死亡
  onAntDeath: function(entity) {
    if (!app.globalData.gameData) return;
    
    if (entity.type === 'soldier') {
      // 兵蚁死亡，减少派遣数量和蚁群数量
      if (app.globalData.gameData.dispatch && app.globalData.gameData.dispatch.soldiers > 0) {
        app.globalData.gameData.dispatch.soldiers--;
        app.globalData.gameData.colony.ants.soldiers--;
        app.globalData.gameData.colony.population--;
      }
    } else if (entity.type === 'worker') {
      // 工蚁死亡，减少蚁群数量
      app.globalData.gameData.colony.ants.workers--;
      app.globalData.gameData.colony.population--;
    }
  },

  moveTo: function(entity, targetX, targetY, speed) {
    if (targetX === null || targetY === null) return;
    var dx = targetX - entity.x;
    var dy = targetY - entity.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 3) {
      entity.angle = Math.atan2(dy, dx);
      entity.x += (dx / dist) * entity.speed * speed;
      entity.y += (dy / dist) * entity.speed * speed;
      entity.x = Math.max(50, Math.min(this.worldWidth - 50, entity.x));
      entity.y = Math.max(50, Math.min(this.worldHeight - 50, entity.y));
    }
  },

  draw: function() {
    if (!this.ctx) return;
    var ctx = this.ctx;
    var width = this.worldWidth;
    var height = this.worldHeight;

    ctx.clearRect(0, 0, this.viewWidth, this.viewHeight);
    ctx.setFillStyle('#5D4037');
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    for (var g = 0; g < this.worldGrid.length; g++) {
      var cell = this.worldGrid[g];
      var cx = cell.x - this.scrollX;
      var cy = cell.y - this.scrollY;
      if (cx > -cell.w && cx < this.viewWidth && cy > -cell.h && cy < this.viewHeight) {
        ctx.setFillStyle(cell.zone.color);
        ctx.fillRect(cx, cy, cell.w - 2, cell.h - 2);
      }
    }

    for (var f = 0; f < this.entities.length; f++) {
      var food = this.entities[f];
      if (food.type !== 'food' || food.amount <= 0) continue;
      var fx = food.x - this.scrollX;
      var fy = food.y - this.scrollY;
      if (fx > -20 && fx < this.viewWidth + 20 && fy > -20 && fy < this.viewHeight + 20) {
        var foodSize = 6 + (food.amount / food.maxAmount) * 10;
        
        if (food.zone && food.zone.id === 'forest') {
          ctx.setFillStyle('#66BB6A');
          ctx.beginPath();
          ctx.arc(fx, fy, foodSize, 0, 2 * Math.PI);
          ctx.fill();
        } else if (food.zone && food.zone.id === 'water') {
          ctx.setFillStyle('#42A5F5');
          ctx.beginPath();
          ctx.arc(fx, fy, foodSize * 0.8, 0, 2 * Math.PI);
          ctx.fill();
        } else {
          ctx.setFillStyle('#FF8A65');
          ctx.beginPath();
          ctx.arc(fx, fy, foodSize, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
    }

    ctx.setStrokeStyle('rgba(255,193,7,0.4)');
    ctx.setLineWidth(2);
    for (var r = 0; r < this.entities.length; r++) {
      var ant = this.entities[r];
      if (ant.type === 'worker' && ant.state === 'returning') {
        ctx.beginPath();
        ctx.moveTo(ant.x - this.scrollX, ant.y - this.scrollY);
        ctx.lineTo(this.homeBase.x - this.scrollX, this.homeBase.y - this.scrollY);
        ctx.stroke();
      }
    }

    var hx = this.homeBase.x - this.scrollX;
    var hy = this.homeBase.y - this.scrollY;
    ctx.setFillStyle('rgba(139,195,74,0.3)');
    ctx.beginPath();
    ctx.arc(hx, hy, this.homeBase.safeRadius, 0, 2 * Math.PI);
    ctx.fill();
    
    ctx.setFillStyle('#4E342E');
    ctx.beginPath();
    ctx.arc(hx, hy, this.homeBase.radius + 8, 0, 2 * Math.PI);
    ctx.fill();
    
    ctx.setFillStyle('#5D4037');
    ctx.beginPath();
    ctx.arc(hx, hy, this.homeBase.radius, 0, 2 * Math.PI);
    ctx.fill();
    
    ctx.setFillStyle('#3E2723');
    ctx.beginPath();
    ctx.arc(hx, hy + 8, this.homeBase.radius * 0.4, 0, 2 * Math.PI);
    ctx.fill();

    ctx.font = 'bold 14px sans-serif';
    ctx.setFillStyle('#fff');
    ctx.setTextAlign('center');
    ctx.fillText('+' + this.data.colonyResources.food, hx - 25, hy - 25);
    ctx.fillText('+' + this.data.colonyResources.materials, hx + 25, hy - 25);

    for (var a = 0; a < this.entities.length; a++) {
      var entity = this.entities[a];
      var ex = entity.x - this.scrollX;
      var ey = entity.y - this.scrollY;
      if (ex > -30 && ex < this.viewWidth + 30 && ey > -30 && ey < this.viewHeight + 30) {
        if (entity.type === 'worker') {
          this.drawWorker(ctx, entity, ex, ey);
          if (entity.carrying.food > 0 || entity.carrying.materials > 0) {
            ctx.setFillStyle('#FFC107');
            ctx.beginPath();
            ctx.arc(ex - entity.size, ey - entity.size, 4, 0, 2 * Math.PI);
            ctx.fill();
          }
          if (entity.hp < entity.maxHp) {
            this.drawHealthBar(ctx, ex, ey - entity.size - 8, entity.hp, entity.maxHp);
          }
        } else if (entity.type === 'soldier') {
          this.drawSoldier(ctx, entity, ex, ey);
          if (entity.hp < entity.maxHp) {
            this.drawHealthBar(ctx, ex, ey - entity.size - 8, entity.hp, entity.maxHp);
          }
        } else if (entity.type === 'enemy') {
          this.drawEnemy(ctx, entity, ex, ey);
        }
      }
    }

    this.drawMinimap(ctx);
    ctx.draw();
  },

  drawWorker: function(ctx, ant, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ant.angle);
    
    var s = ant.size;
    
    // 6条腿
    ctx.setStrokeStyle('#3E2723');
    ctx.setLineWidth(1.5);
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, 0);
    ctx.lineTo(-s * 0.8, -s * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, 0);
    ctx.lineTo(-s * 0.8, s * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-s * 0.2, -s * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-s * 0.2, s * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.3, 0);
    ctx.lineTo(s * 0.3, -s * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.3, 0);
    ctx.lineTo(s * 0.3, s * 0.5);
    ctx.stroke();
    
    // 腹部
    ctx.setFillStyle('#4E342E');
    ctx.beginPath();
    ctx.arc(-s * 0.5, 0, s * 0.55, 0, 2 * Math.PI);
    ctx.fill();
    
    // 胸部
    ctx.setFillStyle(ant.color);
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.35, 0, 2 * Math.PI);
    ctx.fill();
    
    // 头部
    ctx.setFillStyle('#5D4037');
    ctx.beginPath();
    ctx.arc(s * 0.5, 0, s * 0.35, 0, 2 * Math.PI);
    ctx.fill();
    
    // 触角
    ctx.setStrokeStyle('#3E2723');
    ctx.setLineWidth(1);
    ctx.beginPath();
    ctx.moveTo(s * 0.7, -s * 0.1);
    ctx.lineTo(s * 1.2, -s * 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.7, s * 0.1);
    ctx.lineTo(s * 1.2, s * 0.4);
    ctx.stroke();
    
    // 眼睛
    ctx.setFillStyle('#000');
    ctx.beginPath();
    ctx.arc(s * 0.6, -s * 0.12, s * 0.08, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.6, s * 0.12, s * 0.08, 0, 2 * Math.PI);
    ctx.fill();
    
    ctx.restore();
  },

  drawSoldier: function(ctx, soldier, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(soldier.angle);
    
    var s = soldier.size;
    
    // 6条粗腿
    ctx.setStrokeStyle('#8B0000');
    ctx.setLineWidth(2);
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, 0);
    ctx.lineTo(-s * 1, -s * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, 0);
    ctx.lineTo(-s * 1, s * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-s * 0.3, -s * 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-s * 0.3, s * 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.4, 0);
    ctx.lineTo(s * 0.5, -s * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.4, 0);
    ctx.lineTo(s * 0.5, s * 0.6);
    ctx.stroke();
    
    // 腹部
    ctx.setFillStyle('#B71C1C');
    ctx.beginPath();
    ctx.arc(-s * 0.5, 0, s * 0.65, 0, 2 * Math.PI);
    ctx.fill();
    
    // 胸部
    ctx.setFillStyle(soldier.color);
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.4, 0, 2 * Math.PI);
    ctx.fill();
    
    // 头部
    ctx.setFillStyle('#C62828');
    ctx.beginPath();
    ctx.arc(s * 0.55, 0, s * 0.45, 0, 2 * Math.PI);
    ctx.fill();
    
    // 大颚
    ctx.setFillStyle('#4A0000');
    ctx.beginPath();
    ctx.moveTo(s * 0.9, -s * 0.15);
    ctx.lineTo(s * 1.4, -s * 0.3);
    ctx.lineTo(s * 1.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s * 0.9, s * 0.15);
    ctx.lineTo(s * 1.4, s * 0.3);
    ctx.lineTo(s * 1.2, 0);
    ctx.closePath();
    ctx.fill();
    
    // 触角
    ctx.setStrokeStyle('#4A0000');
    ctx.setLineWidth(1.5);
    ctx.beginPath();
    ctx.moveTo(s * 0.8, -s * 0.15);
    ctx.lineTo(s * 1.3, -s * 0.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.8, s * 0.15);
    ctx.lineTo(s * 1.3, s * 0.35);
    ctx.stroke();
    
    // 红色眼睛
    ctx.setFillStyle('#FF0000');
    ctx.beginPath();
    ctx.arc(s * 0.65, -s * 0.18, s * 0.1, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.65, s * 0.18, s * 0.1, 0, 2 * Math.PI);
    ctx.fill();
    
    ctx.restore();
  },

  drawEnemy: function(ctx, enemy, x, y) {
    var shake = Math.sin(Date.now() / 100) * 2;
    var sx = x + shake;
    var sy = y;
    var s = enemy.size;
    
    // 8条腿
    ctx.setStrokeStyle(enemy.color);
    ctx.setLineWidth(3);
    var legAngle = Math.sin(Date.now() / 150) * 0.3;
    for (var i = 0; i < 8; i++) {
      var baseAngle = (i * Math.PI / 4) + legAngle * (i % 2 === 0 ? 1 : -1);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(baseAngle) * s * 2, sy + Math.sin(baseAngle) * s * 2);
      ctx.stroke();
    }
    
    // 身体
    ctx.setFillStyle(enemy.color);
    ctx.beginPath();
    ctx.arc(sx, sy + s * 0.3, s * 0.7, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, sy - s * 0.4, s * 0.55, 0, 2 * Math.PI);
    ctx.fill();
    
    // 眼睛
    ctx.setFillStyle('#FF0000');
    for (var i = 0; i < 4; i++) {
      var eyeX = sx - 8 + i * 5;
      ctx.beginPath();
      ctx.arc(eyeX, sy - s * 0.6, 2, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.setFillStyle('#FFEB3B');
    ctx.beginPath();
    ctx.arc(sx - 5, sy - s * 0.65, 4, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + 5, sy - s * 0.65, 4, 0, 2 * Math.PI);
    ctx.fill();
    
    // 血条
    var hpPercent = enemy.hp / enemy.maxHp;
    ctx.setFillStyle('#333');
    ctx.fillRect(sx - 25, sy - s * 1.5, 50, 6);
    ctx.setFillStyle(hpPercent > 0.5 ? '#4CAF50' : hpPercent > 0.25 ? '#FF9800' : '#F44336');
    ctx.fillRect(sx - 25, sy - s * 1.5, 50 * hpPercent, 6);
  },

  drawHealthBar: function(ctx, x, y, hp, maxHp) {
    var width = 30;
    var height = 4;
    var hpPercent = hp / maxHp;
    
    ctx.setFillStyle('rgba(0,0,0,0.5)');
    ctx.fillRect(x - width / 2, y, width, height);
    
    var color = hpPercent > 0.5 ? '#4CAF50' : hpPercent > 0.25 ? '#FF9800' : '#F44336';
    ctx.setFillStyle(color);
    ctx.fillRect(x - width / 2, y, width * hpPercent, height);
  },

  drawMinimap: function(ctx) {
    var mmWidth = 90;
    var mmHeight = 90;
    var mmX = this.viewWidth - mmWidth - 10;
    var mmY = 10;
    var scaleX = mmWidth / this.worldWidth;
    var scaleY = mmHeight / this.worldHeight;
    
    ctx.setFillStyle('rgba(0,0,0,0.6)');
    ctx.fillRect(mmX, mmY, mmWidth, mmHeight);
    ctx.setStrokeStyle('#fff');
    ctx.setLineWidth(1);
    ctx.strokeRect(mmX, mmY, mmWidth, mmHeight);
    
    ctx.setFillStyle('#5D4037');
    ctx.beginPath();
    ctx.arc(mmX + this.homeBase.x * scaleX, mmY + this.homeBase.y * scaleY, 4, 0, 2 * Math.PI);
    ctx.fill();
    
    for (var i = 0; i < this.entities.length; i++) {
      var e = this.entities[i];
      if (e.type === 'worker') ctx.setFillStyle('#5D4037');
      else if (e.type === 'soldier') ctx.setFillStyle('#C62828');
      else if (e.type === 'food') ctx.setFillStyle('#8BC34A');
      else if (e.type === 'enemy') ctx.setFillStyle('#7B1FA2');
      else continue;
      
      ctx.beginPath();
      ctx.arc(mmX + e.x * scaleX, mmY + e.y * scaleY, 2, 0, 2 * Math.PI);
      ctx.fill();
    }
    
    var vpW = this.viewWidth * scaleX;
    var vpH = this.viewHeight * scaleY;
    ctx.setStrokeStyle('#fff');
    ctx.strokeRect(mmX + this.scrollX * scaleX, mmY + this.scrollY * scaleY, vpW, vpH);
  },

  onCanvasTouchStart: function(e) {
    if (e.touches.length === 1) {
      this.lastTouchX = e.touches[0].clientX;
      this.lastTouchY = e.touches[0].clientY;
      this.lastPanTime = Date.now();
    }
  },

  onCanvasTouchMove: function(e) {
    if (e.touches.length === 1) {
      var now = Date.now();
      if (now - this.lastPanTime < 100) return;
      
      var dx = e.touches[0].clientX - this.lastTouchX;
      var dy = e.touches[0].clientY - this.lastTouchY;
      
      this.scrollX = Math.max(0, Math.min(this.worldWidth - this.viewWidth, this.scrollX - dx));
      this.scrollY = Math.max(0, Math.min(this.worldHeight - this.viewHeight, this.scrollY - dy));
      
      this.lastTouchX = e.touches[0].clientX;
      this.lastTouchY = e.touches[0].clientY;
      this.lastPanTime = now;
    }
  },

  onCanvasTouchEnd: function(e) {
  },

  onModeChange: function(e) {
    this.setData({ 'dispatchConfig.patrolMode': e.currentTarget.dataset.mode });
    if (app.globalData.gameData) {
      app.globalData.gameData.dispatch = this.data.dispatchConfig;
    }
  }
});