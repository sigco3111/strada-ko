"""Build a local WOFF subset from the upstream, separately provided Noto Sans KR."""
from pathlib import Path
from sys import argv
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
font = TTFont(argv[1])
for record in font['name'].names:
    if record.nameID in (1, 4, 6, 16, 25):
        value = record.toUnicode().replace('Noto Sans KR', 'Strada Hangul').replace('NotoSansKR', 'StradaHangul')
        record.string = value.encode(record.getEncoding(), errors='replace')

sources = [root / 'index.html', root / 'tools' / 'portable.mjs', *(root / 'src').glob('*.js')]
chars = {char for path in sources for char in path.read_text(encoding='utf-8')
         if '\uac00' <= char <= '\ud7a3' or '\u1100' <= char <= '\u11ff' or '\u3130' <= char <= '\u318f'}
options = subset.Options()
options.name_IDs = ['*']
subsetter = subset.Subsetter(options=options)
subsetter.populate(text=''.join(sorted(chars)))
subsetter.subset(font)
font.flavor = 'woff'
font.save(root / 'src' / 'fonts' / 'StradaHangul.woff')
