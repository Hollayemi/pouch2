Pouch: PRD refactor
===================
Extract at the repo root (it overwrites and adds files, keeping paths), then delete the files
listed in DELETE_THESE_FILES.txt (the old pocket model and its screens).

  unzip -o pouch-prd-refactor.zip -d <your-repo>
  xargs -a DELETE_THESE_FILES.txt rm -rf        # run from the repo root
  npm run check:domain                          # 34 domain checks
  npx expo start

No new dependencies. Read docs/PRD_ALIGNMENT.md for how the app maps to the PRD and for the assumptions
made where the PRD leaves decisions open.
