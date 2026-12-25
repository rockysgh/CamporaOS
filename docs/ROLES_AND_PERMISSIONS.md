# Campus Connect: Roles and Permissions Guide

This document defines the permissions and dashboard access for all user roles within the Campus Connect platform.

---

## 1. Student (Standard User)
- **Dashboard (`/dashboard`):** Focuses on "What's Next" (Upcoming events, latest news, and job opportunities).
- **Navbar:** Events, Societies, Placements, Announcements, Resources, Support.
- **Permissions:**
  - Read access to all published events and announcements.
  - Create event registrations and feedback.
  - Download academic resources.
  - Create and track **their own** support tickets.

## 2. Faculty
- **Dashboard (`/faculty-dashboard`):** Overview of assigned courses and pending student academic queries.
- **Navbar:** Dashboard, My Courses, My Students, Announcements, Events, Student Queries, Resources.
- **Permissions:**
  - Manage rosters and attendance for their own courses.
  - Create/Edit "Academic" category announcements and events.
  - Upload/Delete study materials in the Resource Center.
  - Resolve academic support tickets.

## 3. Admin & SuperAdmin
- **Dashboard (`/admin-dashboard`):** System health metrics, user approval queue, and emergency controls.
- **Navbar:** Dashboard, Users, Announcements, Support, Analytics, Settings.
- **Permissions:**
  - Full CRUD on users (Approve signups, change roles).
  - Broadcast "Urgent" system-wide alerts.
  - Manage all support tickets across every category.
  - Access to all management modules (Events, Societies, etc.).

## 4. Specialized Roles

### a. Placement Officer
- **Dashboard (`/placement-officer-dashboard`):** Job market stats and placement rates.
- **Permissions:** Full control over Job and Internship listings. View applicant counts.

### b. Society Head
- **Dashboard (`/society-head-dashboard`):** Specific to their society (e.g., "GDG" or "DebSoc").
- **Permissions:**
  - Edit their society profile (Logo, description).
  - Manage society membership (Approve requests, remove members).
  - Create/Manage events organized by their society.

### c. Events Organizer
- **Dashboard (`/events-organizer-dashboard`):** Global event analytics and registration trends.
- **Permissions:** Global write access to **all** events. Access to all event feedback and attendee data.

### d. Library Head
- **Dashboard (`/library-head-dashboard`):** Library catalog health and resource stats.
- **Permissions:** Manage the "Official Document" section of the Resource Center. Search and edit the digital book catalog.
