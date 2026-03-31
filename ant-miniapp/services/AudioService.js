/**
 * 音效服务
 */
class AudioService {
  constructor() {
    this.sounds = {};
    this.currentBgm = null;
    this.bgmVolume = 0.3;
    this.sfxVolume = 1;
  }

  /**
   * 初始化音效
   */
  init() {
    // 预加载常用音效
    this.preloadSounds([
      'click',
      'collect',
      'battle',
      'victory',
      'defeat',
      'levelup',
      'achievement',
      'warning'
    ]);
  }

  /**
   * 预加载音效
   */
  preloadSounds(soundNames) {
    soundNames.forEach(name => {
      const audio = wx.createInnerAudioContext();
      audio.src = `assets/sounds/${name}.mp3`;
      audio.preload = true;
      this.sounds[name] = audio;
    });
  }

  /**
   * 播放音效
   */
  play(soundName, loop = false) {
    const audio = this.sounds[soundName];
    if (audio) {
      audio.volume = this.sfxVolume;
      audio.loop = loop;
      audio.play();
    }
  }

  /**
   * 停止音效
   */
  stop(soundName) {
    const audio = this.sounds[soundName];
    if (audio) {
      audio.stop();
    }
  }

  /**
   * 播放背景音乐
   */
  playBgm(bgmName = 'bgm_main') {
    if (this.currentBgm) {
      this.currentBgm.stop();
    }
    
    this.currentBgm = wx.createInnerAudioContext();
    this.currentBgm.src = `assets/sounds/${bgmName}.mp3`;
    this.currentBgm.volume = this.bgmVolume;
    this.currentBgm.loop = true;
    this.currentBgm.play();
  }

  /**
   * 停止背景音乐
   */
  stopBgm() {
    if (this.currentBgm) {
      this.currentBgm.stop();
      this.currentBgm = null;
    }
  }

  /**
   * 设置BGM音量
   */
  setBgmVolume(volume) {
    this.bgmVolume = volume;
    if (this.currentBgm) {
      this.currentBgm.volume = volume;
    }
  }

  /**
   * 设置音效音量
   */
  setSfxVolume(volume) {
    this.sfxVolume = volume;
  }
}

module.exports = AudioService;
