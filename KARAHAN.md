# karahan-excel fork

This fork keeps the exact FortuneSheet engine that the karahan-excel project runs, so that a broken
upstream release, an unpublished npm package or a registry outage cannot leave that project unable
to install it.

- Base: upstream tag `v1.0.4` (`94346608877db4747406707a177c4b8f3bacdbf9`).
- Branch: `karahan/1.0.4`. `master` is left as the upstream mirror.

## Changes against `v1.0.4`

- **Turkish case-insensitive find/replace** (`packages/core/src/modules/searchReplace.ts`,
  `getSearchIndexArr`, `replace`, `replaceAll`). When the search ignores case, i, ı, I and İ are
  one letter: the native `toLowerCase` turns "İ" into "i̇" and `/i/i` does not match "İ", so
  "halit" missed "HALİT". The fold is loose on purpose ("linux" still finds "LINUX", "ısı" also
  finds "isi"). Pinned by `packages/core/test/utils/searchReplace-tr.test.ts`. Marked
  `PATCH(karahan-excel)` in the source.

## Release `v1.0.4-karahan.1`

The Release assets are the **npm-published tarballs**, not a build of this branch: rebuilding the
2022 toolchain later may not reproduce the published `dist/`.

| Asset | Package | Notes |
| --- | --- | --- |
| `fortune-sheet-core-1.0.4-karahan.1.tgz` | `@fortune-sheet/core` 1.0.4 | npm tarball with the Turkish search change applied to `dist/index.js` and `dist/index.esm.js` |
| `fortune-sheet-react-1.0.4.tgz` | `@fortune-sheet/react` 1.0.4 | npm tarball, unchanged |
| `fortune-sheet-formula-parser-0.2.13.tgz` | `@fortune-sheet/formula-parser` 0.2.13 | npm tarball, unchanged |
| `corbe30-fortune-excel-2.3.4.tgz` | `@corbe30/fortune-excel` 2.3.4 | npm tarball, unchanged (Excel import/export) |
| `SHA256SUMS` | | `sha256sum -c SHA256SUMS` |

How to switch a project to these assets: `docs/ops/fortunesheet-archive.md` in karahan-excel.

### Regenerating the assets

```bash
npm pack @fortune-sheet/core@1.0.4 @fortune-sheet/react@1.0.4 \
  @fortune-sheet/formula-parser@0.2.13 @corbe30/fortune-excel@2.3.4
mkdir core && tar -xzf fortune-sheet-core-1.0.4.tgz -C core
# the dist patch lives in karahan-excel: frontend/patches/@fortune-sheet+core+1.0.4.patch
(cd core/package && git apply -p4 /path/to/@fortune-sheet+core+1.0.4.patch)
mkdir out && npm pack --ignore-scripts --pack-destination out ./core/package
mv out/fortune-sheet-core-1.0.4.tgz fortune-sheet-core-1.0.4-karahan.1.tgz
sha256sum fortune-sheet-core-1.0.4-karahan.1.tgz fortune-sheet-react-1.0.4.tgz \
  fortune-sheet-formula-parser-0.2.13.tgz corbe30-fortune-excel-2.3.4.tgz > SHA256SUMS
```

The three unchanged tarballs must match the `integrity` hashes in karahan-excel's
`frontend/yarn.lock`, and the unpacked patched core must equal `node_modules/@fortune-sheet/core`
in karahan-excel's frontend container (`diff -r --exclude=node_modules`). A later change gets a new release, `v1.0.4-karahan.N`.
