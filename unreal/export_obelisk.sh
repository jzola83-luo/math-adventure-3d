#!/bin/bash
set -eu
cd "$(dirname "$0")"
export RUIN_EXPORT_DIR="$PWD"
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
cat > "$scratch/RuinCity.uproject" <<'JSON'
{"FileVersion":3,"Plugins":[{"Name":"PythonScriptPlugin","Enabled":true},{"Name":"GeometryScripting","Enabled":true},{"Name":"GLTFExporter","Enabled":true}]}
JSON
editor="${UE_EDITOR:-/Users/Shared/Epic Games/UE_5.8/Engine/Binaries/Mac/UnrealEditor-Cmd}"
"$editor" "$scratch/RuinCity.uproject" -run=pythonscript "-script=$PWD/build_obelisk.py" -NullRHI -NoShaderCompile -NoSound -NoSplash -Unattended
