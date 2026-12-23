# CASE ZERO — Pre-Launch Ship & Verification Notes

Run these 4 verification commands right before submitting or presenting **CASE ZERO v1.0.0**:

1. **Full Monorepo Gate** *(Zero-Trust + Hygiene Audit + 20 Backend Tests + Production Bundle Audit)*:
   ```bash
   npm run check:all
   ```

2. **Zero-Trust Security Boundary Check**:
   ```bash
   npm run check:security
   ```

3. **Live Deployed API Smoke Verification** *(from `backend/`)*:
   ```bash
   cd backend && TARGET_URL=<live-api-url> npm run verify:deploy
   ```

4. **Release Tag Dry-Run & Confirmation**:
   ```bash
   npm run release:check
   # Or to create the annotated v1.0.0 git tag on a clean working tree:
   node scripts/releaseTag.js --confirm
   ```
