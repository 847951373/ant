/**
 * 游戏引擎 - 核心游戏逻辑
 * 模拟真实的蚂蚁生存系统
 */
class GameEngine {
  constructor(app) {
    this.app = app;
    this.gameLoop = null;
    this.tickInterval = 1000; // 1秒一个tick
    this.isRunning = false;
    
    // 游戏配置
    this.config = {
      // 蚂蚁种类配置
      antTypes: {
        queen: {
          name: '蚁后',
          foodConsumption: 5,      // 每小时消耗食物
          lifespan: 365 * 24,      // 寿命(小时) 约1年
          reproductionRate: 2,     // 每小时繁殖工蚁数量
          ability: '繁殖',
          power: 0
        },
        workers: {
          name: '工蚁',
          foodConsumption: 0.5,
          lifespan: 180 * 24,       // 约半年
          gatherCapacity: 2,       // 每小时采集量
          ability: '采集',
          power: 1
        },
        soldiers: {
          name: '兵蚁',
          foodConsumption: 1,
          lifespan: 200 * 24,
          defenseBonus: 2,
          attackBonus: 3,
          ability: '战斗',
          power: 5
        },
        nurses: {
          name: '护理蚁',
          foodConsumption: 0.6,
          lifespan: 150 * 24,
          careEfficiency: 0.3,    // 减少幼虫死亡率
          ability: '护理',
          power: 1
        },
        scouts: {
          name: '侦察蚁',
          foodConsumption: 0.8,
          lifespan: 120 * 24,
          exploreBonus: 1.5,       // 探索效率加成
          ability: '侦察',
          power: 2
        }
      },
      
      // 区域配置
      areas: {
        anthill: {
          id: 'anthill',
          name: '蚁穴',
          level: 1,
          safety: 100,
          description: '蚁群的家园，安全的避风港',
          resources: { food: 5, materials: 2 },
          dangers: [],
          capacity: 50,
          unlocked: true
        },
        underground: {
          id: 'underground',
          name: '地下隧道',
          level: 3,
          safety: 80,
          description: '幽暗的地下通道，充满未知',
          resources: { food: 15, materials: 10, pheromones: 3 },
          dangers: ['spider', 'beetle'],
          capacity: 100,
          unlocked: false,
          unlockCondition: { colonyLevel: 2 }
        },
        forest_floor: {
          id: 'forest_floor',
          name: '森林地表',
          level: 5,
          safety: 60,
          description: '枯叶覆盖的地面，食物丰富',
          resources: { food: 30, materials: 15, energy: 5 },
          dangers: ['bird', 'lizard'],
          capacity: 200,
          unlocked: false,
          unlockCondition: { colonyLevel: 3 }
        },
        meadow: {
          id: 'meadow',
          name: '草地',
          level: 8,
          safety: 50,
          description: '广阔的草原，机遇与危险并存',
          resources: { food: 50, materials: 20, royalJelly: 1 },
          dangers: ['frog', 'antlion'],
          capacity: 500,
          unlocked: false,
          unlockCondition: { colonyLevel: 5 }
        },
        garden: {
          id: 'garden',
          name: '人类花园',
          level: 12,
          safety: 30,
          description: '人类的花园，食物充足但危险',
          resources: { food: 100, materials: 50, energy: 20 },
          dangers: ['human', 'pesticide'],
          capacity: 1000,
          unlocked: false,
          unlockCondition: { technology: 'agriculture' }
        }
      },
      
      // 敌人配置
      enemies: {
        spider: { name: '蜘蛛', power: 10, hp: 50, attack: 5 },
        beetle: { name: '甲虫', power: 15, hp: 80, attack: 8 },
        bird: { name: '鸟类', power: 25, hp: 100, attack: 15 },
        lizard: { name: '蜥蜴', power: 20, hp: 70, attack: 12 },
        frog: { name: '青蛙', power: 12, hp: 40, attack: 6 },
        antlion: { name: '蚁狮', power: 30, hp: 150, attack: 20 },
        human: { name: '人类', power: 100, hp: 500, attack: 50 },
        pesticide: { name: '农药', power: 50, hp: 999, attack: 30 }
      },
      
      // 科技树
      technologies: {
        basic_collection: {
          name: '基础采集',
          description: '提升工蚁采集效率10%',
          cost: { pheromones: 10 },
          effect: { gatherBonus: 0.1 },
          unlock: ['advanced_foraging']
        },
        advanced_foraging: {
          name: '高级觅食',
          description: '解锁森林地表探索',
          cost: { pheromones: 30, materials: 20 },
          effect: { areaUnlock: 'forest_floor' },
          unlock: ['farming']
        },
        farming: {
          name: '农业技术',
          description: '解锁花园区域',
          cost: { pheromones: 50, materials: 50 },
          effect: { areaUnlock: 'garden' },
          unlock: []
        },
        soldier_training: {
          name: '战斗训练',
          description: '兵蚁攻击力+20%',
          cost: { pheromones: 25 },
          effect: { soldierAttackBonus: 0.2 },
          unlock: ['swarm_intelligence']
        },
        swarm_intelligence: {
          name: '群体智慧',
          description: '所有蚂蚁效率+15%',
          cost: { pheromones: 100 },
          effect: { allEfficiencyBonus: 0.15 },
          unlock: []
        }
      },
      
      // 成就配置
      achievements: {
        first_colony: { name: '初建家园', description: '创建第一个蚁巢', condition: { action: 'create_colony' } },
        population_100: { name: '蚁口兴旺', description: '蚁群数量达到100', condition: { population: 100 } },
        explorer: { name: '探索者', description: '发现5个区域', condition: { areas: 5 } },
        queen_mother: { name: '蚁后之母', description: '累计繁殖100只蚂蚁', condition: { totalBorn: 100 } },
        warrior: { name: '战士', description: '击败10只敌人', condition: { enemiesDefeated: 10 } }
      }
    };
  }

