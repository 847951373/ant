# -*- coding: utf-8 -*-
"""
蚂蚁世界 - 在线下载图标脚本
从公开图标库下载图标
"""

import os
import urllib.request
import urllib.error

# 图标URL (使用公开的emoji图片)
ICONS = {
    'home.png': 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f3e0.png',
    'home-active.png': 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f3e0.png',
    'colony.png': 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f41c.png',
    'colony-active.png': 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f41c.png',
    'mission.png': 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f4cb.png',
    'mission-active.png': 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f4cb.png',
    'map.png': 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f30d.png',
    'map-active.png': 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f30d.png',
    'mine.png': 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f464.png',
    'mine-active.png': 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f464.png',
}

def download_icon(url, filename):
    """下载单个图标"""
    try:
        print(f"下载: {filename}...")
        urllib.request.urlretrieve(url, filename)
        print(f"✓ 成功: {filename}")
        return True
    except Exception as e:
        print(f"✗ 失败: {filename} - {e}")
        return False

def main():
    # 获取脚本目录
    script_dir = os.path.dirname(os.path.abspath(__file__))
    icons_dir = os.path.join(script_dir, 'assets', 'icons')
    
    # 创建目录
    os.makedirs(icons_dir, exist_ok=True)
    
    print("=" * 50)
    print("🐜 蚂蚁世界 - 在线下载图标")
    print("=" * 50)
    
    success_count = 0
    for filename, url in ICONS.items():
        filepath = os.path.join(icons_dir, filename)
        if download_icon(url, filepath):
            success_count += 1
    
    print()
    print("=" * 50)
    print(f"下载完成! 成功: {success_count}/{len(ICONS)}")
    print("=" * 50)

if __name__ == '__main__':
    main()
