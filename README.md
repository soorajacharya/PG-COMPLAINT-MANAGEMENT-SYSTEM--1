# STAYFIX — Smart Residence Issue Desk

A distinctive full-stack Apartment/PG Complaint Management application for the Full Stack Development Capstone Assessment.

## What makes this version different
- STAYFIX ticket IDs such as SF-1001
- Residence operations dashboard
- Critical/Medium/Low priority model
- New → Working → Waiting → Closed workflow
- Maintenance-team assignment
- Per-ticket activity timeline
- Priority-first sorting
- Search by ticket/resident/room/description
- Category, priority and status filters
- Responsive mobile layout
- Express REST API
- In-memory data, so no database is required

## Run

```bash
npm install
npm start
```

Open:

http://localhost:3000

## API

GET    /api/summary
GET    /api/tickets
GET    /api/tickets/:id
POST   /api/tickets
PUT    /api/tickets/:id
DELETE /api/tickets/:id

## Postman examples

GET:
http://localhost:3000/api/tickets

GET one:
http://localhost:3000/api/tickets/SF-1001

POST:
Content-Type: application/json

{
  "resident": "Your Name",
  "room": "A-101",
  "category": "Water",
  "priority": "Critical",
  "description": "Water supply is not available in the room."
}

PUT:
http://localhost:3000/api/tickets/SF-1001

{
  "status": "Working"
}

DELETE:
http://localhost:3000/api/tickets/SF-1001