  // 加载状态
  loadState(gameData) {
    this.gameData = gameData;
  }

  // 获取游戏数据
  getGameData() {
    return this.app.globalData.gameData;
  }

  // 开始游戏循环
  startGameLoop() {
    if (this.isRunning) return;
    this.isRunning = true;

    this.gameLoop = setInterval(() => {
      this.tick();
    }, this.tickInterval);
  }

  // 停止游戏循环
  stopGameLoop() {
    if (this.gameLoop) {
      clearInterval(this.gameLoop);
      this.gameLoop = null;
    }
    this.isRunning = false;
  }

  // 游戏tick
  tick() {
    const data = this.getGameData();
    if (!data) return;

    const now = Date.now();
    const deltaTime = (now - data.gameTime.lastUpdate) / 1000; // 秒

    // 更新资源
    this.updateResources(deltaTime);
    
    // 更新蚁群
    this.updateColony(deltaTime);
    
    // 更新任务进度
    this.updateMissions(deltaTime);
    
    // 检查成就
    this.checkAchievements();
    
    // 更新统计
    data.statistics.totalPlayTime += deltaTime;
    
    // 更新游戏时间
    data.gameTime.lastUpdate = now;
    
    // 季节变化 (每小时)
    this.updateSeason();
    
    // 检查蚁巢升级条件
    this.checkColonyUpgrade();

    // 自动保存 (每60秒)
    if (now - this.app.globalData.lastSaveTime > 60000) {
      this.app.saveGameData();
    }
  }

