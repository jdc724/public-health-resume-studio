#!/usr/bin/env bash
# Checks every PDF in samples/ against PDF/UA-1 with veraPDF. Needs Java, curl and unzip.
set -euo pipefail
cd "$(dirname "$0")/.."
tool="${VERAPDF_DIR:-node_modules/.cache/verapdf}"
if [ ! -x "$tool/verapdf" ]; then
  tmp="$(mktemp -d)"
  curl -fsSL -o "$tmp/v.zip" https://software.verapdf.org/rel/verapdf-installer.zip
  unzip -q "$tmp/v.zip" -d "$tmp"
  mkdir -p "$tool"
  cat > "$tmp/auto.xml" <<XML
<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<AutomatedInstallation langpack="eng">
<com.izforge.izpack.panels.htmlhello.HTMLHelloPanel id="welcome"/>
<com.izforge.izpack.panels.target.TargetPanel id="install_dir"><installpath>$(cd "$tool" && pwd)</installpath></com.izforge.izpack.panels.target.TargetPanel>
<com.izforge.izpack.panels.packs.PacksPanel id="sdk_pack_select"><pack index="0" name="veraPDF GUI" selected="true"/><pack index="1" name="veraPDF Batch files" selected="true"/></com.izforge.izpack.panels.packs.PacksPanel>
<com.izforge.izpack.panels.install.InstallPanel id="install"/>
<com.izforge.izpack.panels.finish.FinishPanel id="finish"/>
</AutomatedInstallation>
XML
  java -jar "$tmp"/verapdf-*/verapdf-izpack-installer-*.jar "$tmp/auto.xml" > /dev/null
  rm -rf "$tmp"
fi
result="$("$tool/verapdf" -f ua1 --format text samples/*.pdf || true)"
passed="$(grep -c '^PASS' <<< "$result" || true)"
total="$(ls samples/*.pdf | wc -l | tr -d ' ')"
echo "$passed of $total PDFs pass PDF/UA-1."
if [ "$passed" != "$total" ]; then
  grep -v '^PASS' <<< "$result"
  exit 1
fi
