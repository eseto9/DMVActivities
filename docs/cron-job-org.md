# Timer: cron-job.org starts the site's scheduled jobs

GitHub's own schedules run late or get skipped. So one free cron-job.org job calls GitHub every
10 minutes, and `.github/workflows/clock.yml` starts whatever is due:

| Workflow | When |
| --- | --- |
| Instagram posts | every 10 minutes |
| Weather file | every 3 hours, on the hour |
| Build list pages and publish | 09:20 UTC daily (4:20 AM Eastern in winter) |

The GitHub schedules in those workflows stay on as a backup. A double run does no harm.

## 1. GitHub token (only allowed to start workflows)

GitHub > Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token
(https://github.com/settings/personal-access-tokens/new)

- Name: `cron-job.org clock`
- Expiration: the longest offered. Put a reminder in your calendar for that date.
- Repository access: Only select repositories > `eseto9/DMVActivities`
- Repository permissions: **Actions: Read and write**. Nothing else.

Copy the token (starts with `github_pat_`). It is shown once.

## 2. cron-job.org job

Sign up free at https://console.cron-job.org/signup, then Cronjobs > Create cronjob.

**Common tab**
- Title: `DMVActivities clock`
- URL: `https://api.github.com/repos/eseto9/DMVActivities/actions/workflows/clock.yml/dispatches`
- Execution schedule: Every 10 minutes
- Notify me when execution fails: on

**Advanced tab**
- Request method: `POST`
- Headers (add three):
  - `Authorization` : `Bearer github_pat_...` (your token)
  - `Accept` : `application/vnd.github+json`
  - `X-GitHub-Api-Version` : `2022-11-28`
- Request body: `{"ref":"main"}`

Save, then use "Test run". A good answer is status 204 (or 200). Then
https://github.com/eseto9/DMVActivities/actions/workflows/clock.yml shows a new run.

## If it stops

- 401: the token expired or was mistyped. Make a new one (step 1) and paste it in the header.
- 404: the token cannot see the repository, or lacks Actions: Read and write.
- 422: the body is not exactly `{"ref":"main"}`.