  // 更新资源
  updateResources(deltaTime) {
    const data = this.getGameData();
    const rate = data.productionRate;
    const consumption = data.consumptionRate;
    const limit = data.storageLimit;
    const resources = data.resources;

    // 蚁后消耗
    const queenConsumption = this.config.antTypes.queen.foodConsumption * data.colony.ants.queen;
    // 工蚁消耗
    const workerConsumption = this.config.antTypes.workers.foodConsumption * data.colony.ants.workers;
    // 兵蚁消耗
    const soldierConsumption = this.config.antTypes.soldiers.foodConsumption * data.colony.ants.soldiers;
    // 护理蚁消耗
    const nurseConsumption = this.config.antTypes.nurses.foodConsumption * data.colony.ants.nurses;
    // 侦察蚁消耗
    const scoutConsumption = this.config.antTypes.scouts.foodConsumption * data.colony.ants.scouts;

    // 每秒消耗/产出
    const secondsPerHour = 3600;
    const hourFraction = deltaTime / secondsPerHour;

    // 更新食物
    const foodProduction = rate.food * hourFraction;
    const foodConsumption = (queenConsumption + workerConsumption + soldierConsumption + 
                            nurseConsumption + scoutConsumption) * hourFraction;
    resources.food = Math.max(0, Math.min(limit.food, resources.food + foodProduction - foodConsumption));

    // 更新材料
    resources.materials = Math.max(0, Math.min(limit.materials, 
      resources.materials + rate.materials * hourFraction));

    // 更新能量
    resources.energy = Math.max(0, Math.min(limit.energy,
      resources.energy + rate.energy * hourFraction));

    // 更新信息素 (工蚁产生)
    resources.pheromones = Math.min(limit.pheromones,
      resources.pheromones + rate.pheromones * hourFraction);

    // 检查食物短缺
    if (resources.food <= 0) {
      this.handleFamine();
    }
  }

  // 处理饥荒
  handleFamine() {
    const data = this.getGameData();
    const ants = data.colony.ants;

    // 优先饿死老弱病残
    if (ants.scouts > 0) {
      ants.scouts--;
      data.statistics.totalAntsDied++;
    } else if (ants.workers > 0) {
      ants.workers--;
      data.statistics.totalAntsDied++;
    } else if (ants.soldiers > 0) {
      ants.soldiers--;
      data.statistics.totalAntsDied++;
    }

    // 降低繁荣度和士气
    data.colony.prosperity = Math.max(0, data.colony.prosperity - 5);
    data.colony.morale = Math.max(0, data.colony.morale - 10);

    console.log('⚠️ 食物短缺！蚂蚁正在饿死...');
  }

  // 更新蚁群
  updateColony(deltaTime) {
    const data = this.getGameData();
    const ants = data.colony.ants;
    const hourFraction = deltaTime / 3600;

    // 蚁后繁殖
    if (ants.queen > 0 && data.resources.food > 50) {
      const newWorkers = Math.floor(this.config.antTypes.queen.reproductionRate * hourFraction);
      if (newWorkers > 0 && data.colony.population < data.colony.maxPopulation) {
        ants.workers += newWorkers;
        data.colony.population += newWorkers;
        data.statistics.totalAntsBorn += newWorkers;
      }
    }

    // 自然死亡 (每种蚂蚁有寿命)
    this.handleNaturalDeath(hourFraction);

    // 更新士气
    this.updateMorale(deltaTime);

    // 更新繁荣度
    this.updateProsperity(deltaTime);
  }

  // 处理自然死亡
  handleNaturalDeath(hourFraction) {
    const data = this.getGameData();
    const ants = data.colony.ants;
    const types = this.config.antTypes;

    // 计算每种蚂蚁的死亡率 (简化处理)
    for (const type of ['scouts', 'workers', 'soldiers', 'nurses']) {
      const deathChance = hourFraction / types[type].lifespan;
      const expectedDeaths = Math.floor(ants[type] * deathChance);
      if (expectedDeaths > 0 && ants[type] > 0) {
        const actualDeaths = Math.min(expectedDeaths, ants[type]);
        ants[type] -= actualDeaths;
        data.statistics.totalAntsDied += actualDeaths;
      }
    }

    // 更新总蚁口
    data.colony.population = Object.values(ants).reduce((a, b) => a + b, 0);
  }

  // 更新士气
  updateMorale(deltaTime) {
    const data = this.getGameData();
    const hourFraction = deltaTime / 3600;
    
    // 食物充足时士气上升
    const foodRatio = data.resources.food / data.storageLimit.food;
    if (foodRatio > 0.5) {
      data.colony.morale = Math.min(100, data.colony.morale + 0.5 * hourFraction);
    } else if (foodRatio < 0.2) {
      data.colony.morale = Math.max(0, data.colony.morale - 2 * hourFraction);
    }
  }

