# BhawBhaw - Donate Pet Products

## Overview
This project is a React + Firebase MVP for collecting pet product donations and managing them through an admin workflow. It includes a public donation flow, an admin dashboard, and a user account area.

## Tech stack
- React (Vite)
- Firebase Firestore
- Firebase Storage
- Firebase Auth (Email/Password)

## Features
- Donation intake with optional image upload
- Admin dashboard to update status, inspection details, and partner assignment
- Partner capacity tracking (currentLoad / capacity)
- Impact snapshot page
- Donor stories (admin-created, published only)
- My Donations with points and personal impact summary
- Notifications for logged-in users

## Environment variables
Create a `.env.local` file based on `.env.example`:
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Note: `.env` files are ignored by git. Do not commit secrets.

## Data model (Firestore)
`donations` fields:
- itemCategory
- condition
- quantity
- city
- pincode
- pickupType
- pickupDate
- pickupTimeSlot
- anonymousDonation
- imageUrl
- status ("created" | "inspected" | "delivered")
- inspection: { notes, hygieneChecked, outcome }
- assignedNgoId
- userId (optional)
- deliveredAt (optional)
- createdAt

`ngos` fields:
- name
- type ("ngo" | "shelter" | "rescuer" | "foster")
- city
- capacity
- currentLoad
- active
- createdAt

`impactStories` fields:
- title
- description
- imageUrl
- donorName (optional)
- donationId (optional)
- published
- createdAt

`notifications` fields:
- userId
- donationId
- message
- createdAt
- read

`users` fields:
- name
- email
- mobile
- totalPoints
- updatedAt

`impactStats` fields:
- totalDonations

## Setup
1. Install dependencies
2. Add `.env.local`
3. Run `npm run dev`

## Notes
- This is an MVP with admin-only controls and no role management beyond email allowlists.
- Authentication is required for donating.
