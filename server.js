const express = require("express");
const path = require("path");

const app = express();
const PORT = 5000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

let tickets = [
  {
    id: "SF-1001",
    resident: "Aarav Shetty",
    room: "C-204",
    category: "Water",
    priority: "Critical",
    description: "Bathroom water supply has stopped completely.",
    date: "2026-08-16",
    status: "New",
    assignedTo: "Maintenance Team",
    updates: [
      { time: "2026-08-16 09:20", text: "Complaint submitted." }
    ]
  },
  {
    id: "SF-1002",
    resident: "Nisha Rao",
    room: "A-112",
    category: "Internet",
    priority: "Medium",
    description: "Wi-Fi becomes unavailable every evening.",
    date: "2026-08-15",
    status: "Working",
    assignedTo: "Network Team",
    updates: [
      { time: "2026-08-15 14:10", text: "Technician assigned." }
    ]
  },
  {
    id: "SF-1003",
    resident: "Vivek Kumar",
    room: "B-305",
    category: "Electrical",
    priority: "Low",
    description: "Study-room light is flickering.",
    date: "2026-08-14",
    status: "Closed",
    assignedTo: "Electrical Team",
    updates: [
      { time: "2026-08-14 11:30", text: "Light replaced and issue closed." }
    ]
  }
];

const categories = [
  "Water", "Electrical", "Plumbing", "Internet",
  "Housekeeping", "Maintenance", "Security", "Other"
];

const priorities = ["Low", "Medium", "Critical"];
const statuses = ["New", "Working", "Waiting", "Closed"];

function validateTicket(data) {
  const required = ["resident", "room", "category", "priority", "description"];

  for (const field of required) {
    if (!data[field] || String(data[field]).trim() === "") {
      return `${field} is required`;
    }
  }

  if (!categories.includes(data.category)) return "Invalid category";
  if (!priorities.includes(data.priority)) return "Invalid priority";
  return null;
}

function addUpdate(ticket, text) {
  ticket.updates.push({
    time: new Date().toISOString().slice(0, 16).replace("T", " "),
    text
  });
}

// Dashboard summary
app.get("/api/summary", (req, res) => {
  res.json({
    total: tickets.length,
    new: tickets.filter(t => t.status === "New").length,
    working: tickets.filter(t => t.status === "Working").length,
    waiting: tickets.filter(t => t.status === "Waiting").length,
    closed: tickets.filter(t => t.status === "Closed").length,
    critical: tickets.filter(t => t.priority === "Critical" && t.status !== "Closed").length
  });
});

// List + search/filter/sort
app.get("/api/tickets", (req, res) => {
  const { search = "", category = "", priority = "", status = "", sort = "latest" } = req.query;

  let result = [...tickets];
  const q = search.toLowerCase();

  if (q) {
    result = result.filter(t =>
      t.id.toLowerCase().includes(q) ||
      t.resident.toLowerCase().includes(q) ||
      t.room.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q)
    );
  }

  if (category) result = result.filter(t => t.category === category);
  if (priority) result = result.filter(t => t.priority === priority);
  if (status) result = result.filter(t => t.status === status);

  if (sort === "priority") {
    const weight = { Critical: 3, Medium: 2, Low: 1 };
    result.sort((a, b) => weight[b.priority] - weight[a.priority]);
  } else {
    result.reverse();
  }

  res.json(result);
});

// Single ticket
app.get("/api/tickets/:id", (req, res) => {
  const ticket = tickets.find(t => t.id === req.params.id);

  if (!ticket) {
    return res.status(404).json({ message: "Ticket not found" });
  }

  res.json(ticket);
});

// Create ticket
app.post("/api/tickets", (req, res) => {
  const error = validateTicket(req.body);

  if (error) {
    return res.status(400).json({ message: error });
  }

  const ticket = {
    id: `SF-${Math.floor(1000 + Math.random() * 9000)}`,
    resident: req.body.resident.trim(),
    room: req.body.room.trim().toUpperCase(),
    category: req.body.category,
    priority: req.body.priority,
    description: req.body.description.trim(),
    date: new Date().toISOString().slice(0, 10),
    status: "New",
    assignedTo: "Unassigned",
    updates: []
  };

  addUpdate(ticket, "Complaint submitted.");
  tickets.unshift(ticket);

  res.status(201).json({
    message: "Issue registered successfully",
    ticket
  });
});

// Update ticket
app.put("/api/tickets/:id", (req, res) => {
  const ticket = tickets.find(t => t.id === req.params.id);

  if (!ticket) {
    return res.status(404).json({ message: "Ticket not found" });
  }

  if (req.body.status && !statuses.includes(req.body.status)) {
    return res.status(400).json({ message: "Invalid status" });
  }

  if (req.body.priority && !priorities.includes(req.body.priority)) {
    return res.status(400).json({ message: "Invalid priority" });
  }

  const oldStatus = ticket.status;

  Object.assign(ticket, req.body);

  if (req.body.status && req.body.status !== oldStatus) {
    addUpdate(ticket, `Status changed from ${oldStatus} to ${req.body.status}.`);
  }

  if (req.body.assignedTo) {
    addUpdate(ticket, `Assigned to ${req.body.assignedTo}.`);
  }

  res.json({
    message: "Ticket updated successfully",
    ticket
  });
});

// Delete ticket
app.delete("/api/tickets/:id", (req, res) => {
  const index = tickets.findIndex(t => t.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ message: "Ticket not found" });
  }

  tickets.splice(index, 1);

  res.json({ message: "Ticket deleted successfully" });
});

app.get("*splat", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`STAYFIX is running at http://localhost:${PORT}`);
});