  // 更新繁荣度
  updateProsperity(deltaTime) {
    const data = this.getGameData();
    const hourFraction = deltaTime / 3600;

    // 基于蚁口和资源计算繁荣度
    const populationRatio = data.colony.population / data.colony.maxPopulation;
    const foodRatio = data.resources.food / data.storageLimit.food;
    const moraleRatio = data.colony.morale / 100;

    // 繁荣度缓慢增长
    if (populationRatio > 0.5 && foodRatio > 0.3 && moraleRatio > 0.5) {
      data.colony.prosperity = Math.min(100, data.colony.prosperity + 0.3 * hourFraction);
    } else if (populationRatio < 0.2 || foodRatio < 0.1) {
      data.colony.prosperity = Math.max(0, data.colony.prosperity - 0.5 * hourFraction);
    }
  }

  // 更新任务进度
  updateMissions(deltaTime) {
    const data = this.getGameData();
    const hourFraction = deltaTime / 3600;

    // 更新每日任务
    data.missions.dailyTasks.forEach(task => {
      if (task.completed) return;

      // 根据任务类型更新进度
      switch (task.id) {
        case 'daily_collect_food':
          task.progress = Math.min(task.target, data.statistics.totalFoodCollected);
          break;
        case 'daily_feed_ants':
          task.progress = Math.min(task.target, 
            Math.floor((data.storageLimit.food - data.resources.food) * 10));
          break;
      }

      // 检查完成
      if (task.progress >= task.target) {
        this.completeTask(task);
      }
    });
  }

  // 完成任务
  completeTask(task) {
    const data = this.getGameData();
    task.completed = true;

    // 发放奖励
    if (task.reward) {
      if (task.reward.food) data.resources.food += task.reward.food;
      if (task.reward.materials) data.resources.materials += task.reward.materials;
      if (task.reward.pheromones) data.resources.pheromones += task.reward.pheromones;
      if (task.reward.exp) data.player.experience += task.reward.exp;
    }

    // 添加到已完成列表
    data.missions.completed.push({
      ...task,
      completeTime: Date.now()
    });

    console.log(`✅ 任务完成: ${task.name}`);
  }

  // 检查成就
  checkAchievements() {
    const data = this.getGameData();
    const stats = data.statistics;
    const colony = data.colony;

    for (const [id, achievement] of Object.entries(this.config.achievements)) {
      if (data.achievements.unlocked.includes(id)) continue;

      let unlocked = false;

      switch (id) {
        case 'first_colony':
          unlocked = true; // 创建即解锁
          break;
        case 'population_100':
          unlocked = colony.population >= 100;
          break;
        case 'explorer':
          unlocked = data.exploration.totalExplored >= 5;
          break;
        case 'queen_mother':
          unlocked = stats.totalAntsBorn >= 100;
          break;
        case 'warrior':
          unlocked = (data.achievements.progress.enemiesDefeated || 0) >= 10;
          break;
      }

      if (unlocked) {
        data.achievements.unlocked.push(id);
        this.app.showToast(`🏆 成就解锁: ${achievement.name}`, 'success');
        this.app.playSound('achievement');
      }
    }
  }

  // 季节变化
  updateSeason() {
    const data = this.getGameData();
    const hoursPlayed = data.statistics.totalPlayTime / 3600;
    
    // 每168小时(一周)轮换季节
    const weekNumber = Math.floor(hoursPlayed / 168);
    const seasons = ['spring', 'summer', 'autumn', 'winter'];
    const newSeason = seasons[weekNumber % 4];

    if (data.gameTime.season !== newSeason) {
      data.gameTime.season = newSeason;
      this.handleSeasonChange(newSeason);
    }
  }

