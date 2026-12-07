# Taliin Tuurai - Blender integration

This branch prepares headless Blender in GitHub Actions and provides an asset inspection pipeline. It does not contain a production Mongolian horse or the complete Horse Studio web application. Existing Next.js/Nuxt workflows are unchanged.

## CI
Open Actions > Horse Studio - Blender asset pipeline. The workflow runs for relevant changes to this integration branch. Once the workflow is on the default branch, it can also be manually dispatched. It installs a pinned Blender 4.5.17 Linux release from Blender's official distribution, verifies the published checksum, downloads the attributed CC BY 4.0 development horse, inspects the source, imports and re-exports it, renders review frames, and uploads the output and diagnostics. Public GitHub-hosted standard runners are intended; no API key or paid provider is configured.

Expected artifact: horse-asset-review, containing the editable imported .blend, exported .glb, attribution, structural JSON, four views and gait frame sequences. A successful run is NOT visual or production approval. Failed runs may only contain diagnostics. Review asset licensing, anatomy, animation and export differences before accepting the result.

## Local Blender on macOS
Install Blender from https://www.blender.org/download/. Clone this repository and check out horse-studio/blender-pipeline. Download the source GLB from the URL in assets/horse/CREDITS.md to source/bay-horse.glb. Run from the repository root:
```sh
mkdir -p output
cp assets/horse/CREDITS.md output/CREDITS.md
python3 tools/inspect_glb.py source/bay-horse.glb --output output/source-structural.json
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/horse_pipeline.py -- --source source/bay-horse.glb --out output --frames 8 --license-note 'Bay Horse by vinish.dev, CC BY 4.0; imported, re-exported and rendered'
python3 tools/inspect_glb.py output/horse-imported.glb --output output/export-structural.json
```
This is a script-based connection, not live remote access to a running Blender application. Do not expose a local MCP server to the public internet. Live interaction requires a compatible local MCP client and a running Blender instance.

## Release gates
Review rendered silhouettes against authentic Mongolian reference photographs; correct anatomy and skinning; obtain reference-based missing gait clips; measure stride and contact timing; add correct coat materials; validate in the browser studio; benchmark on target hardware. No full-game integration until these gates pass. Source code and workflow are not a claim of visual quality.
