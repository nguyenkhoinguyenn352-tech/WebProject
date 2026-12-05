# Work Logger – Activity Grouping upgrade

This ZIP adds a simple, user-specific Group Management feature and report aggregation by group + activity name. It is based on the `WebProject-main.zip` provided for the upgrade.

## Before installation

1. Keep your current Git branch `feature/activity-grouping` checked out in WebStorm.
2. **Do not delete your local `backend/.env` or `.git` folder.** Neither is included in this ZIP.
3. Copy the ZIP's files into the **existing WebProject root**, allowing matching source files to be replaced. Do **not** copy it into a second nested `WebProject` directory.
4. Commit only code, not `.env`, database credentials, SQL dumps, or other secrets.

## Database: required **before running the updated application**

The existing database must be upgraded once. Without the migration, the new backend requests will fail because `activity_groups`, `work_logs.group_id`, and `work_logs.activity_name` do not exist.

- **Do not run the migration on Railway production yet.** First create/verify a backup and ideally test on a separate MySQL database.
- In your SQL client, connect to the **correct database** (in the earlier Railway screenshots, the tables were under `work_logger`, not `railway`).
- Run `SELECT DATABASE();` first and confirm the intended schema. If needed, explicitly select it using `USE work_logger;` for that environment.
- For an **existing** database with the original five tables, execute `database/migrations/001_activity_grouping.sql` **exactly once**.
- For a **fresh empty** database, use the updated `database/schema.sql` instead, **not** the migration after it.
- MySQL DDL is not automatically rolled back if a later statement fails. Check the tables/columns before retrying after a partial failure.

After migration, check these read-only queries:

```sql
SHOW TABLES LIKE 'activity_groups';
SHOW COLUMNS FROM scheduled_items LIKE 'group_id';
SHOW COLUMNS FROM work_logs LIKE 'group_id';
SHOW COLUMNS FROM work_logs LIKE 'activity_name';
```

Existing tasks and work logs remain ungrouped; nothing is deleted or automatically assigned to a group. Removing a group keeps its work logs/scheduled tasks and sets their `group_id` to NULL.

## Start and use

- In `backend`, install dependencies if needed: `npm install` then run `npm start`. Local database credentials must stay in your own private `.env`.
- Open `frontend-app/app.html` using the same local workflow as before (HTTP/local hosting). Google login still requires your existing OAuth configuration.
- **Groups:** create a course/project, choose a name and optional group code.
- **Scheduled Tasks:** optionally choose a Group. If you select that Scheduled Task while recording work, its Group and title can prefill the log's Group and activity name.
- **Work Logs:** optionally select a Group. When a Group is selected, **Activity Name** is required. Use the same activity name across sessions (e.g. `Deliver Lectures`) so they aggregate. Description remains the details of that particular session.
- **Reports:** select a date range as before. Grouped logs are aggregated under group code/name and activity name, with total hours and individual session details. Logs without Group stay in category/subcategory reports.
- **Copy:** each group or ungrouped category has its own Copy button. Clipboard access needs HTTPS or localhost.

## Example

Under Group `COS10009`, record `Deliver Lectures` for 2h on three different dates, and `Grading Assignments` for 3h once. The Group report should display:

- COS10009: **9 hours** total
- Deliver Lectures: **6 hours (3 sessions)**
- Grading Assignments: **3 hours (1 session)**

Work logs without any group remain in the original category reports.

## Testing

Run the dependency-free syntax/unit tests from the project root:

```bash
node --test tests/grouping.test.mjs tests/models.test.mjs
```

The tests cover access validation, grouping math, Copy text, ordinary ungrouped reports, empty reports, and HTML escaping. They **do not** replace a real MySQL migration test or an end-to-end login/API test against your environment. Before deploying, verify group CRUD, linking, Reports & Copy, multiple user accounts, and old records with a non-production database.

## Deployment order

1. Test migration and code in a development environment.
2. Take a verified backup of production `work_logger`.
3. Run the migration on production `work_logger` once.
4. Deploy the updated backend and frontend **together**.
5. Verify login, Group CRUD, ungrouped and grouped reports, Copy, and account isolation.
6. If a deployment fails, **do not assume reverting code also reverses database changes**. Preserve the backup and assess schema state first.

**Security note:** A Railway MySQL password appeared in an earlier screenshot. Rotate that credential and update the Vercel backend connection settings as a coordinated step. Avoid exposing database URLs/secrets in GitHub, images, or this ZIP.