  // 季节变化影响
  handleSeasonChange(season) {
    const data = this.getGameData();
    const config = this.config;

    switch (season) {
      case 'spring':
        // 春季: 资源产出+20%
        data.productionRate.food *= 1.2;
        data.productionRate.materials *= 1.2;
        this.app.showToast('🌸 春天来临，万物复苏！资源产出+20%', 'none');
        break;
      case 'summer':
        // 夏季: 资源产出正常，蚁群活跃
        data.colony.morale += 10;
        this.app.showToast('☀️ 夏日炎炎，蚁群活跃！', 'none');
        break;
      case 'autumn':
        // 秋季: 储备季节，资源产出+50%
        data.productionRate.food *= 1.5;
        data.productionRate.materials *= 1.5;
        this.app.showToast('🍂 秋风送爽，储备季节！资源产出+50%', 'none');
        break;
      case 'winter':
        // 冬季: 资源产出-50%，消耗+30%
        data.productionRate.food *= 0.5;
        data.productionRate.materials *= 0.5;
        data.consumptionRate.food *= 1.3;
        this.app.showToast('❄️ 寒冬降临，注意储备食物！资源产出-50%', 'none');
        break;
    }
  }

  // 检查蚁巢升级
  checkColonyUpgrade() {
    const data = this.getGameData();
    const colony = data.colony;

    // 升级条件
    const upgrades = {
      2: { population: 50, prosperity: 30 },
      3: { population: 100, prosperity: 50 },
      4: { population: 200, prosperity: 60 },
      5: { population: 500, prosperity: 70 }
    };

    const nextLevel = colony.level + 1;
    if (upgrades[nextLevel]) {
      const req = upgrades[nextLevel];
      if (colony.population >= req.population && colony.prosperity >= req.prosperity) {
        this.upgradeColony(nextLevel);
      }
    }
  }

  // 升级蚁巢
  upgradeColony(newLevel) {
    const data = this.getGameData();
    data.colony.level = newLevel;
    data.colony.maxPopulation = Math.floor(data.colony.maxPopulation * 1.5);
    data.colony.nestLevel = newLevel;

    // 触发蚁巢升级任务回调
    this.app.showToast(`🎉 蚁巢升级！当前等级: ${newLevel}`, 'success');
    this.app.playSound('levelup');
  }

  // 探索新区域
  exploreArea(areaId) {
    const data = this.getGameData();
    const area = this.config.areas[areaId];

    if (!area || !area.unlocked) {
      return { success: false, message: '该区域尚未解锁' };
    }

    if (data.exploration.discoveredAreas.includes(areaId)) {
      return { success: false, message: '已探索过该区域' };
    }

    // 探索需要消耗资源
    const exploreCost = { food: 20, pheromones: 5 };
    for (const [resource, amount] of Object.entries(exploreCost)) {
      if (data.resources[resource] < amount) {
        return { success: false, message: `${resource}不足，无法探索` };
      }
    }

    // 扣除资源
    for (const [resource, amount] of Object.entries(exploreCost)) {
      data.resources[resource] -= amount;
    }

    // 发现新区域
    data.exploration.discoveredAreas.push(areaId);
    data.exploration.totalExplored++;
    data.exploration.currentArea = areaId;
    data.statistics.areasDiscovered++;

    // 记录成就进度
    data.achievements.progress.areasExplored = data.exploration.totalExplored;

    return {
      success: true,
      area: area,
      message: `发现新区域: ${area.name}`
    };
  }

  // 收集资源
  collectResource(areaId, resourceType) {
    const data = this.getGameData();
    const area = this.config.areas[areaId];

    if (!area) {
      return { success: false, message: '区域不存在' };
    }

    // 计算收集量
    const baseAmount = area.resources[resourceType] || 0;
    const workerBonus = data.colony.ants.workers * this.config.antTypes.workers.gatherCapacity;
    const techBonus = 1 + (data.technology.unlocked.includes('basic_collection') ? 0.1 : 0);

    const collectedAmount = Math.floor((baseAmount + workerBonus) * techBonus);

    // 添加资源
    data.resources[resourceType] += collectedAmount;
    data.resources[resourceType] = Math.min(
      data.resources[resourceType],
      data.storageLimit[resourceType]
    );

    // 更新统计
    if (resourceType === 'food') {
      data.statistics.totalFoodCollected += collectedAmount;
    }

    return {
      success: true,
      amount: collectedAmount,
      resourceType: resourceType,
      message: `收集了 ${collectedAmount} 单位 ${resourceType}`
    };
  }

