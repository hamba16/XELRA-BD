# Active deployment decision

**Date:** 5 December 2026  
**Scope:** frontend hosting, synthetic profiles, Cloudflare support services

## Decision

- Vercel is the sole frontend deployment. `main` is the production source branch.
- Hosted Preview deployments are retired. Synthetic profiles and sample workflows are available only in local Vite development and never authenticate to Supabase or Auth0.
- Cloudflare remains available for the authenticated file Worker and private R2 buckets. The production Worker trusts the Vercel application origin only.
- Cloudflare Pages and Netlify are not frontend deployment targets.
- Custom-domain, DNS, and related cutover work is paused.
- Cloudflare operations Cron and Graph mail remain disabled until alert delivery, mailbox authorization, and verified backup evidence are accepted.

This active user decision supersedes the hosting and Preview recommendations in the dated blueprint and older runbook sections. The other blueprint requirements remain in force. Do not edit the supplied source blueprint to imply that the original recommendation changed.

## Delivery boundary

Vercel's Git integration builds and deploys `main`; GitHub CI remains responsible for test, type, build, and infrastructure checks. Do not add a second frontend deployment job. A future release must pass the required checks before merging to `main`.

Cloudflare Worker/R2 changes are backend support work. They do not authorize Cloudflare Pages deployment, custom-domain setup, DNS changes, or activation of operational schedules.
