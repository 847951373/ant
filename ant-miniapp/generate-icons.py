# -*- coding: utf-8 -*-
"""
蚂蚁世界 - 一键生成图标脚本
直接运行此脚本生成所有需要的图标
"""

import os
import sys

# 尝试导入PIL
try:
    from PIL import Image, ImageDraw, ImageFont
    HAS_PIL = True
except ImportError:
    HAS_PIL = False
    print("PIL未安装，将创建占位符...")

# 图标配置
ICONS = [
    ('home', '🏠'),
    ('home-active', '🏠'),
    ('colony', '🐜'),
    ('colony-active', '🐜'),
    ('mission', '📋'),
    ('mission-active', '📋'),
    ('map', '🗺️'),
    ('map-active', '🗺️'),
    ('mine', '👤'),
    ('mine-active', '👤'),
]

def create_icon_pil(filename, emoji, active=False):
    """使用PIL创建图标"""
    size = 81
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # 颜色
    if active:
        bg_color = (255, 179, 0, 255)  # 金色
        border_color = (255, 152, 0, 255)
    else:
        bg_color = (93, 64, 55, 255)   # 棕色
        border_color = (141, 110, 99, 255)
    
    # 画圆形背景
    margin = 2
    draw.ellipse([margin, margin, size-margin-1, size-margin-1], fill=bg_color)
    draw.ellipse([margin, margin, size-margin-1, size-margin-1], outline=border_color, width=2)
    
    # 尝试添加emoji (如果有字体支持)
    try:
        # 使用默认字体
        font_size = 36
        try:
            font = ImageFont.truetype("seguiemj.ttf", font_size)
        except:
            font = ImageFont.load_default()
        
        # 获取emoji文本大小
        bbox = draw.textbbox((0, 0), emoji, font=font)
        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]
        
        # 居中绘制
        x = (size - text_width) // 2
        y = (size - text_height) // 2 - 5
        draw.text((x, y), emoji, font=font)
    except Exception as e:
        # 如果emoji绘制失败，添加一个简单标记
        draw.text((size//2 - 10, size//2 - 10), "?", fill=(255, 255, 255, 255))
    
    # 保存
    img.save(filename, 'PNG')
    print(f"✓ Created: {filename}")

def create_placeholder(filename, active=False):
    """创建占位符文件"""
    # 创建一个最小的PNG文件 (1x1透明像素)
    png_data = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82'
    
    with open(filename, 'wb') as f:
        f.write(png_data)
    print(f"✓ Created placeholder: {filename}")

def main():
    # 获取脚本目录
    script_dir = os.path.dirname(os.path.abspath(__file__))
    icons_dir = os.path.join(script_dir, 'assets', 'icons')
    
    # 创建目录
    os.makedirs(icons_dir, exist_ok=True)
    
    print("=" * 50)
    print("🐜 蚂蚁世界 - 图标生成器")
    print("=" * 50)
    
    if HAS_PIL:
        print("✓ PIL已安装，开始生成图标...")
        for name, emoji in ICONS:
            filename = os.path.join(icons_dir, f'{name}.png')
            active = 'active' in name
            create_icon_pil(filename, emoji, active)
    else:
        print("✗ PIL未安装，创建占位符...")
        print("\n如需生成正式图标，请运行:")
        print("  pip install Pillow")
        print("  python generate-icons.py")
        print()
        for name, _ in ICONS:
            filename = os.path.join(icons_dir, f'{name}.png')
            create_placeholder(filename)
    
    print()
    print("=" * 50)
    print("图标生成完成!")
    print(f"图标目录: {icons_dir}")
    print("=" * 50)
    
    # 打印下一步提示
    print("\n下一步:")
    print("1. 将生成的PNG文件复制到微信开发者工具")
    print("2. 或运行 python generate-icons.py 生成正式图标")
    print("3. 或下载图标后放入 assets/icons/ 目录")

if __name__ == '__main__':
    main()
