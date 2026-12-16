{runCommand}:
runCommand "plymouth-pollen" {} ''
  theme="$out/share/plymouth/themes/pollen"
  install -Dm644 -t "$theme" ${./pollen}/*
  substituteInPlace "$theme/pollen.plymouth" \
    --replace-fail /usr/share/plymouth/themes/pollen "$theme"
''
