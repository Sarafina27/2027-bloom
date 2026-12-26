# Turns dist/index.html into the fragment the artifact host expects (no doctype/head/body; script after #root).
import re
h = open('dist/index.html').read()
js = re.search(r'<script type="module" crossorigin>(.*?)</script>', h, re.S).group(1)
css = re.search(r'<style rel="stylesheet" crossorigin>(.*?)</style>', h, re.S).group(1)
font = re.search(r'<link rel="stylesheet" href="https://fonts[^>]*>', h).group(0)
open('dist/bloom.html', 'w').write(f'<title>2027 Bloom</title>\n<meta name="claude:search" content="A private life planner with a vision wheel, vision board, goals, habits, daily planner, journal, Christian faith tracker, wellness log and budget.">\n{font}\n<style>{css}</style>\n<div id="root"></div>\n<script type="module">{js}</script>\n')
