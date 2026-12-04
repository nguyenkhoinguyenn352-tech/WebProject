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
- **Scheduled Tasks:** Create, view, edit, and delete planned activities, such as classes, meetings, and projects.
- **Work Logs:** Record completed activities with dates, working hours, categories, subcategories, and descriptions. Users can edit or delete their records.
- **Reports & Copy:** Select a date range, generate a report from recorded work logs, review hours organized by category, and copy report content for submission.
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

3. **Test Scheduled Tasks**
   - Open **Scheduled Tasks** from the navigation menu.
   - Enter a task title and the available scheduling information (such as type, category, and dates/times), then add the task.
   - Confirm that it appears in **Your Schedule**.
   - Try **Edit** to update it and **Delete** to remove a test task.

4. **Test Work Logs**
   - Open **Work Logs**.
   - Enter a work date, working hours, category/subcategory, and any relevant details.
   - Add the work log and confirm that it appears under **Recorded Work**.
   - Try **Edit** and **Delete** to check record management.

5. **Test Reports & Copy**
   - Open **Reports**.
   - Choose a **From** and **To** date range that includes the date of your saved work log.
   - Click **Generate Report**.
   - Check the grouped activities and total recorded hours.
   - Click **Copy** on a report section, then paste the copied text into a text editor to verify the result.

6. **Log out**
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

- Group activities by course or project code.
- Support recurring Scheduled Tasks.
- Improve usability based on feedback from users and presentation audiences.

## 7. Team Members

- **Dat**
- **Nguyen**