  // 战斗系统
  battle(enemyId, troops) {
    const data = this.getGameData();
    const enemy = this.config.enemies[enemyId];

    if (!enemy) {
      return { success: false, message: '敌人不存在' };
    }

    // 计算己方战力
    let myPower = 0;
    let myHp = 0;

    for (const [antType, count] of Object.entries(troops)) {
      const config = this.config.antTypes[antType];
      if (config) {
        myPower += (config.power + config.attackBonus) * count;
        myHp += 50 * count; // 每只蚂蚁50HP
      }
    }

    // 应用科技加成
    if (data.technology.unlocked.includes('soldier_training')) {
      myPower *= 1.2;
    }
    if (data.technology.unlocked.includes('swarm_intelligence')) {
      myPower *= 1.15;
    }

    // 战斗结果
    const myAttack = myPower;
    const enemyAttack = enemy.attack;
    const myFinalHp = myHp - enemyAttack;
    const enemyFinalHp = enemy.hp - myAttack;

    if (enemyFinalHp <= 0) {
      // 胜利
      const reward = {
        food: Math.floor(Math.random() * 20) + 10,
        materials: Math.floor(Math.random() * 10) + 5
      };

      data.resources.food = Math.min(data.resources.food + reward.food, data.storageLimit.food);
      data.resources.materials = Math.min(data.resources.materials + reward.materials, data.storageLimit.materials);

      // 更新成就进度
      data.achievements.progress.enemiesDefeated = (data.achievements.progress.enemiesDefeated || 0) + 1;

      return {
        success: true,
        result: 'victory',
        casualties: myFinalHp <= 0 ? Math.ceil((myHp - myFinalHp) / 50) : 0,
        reward: reward,
        message: `击败了${enemy.name}！`
      };
    } else {
      // 失败
      const casualties = Math.ceil((myHp - myFinalHp) / 50);
      return {
        success: false,
        result: 'defeat',
        casualties: casualties,
        message: `战斗失败，损失${casualties}只蚂蚁`
      };
    }
  }

  // 研究科技
  researchTech(techId) {
    const data = this.getGameData();
    const tech = this.config.technologies[techId];

    if (!tech) {
      return { success: false, message: '科技不存在' };
    }

    if (data.technology.unlocked.includes(techId)) {
      return { success: false, message: '已解锁该科技' };
    }

    // 检查前置科技
    const prereqs = this.getPrerequisiteTechs(techId);
    for (const prereq of prereqs) {
      if (!data.technology.unlocked.includes(prereq)) {
        return { success: false, message: `需要先研究前置科技` };
      }
    }

    // 检查资源
    for (const [resource, amount] of Object.entries(tech.cost)) {
      if (data.resources[resource] < amount) {
        return { success: false, message: `${resource}不足` };
      }
    }

    // 扣除资源
    for (const [resource, amount] of Object.entries(tech.cost)) {
      data.resources[resource] -= amount;
    }

    // 解锁科技
    data.technology.unlocked.push(techId);

    // 应用效果
    if (tech.effect.gatherBonus) {
      data.productionRate.food *= (1 + tech.effect.gatherBonus);
    }
    if (tech.effect.areaUnlock) {
      const areaId = tech.effect.areaUnlock;
      this.config.areas[areaId].unlocked = true;
    }

    return {
      success: true,
      technology: tech,
      message: `研究成功: ${tech.name}`
    };
  }

  // 获取前置科技
  getPrerequisiteTechs(techId) {
    const prereqs = [];
    for (const [id, tech] of Object.entries(this.config.technologies)) {
      if (tech.unlock && tech.unlock.includes(techId)) {
        prereqs.push(id);
      }
    }
    return prereqs;
  }

  // 获取可研究科技列表
  getAvailableTechs() {
    const data = this.getGameData();
    const available = [];

    for (const [id, tech] of Object.entries(this.config.technologies)) {
      if (data.technology.unlocked.includes(id)) continue;

      // 检查前置科技
      const prereqs = this.getPrerequisiteTechs(id);
      let canResearch = prereqs.length === 0;
      for (const prereq of prereqs) {
        if (data.technology.unlocked.includes(prereq)) {
          canResearch = true;
          break;
        }
      }

      if (canResearch) {
        available.push({ id, ...tech });
      }
    }

    return available;
  }
}

module.exports = GameEngine;
