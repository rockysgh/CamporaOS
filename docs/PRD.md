# Campus Connect - Product Requirements Document (PRD)

## 1. Project Overview
Campus Connect is a role-based university management portal designed to centralize academic, social, and professional activities. It serves students, faculty, and administrative staff through specialized dashboards.

## 2. Target Audience & Roles
- **Students**: Primary consumers of campus events, resources, and job opportunities.
- **Faculty**: Academic managers overseeing courses and student queries.
- **College Admin**: System moderators managing users and campus-wide news.
- **Society Head**: Student leaders managing specific club profiles and events.
- **Events Organizer**: Global planners for large-scale university activities.
- **Placement Officer**: Career services managers connecting students with jobs.
- **Library Head**: Curators of the digital resource catalog.

## 3. Current Functional Features (Implemented)

### 🔑 Authentication & Authorization
- **Role-Based Access Control (RBAC)**: Secure login via Firebase Auth with automatic redirection to role-specific dashboards.
- **Profile Management**: Users can update their name, email, and avatar with real-time Firestore synchronization.
- **Registration Flow**: Students can sign up and are automatically assigned the 'Student' role.

### 📅 Event Management
- **Lifecycle Management**: Organizers can create events (Draft/Published) with details like location, price, and category.
- **Real Registration**: Students can sign up for events, which creates a registration record in Firestore.
- **Feedback System**: Post-event feedback collection with star ratings and comments.

### 🤝 Societies & Clubs
- **Society Profiles**: Society Heads can initialize and edit their club's description and logo.
- **Membership Logic**: "Join Society" feature that updates membership maps and real member counts in the database.

### 📢 Campus Broadcasts
- **Announcements**: Admins and Faculty can post news with categories (General, Academic, Urgent).
- **Emergency Alerts**: Visual "Urgent" badges for high-priority system-wide notices.

### 🎫 Support & Queries
- **Ticket System**: Students can submit support tickets categorized by department.
- **Admin Oversight**: Admins can view, update status (Open/In Progress/Closed), and delete tickets.

## 4. Future Roadmap (Can be Added)

### 🛠️ Phase 1: Deepening Logic
- **Real File Hosting**: Integration with Firebase Cloud Storage to replace dummy PDF links with actual resource uploads.
- **Dynamic Analytics**: Replace mock charts with real Firestore aggregation queries to show live registration trends.
- **Placement Hub Tracking**: Implementation of real "Apply Now" records for job postings.

### 📱 Phase 2: Mobility & Automation
- **Real QR Scanning**: Transitioning from the manual "check-in" button to a live camera-based QR scanner for event entry.
- **Automated Notifications**: Cloud Functions to send email or push notifications for event reminders and ticket updates.
- **Academic Rosters**: Full course management for faculty, allowing them to manage student grades and attendance.

### 🔐 Phase 3: Security & Scale
- **Harden Security Rules**: Moving from "authenticated-only" rules to granular document-level permissions.
- **Multi-University Support**: Scaling the database schema to support multiple campus domains under one platform.

## 5. Technical Stack
- **Frontend**: Next.js 15 (App Router), Tailwind CSS, ShadCN UI.
- **Backend**: Firebase Authentication, Firestore Database.
- **AI**: Genkit (for future smart scheduling and content moderation).
