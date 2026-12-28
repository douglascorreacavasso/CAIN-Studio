# -*- mode: python ; coding: utf-8 -*-


a = Analysis(
    ['R19/desktop/desktop.py'],
    pathex=['R19/desktop'],
    binaries=[],
    datas=[("CAIN-R19.html", "."),("CAIN-R18.html", "."),("CAIN-R17.html", "."),('R19/interface/*', '.'), ('R19/motores/*', '.'),('planning', 'planning')],
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=['torch', 'PyQt6', 'matplotlib', 'scipy', 'tensorflow', 'pandas'],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='CAIN-Studio-R24',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=['cain.ico'],
)
coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='CAIN-Studio-R24',
)

