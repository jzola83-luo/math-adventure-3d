#!/bin/sh
cd "$(dirname "$0")" || exit 1
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python build.py -- "$@"
