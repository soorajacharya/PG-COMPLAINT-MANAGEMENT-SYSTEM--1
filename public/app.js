const pages = document.querySelectorAll(".page");
const nav = document.querySelectorAll(".nav");
const title = document.getElementById("title");
const toast = document.getElementById("toast");

function notify(text, error = false) {
  toast.textContent = text;
  toast.style.background = error ? "#b42318" : "#182230";
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 2800);
}

function go(page) {
  pages.forEach(p => p.classList.toggle("active", p.id === page));
  nav.forEach(n => n.classList.toggle("active", n.dataset.page === page));
  title.textContent = page === "new" ? "Report Issue" : page === "tickets" ? "Issue Desk" : "Overview";
  if (page === "home") loadHome();
  if (page === "tickets") loadTickets();
}

nav.forEach(n => n.onclick = () => go(n.dataset.page));
document.getElementById("newBtn").onclick = () => go("new");
document.getElementById("welcomeBtn").onclick = () => go("new");
document.getElementById("allBtn").onclick = () => go("tickets");

function safe(v) {
  return String(v).replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  }[c]));
}

function statusClass(v) {
  return v.toLowerCase();
}

function priorityClass(v) {
  return v.toLowerCase();
}

function ticketHTML(t) {
  return `
    <div class="ticket">
      <div>
        <strong>${safe(t.id)}</strong>
        <small>${safe(t.resident)} • Room ${safe(t.room)}</small>
      </div>
      <div>${safe(t.category)}</div>
      <div class="${priorityClass(t.priority)}">${safe(t.priority)}</div>
      <div><span class="pill ${statusClass(t.status)}">${safe(t.status)}</span></div>
      <div class="ticket-actions">
        <button onclick="viewTicket('${t.id}')">View</button>
        <button onclick="advance('${t.id}','${t.status}')">Move</button>
        <button onclick="removeTicket('${t.id}')">Delete</button>
      </div>
    </div>`;
}

async function loadHome() {
  const [summary, tickets] = await Promise.all([
    fetch("/api/summary").then(r => r.json()),
    fetch("/api/tickets").then(r => r.json())
  ]);

  document.getElementById("mTotal").textContent = summary.total;
  document.getElementById("mNew").textContent = summary.new;
  document.getElementById("mWorking").textContent = summary.working;
  document.getElementById("mCritical").textContent = summary.critical;

  document.getElementById("latest").innerHTML =
    tickets.slice(0, 4).map(ticketHTML).join("") ||
    '<p style="color:#98a2b3">No issues registered.</p>';
}

async function loadTickets() {
  const params = new URLSearchParams();

  const values = {
    search: document.getElementById("search").value,
    category: document.getElementById("category").value,
    priority: document.getElementById("priority").value,
    status: document.getElementById("status").value,
    sort: document.getElementById("sort").value
  };

  Object.entries(values).forEach(([k,v]) => {
    if (v) params.set(k, v);
  });

  const tickets = await fetch(`/api/tickets?${params}`).then(r => r.json());

  document.getElementById("ticketList").innerHTML =
    tickets.length ? tickets.map(ticketHTML).join("") :
    '<p style="color:#98a2b3">No matching issues.</p>';
}

["search","category","priority","status","sort"].forEach(id => {
  document.getElementById(id).addEventListener(
    id === "search" ? "input" : "change",
    loadTickets
  );
});

document.getElementById("ticketForm").addEventListener("submit", async e => {
  e.preventDefault();

  const data = Object.fromEntries(new FormData(e.target).entries());

  const response = await fetch("/api/tickets", {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify(data)
  });

  const result = await response.json();

  if (!response.ok) {
    notify(result.message, true);
    return;
  }

  e.target.reset();
  notify(`Ticket ${result.ticket.id} created successfully.`);
  go("home");
});

async function viewTicket(id) {
  const response = await fetch(`/api/tickets/${id}`);
  const t = await response.json();

  if (!response.ok) {
    notify(t.message, true);
    return;
  }

  document.getElementById("modalBody").innerHTML = `
    <div class="crumb">TICKET ${safe(t.id)}</div>
    <h2>${safe(t.category)} issue</h2>

    <div class="detail-grid">
      <div class="detail"><span>Resident</span><strong>${safe(t.resident)}</strong></div>
      <div class="detail"><span>Room</span><strong>${safe(t.room)}</strong></div>
      <div class="detail"><span>Priority</span><strong>${safe(t.priority)}</strong></div>
      <div class="detail"><span>Status</span><strong>${safe(t.status)}</strong></div>
      <div class="detail"><span>Assigned to</span><strong>${safe(t.assignedTo)}</strong></div>
      <div class="detail"><span>Registered</span><strong>${safe(t.date)}</strong></div>
    </div>

    <p><b>Description</b></p>
    <p>${safe(t.description)}</p>

    <h4>Activity timeline</h4>
    <div class="timeline">
      ${t.updates.map(u => `<p><time>${safe(u.time)}</time>${safe(u.text)}</p>`).join("")}
    </div>

    <div class="modal-actions">
      <button class="muted" onclick="assignTicket('${t.id}')">Assign</button>
      <button class="accent" onclick="advance('${t.id}','${t.status}')">Move status</button>
    </div>
  `;

  document.getElementById("modal").classList.remove("hidden");
}

async function assignTicket(id) {
  const team = prompt("Assign to team:", "Maintenance Team");
  if (!team) return;

  const response = await fetch(`/api/tickets/${id}`, {
    method: "PUT",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({assignedTo: team})
  });

  const result = await response.json();
  if (!response.ok) return notify(result.message, true);

  closeModal();
  notify(`Assigned to ${team}.`);
  loadHome();
  loadTickets();
}

async function advance(id, current) {
  const sequence = ["New","Working","Waiting","Closed"];
  const next = sequence[(sequence.indexOf(current) + 1) % sequence.length];

  const response = await fetch(`/api/tickets/${id}`, {
    method: "PUT",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({status: next})
  });

  const result = await response.json();
  if (!response.ok) return notify(result.message, true);

  closeModal();
  notify(`Ticket moved to ${next}.`);
  loadHome();
  loadTickets();
}

async function removeTicket(id) {
  if (!confirm("Delete this ticket?")) return;

  const response = await fetch(`/api/tickets/${id}`, {method:"DELETE"});
  const result = await response.json();

  if (!response.ok) return notify(result.message, true);

  closeModal();
  notify("Ticket deleted.");
  loadHome();
  loadTickets();
}

function closeModal() {
  document.getElementById("modal").classList.add("hidden");
}

document.getElementById("close").onclick = closeModal;
document.getElementById("modal").onclick = e => {
  if (e.target.id === "modal") closeModal();
};

loadHome();
