# 🎓 CampusPulse

### Smart Attendance Tracking & Academic Planning for Students

<p align="center">
  <a href="https://vibe-coding-hackethon.vercel.app/">
    🚀 **Live Demo — Try CampusPulse**
  </a>
</p>

CampusPulse is a student-focused attendance tracking and academic planning application designed to help college students monitor attendance, understand attendance trends, and plan their academic schedules more effectively.

It provides a centralized dashboard to track subject-wise attendance, identify attendance shortages, explore insights, and manage weekly schedules through a clean and responsive interface.

## 🌐 Live Application

**Live Demo:** https://vibe-coding-hackethon.vercel.app/

**GitHub Repository:** https://github.com/mitesh02pujari-svg/Vibe-Coding-Hackethon

## 🎯 Problem Statement

Students often struggle to maintain the required attendance percentage across multiple subjects. Manual calculations make it difficult to understand how many lectures they can miss, how many they need to attend, and which subjects require immediate attention.

CampusPulse aims to simplify this process by providing a single platform for attendance monitoring and academic planning.

## 💡 Our Solution

CampusPulse transforms attendance tracking into a more understandable and actionable experience.

Students can:
- Monitor their overall attendance.
- Track attendance for individual subjects.
- Identify subjects below the required attendance threshold.
- Understand attendance trends through visual insights.
- Plan their weekly academic schedules.
- Simulate attendance scenarios to make informed decisions.

## ✨ Key Features

### 1. 📊 Smart Dashboard
- Overall attendance percentage.
- Visual attendance ring and progress indicators.
- Subject-wise attendance summaries.
- Low-attendance alerts.
- Attendance threshold monitoring.

### 2. 📚 Subject Management
- Add and manage academic subjects.
- Track attended and conducted lectures.
- View individual subject attendance.
- Record attendance and review attendance history.

### 3. 📈 Attendance Insights
- Visual attendance analytics.
- Subject-wise performance comparison.
- Attendance trends.
- Personalized attendance recommendations.

### 4. 📅 Weekly Planner
- Weekly timetable view.
- Manage class schedules.
- Add and edit schedule slots.
- Plan academic activities.

### 5. ⚙️ Settings & Data Management
- Configure attendance thresholds.
- Manage academic settings.
- Reset demo data.
- Persistent browser storage.

### 6. 📱 Responsive User Interface
- Modern light-theme SaaS design.
- Responsive navigation.
- Consistent icons and typography.
- Mobile-friendly layouts.

## 🧮 Attendance Calculation

Attendance percentage is calculated using:

\[
\text{Attendance \%} =
\frac{\text{Attended Lectures}}{\text{Conducted Lectures}}
\times 100
\]

CampusPulse uses the attendance threshold to help students understand their current attendance status and plan future attendance.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| Tailwind CSS | Styling and responsive design |
| Lucide React | Icons |
| LocalStorage | Browser-side data persistence |
| Google AI Studio | AI-assisted development |
| GitHub | Version control |
| Vercel | Deployment |

## 🏗️ Project Structure

```text
CampusPulse/
├── src/
│   ├── components/
│   │   ├── dashboard/
│   │   ├── insights/
│   │   ├── layout/
│   │   ├── planner/
│   │   ├── settings/
│   │   ├── subjects/
│   │   └── ui/
│   ├── hooks/
│   ├── lib/
│   │   ├── attendance/
│   │   └── storage/
│   ├── types/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts
```

## 🚀 Run Locally

### Prerequisites
- Node.js
- npm
- Git

### Installation

Clone the repository:

```bash
git clone https://github.com/mitesh02pujari-svg/Vibe-Coding-Hackethon.git
```

Navigate into the project:

```bash
cd Vibe-Coding-Hackethon
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal.

### Production Build

```bash
npm run build
```

The production files are generated inside the `dist/` directory.

## 🤖 AI-Assisted Development

CampusPulse was developed with the assistance of Google AI Studio using Gemini.

AI-assisted development was used for:

- Project implementation and component development.
- React and TypeScript code generation.
- Attendance logic implementation and refinement.
- UI/UX design improvements.
- Responsive layout development.
- Code review, debugging and build verification.

### Representative Development Prompts

**1. Project Development**

"Build a student-focused attendance tracking and academic planning application with a dashboard, subject management, attendance calculations, insights, weekly planner and settings."

**2. Attendance Logic**

"Implement accurate subject-wise and overall attendance calculations, attendance thresholds, shortage detection and recommendations while maintaining consistent data."

**3. UI/UX Redesign**

"Transform the application into a modern, professional SaaS dashboard with a clean light theme, slate and indigo color palette, responsive layouts, visual attendance indicators and improved navigation."

**4. Testing and Refinement**

"Review the complete project, preserve existing functionality and data persistence, check TypeScript errors, and verify the production build."

## 🧪 Testing & Quality Checks

The project development workflow includes:

- TypeScript validation.
- Production build verification.
- Attendance calculation tests.
- Responsive UI review.
- Browser-side data persistence checks.
- Functional testing of major application sections.

## 📌 Demo Data & Limitations

- The application includes sample academic data for demonstration.
- Student information in the sample dataset is fictional.
- Attendance data is stored in the browser using LocalStorage.
- Data is browser-specific and is not automatically synchronized between different devices.
- This is a hackathon prototype and should not be treated as an official college attendance record.

## 🔮 Future Enhancements

- Student authentication and individual profiles.
- Cloud-based data synchronization.
- Faculty attendance integration.
- Attendance reminders and notifications.
- Academic calendar integration.
- More advanced attendance analytics.

## 👨‍💻 Project Information

**Project:** CampusPulse  
**Category:** Campus Productivity / Education Technology  
**Development:** AI-assisted development using Google AI Studio  
**Repository:** [Vibe-Coding-Hackethon](https://github.com/mitesh02pujari-svg/Vibe-Coding-Hackethon)  
**Deployment:** [Vercel](https://vibe-coding-hackethon.vercel.app/)

---

<p align="center">
  **CampusPulse — Track Attendance. Plan Smarter. Stay Ahead.**
</p>
