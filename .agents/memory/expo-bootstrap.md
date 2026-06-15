---
name: Expo artifact bootstrap workaround
description: createArtifact() fails for expo type because bootstrap.js is CJS but workspace root has "type":"module".
---

## Rule
Do NOT call `createArtifact({ artifactType: "expo", ... })` in this workspace. Use the manual bootstrap flow instead.

**Why:** The artifacts skill ships two bootstrap files:
- `bootstrap.js` — CommonJS (`require()`), used by `createArtifact()` callback
- `bootstrap-legacy.js` — ESM (`import`), callable directly from bash

Because the workspace root `package.json` has `"type": "module"`, Node treats all `.js` files as ESM. Running `bootstrap.js` via `createArtifact()` throws `ReferenceError: require is not defined`.

**How to apply:**
1. Run `node .local/skills/artifacts/bootstrap-legacy.js expo --slug=<slug> --title="<title>"` from bash to scaffold the files.
2. Manually create `.replit-artifact/artifact.toml` via bash (`cat > ... << 'EOF'`).
3. Write the same content to `.replit-artifact/artifact.edit.toml` using the write tool.
4. Call `verifyAndReplaceArtifactToml({ tempFilePath, artifactTomlPath })` to register.
5. Fix package name to `@workspace/<slug>` (bootstrap-legacy sets it to just `<slug>`).
