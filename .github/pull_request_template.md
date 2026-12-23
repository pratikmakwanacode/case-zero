## Summary
<!-- Briefly describe what this PR changes and why. -->

## Verification Checklist
- [ ] No secrets (`OPENROUTER_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) in `frontend/` or `frontend/dist/`
- [ ] Public case endpoints (`/api/cases`, `/api/cases/:caseId`, `/api/demo/case`) exclude `case_rubrics`, `private_answer_data`, and `case_clue_links`
- [ ] `frontend` `npm run build` / `npm run audit:bundle` passed
- [ ] `backend` `npm test` passed
