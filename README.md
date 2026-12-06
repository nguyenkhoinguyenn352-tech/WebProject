# Work Logger

**Lecturer Activity Tracking & Reporting**
*Record activities. Track hours. Simplify reports.*

Developed by **Dat & Nguyen** for a Web Development project.

## 1. Application Idea & Target Audience

Work Logger is a web application designed for **university lecturers** who need to organize their planned activities, record completed work, track working hours, and prepare periodic reports.

Lecturers may be responsible for classes, meetings, projects, and other academic activities. Recording these activities manually can take time, especially when preparing monthly reports. Work Logger provides one place to manage this information and generate reports more conveniently.

## 2. Main Features & Functionality

- **Google Sign-In:** Authorized users can sign in with their Google accounts.
- **Dashboard:** View an overview of scheduled tasks and work logs.
- **Groups:** Create, edit, and delete course/project groups (e.g. COS10009 or a research project). A group code is optional.
- **Scheduled Tasks:** Create, view, edit, and delete planned activities, optionally assigning them to a group.
- **Work Logs:** Record completed activities with dates, hours, categories, descriptions, an optional group, and an activity name (e.g. Deliver Lectures). Users can edit or delete records.
- **Reports & Copy:** Select a date range and generate reports from Work Logs. Grouped records are summarized by course/project and activity name; ungrouped records retain the original category reports. Both report types have Copy buttons.
- **User-Specific Data Access:** Authenticated users can access their own records; protected backend requests use JWT authentication and user-specific database queries.

**Important:** Scheduled Tasks are for planning, while Work Logs record completed work. Reports are generated from **Work Logs**, not from Scheduled Tasks.

## 3. How to Access & Test the Application

**Live website:** https://webproject-frontend-app-2jtd.vercel.app/

### Before testing

- Use a modern web browser on a computer or mobile device.
- Sign in using a **Google account authorized for this project**. Access is currently restricted to approved accounts. If your account is not authorized, please contact the project team to arrange testing access.

### Step-by-step testing guide

1. **Sign in**
   - Open the live website and choose Google Sign-In.
   - After a successful login, you will reach the Work Logger dashboard.

2. **Explore the Dashboard**
   - Review the overview of your scheduled tasks and recorded work.
   - Use the navigation menu to open the main features.

3. **Test Groups**
   - Open **Groups**, create a **Course** named `Programming` with group code `COS10009`.
   - Edit the group name to test updates. Keep it for the next steps.

4. **Test Scheduled Tasks**
   - Open **Scheduled Tasks** from the navigation menu.
   - Enter a task title and the available scheduling information (such as type, category, and dates/times). Optionally select the new `COS10009` group; then add the task.
   - Confirm that it appears in **Your Schedule**.
   - Try **Edit** to update it and **Delete** to remove a test task.

5. **Test Work Logs**
   - Open **Work Logs**.
   - Enter a work date, hours, category/subcategory, and description. Select group `COS10009` and type activity name `Deliver Lectures`.
   - Create a second log in the same group with the same activity name and a different date. Those hours will be combined in the group report.
   - Add the work log and confirm that it appears under **Recorded Work**.
   - Try **Edit** and **Delete** to check record management.

6. **Test Reports & Copy**
   - Open **Reports**.
   - Choose a **From** and **To** date range that includes the date of your saved work log.
   - Click **Generate Report**.
   - Confirm the `COS10009` group totals the hours of the two Deliver Lectures logs; other ungrouped logs still appear under their original categories.
   - Click **Copy** on the group report or an ungrouped category report, then paste the copied text into a text editor to verify the result.

7. **Log out**
   - Use **Logout** in the navigation menu when you have finished testing.

**Testing tip:** To see results in Reports, first create a Work Log and select a reporting period that includes its date. Creating a Scheduled Task alone will not add hours to a report.

## 4. Technologies & Deployment

| Component | Technology |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Backend / REST API | Node.js, Express |
| Authentication | Google Sign-In, JWT |
| Database | MySQL |
| Frontend hosting | Vercel |
| Backend hosting | Vercel |
| Database hosting | Railway |

The frontend communicates with the backend using REST API requests. The backend validates protected requests and uses SQL queries to access data stored in MySQL.

## 5. Project Structure

```text
WebProject/
├── backend/        # Backend API
├── database/       # Database-related files
├── docs/           # Project documentation
├── frontend-app/   # Work Logger frontend
└── README.md       # Project overview and testing guide
```

## 6. Future Development

- Improve filtering and summaries within course/project groups.
- Support recurring Scheduled Tasks.
- Improve usability based on feedback from users and presentation audiences.

For installation and database migration instructions, see [GROUPING_SETUP.md](GROUPING_SETUP.md).

## 7. Team Members

- **Dat**
- **Nguyen**
## 8. AI Usage

ChatGPT was used during development to help troubleshoot technical issues, suggest code improvements, and refine documentation. The team reviewed and tested the suggested solutions before integrating them into the application.
