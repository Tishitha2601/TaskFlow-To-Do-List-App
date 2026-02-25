document.addEventListener("DOMContentLoaded", () => {

let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let currentSection = "dashboard";
let editingTaskId = null;

const modal = document.getElementById("taskModal");
const addBtn = document.getElementById("addTaskBtn");
const closeModal = document.getElementById("closeModal");
const saveBtn = document.getElementById("saveTask");
const clearTasksBtn = document.getElementById("clearTasks");
const exportTasksBtn = document.getElementById("exportTasks");
const searchInput = document.getElementById("searchTask");

// Open modal
addBtn.onclick = () => {
    modal.style.display = "flex";
    resetModal();
};

// Close modal
closeModal.onclick = () => {
    modal.style.display = "none";
    resetModal();
};

// Reset modal inputs
function resetModal() {
    document.getElementById("modalTitle").innerText = "Add Task";
    document.getElementById("taskTitle").value = "";
    document.getElementById("taskNotes").value = "";
    document.getElementById("taskDate").value = "";
    document.getElementById("taskPriority").value = "High";
    document.getElementById("taskProgress").value = 0;
    editingTaskId = null;
}

// Save task
saveBtn.onclick = () => {
    const title = document.getElementById("taskTitle").value.trim();
    const notes = document.getElementById("taskNotes").value.trim();
    const date = document.getElementById("taskDate").value;
    const priority = document.getElementById("taskPriority").value;
    const progress = parseInt(document.getElementById("taskProgress").value);

    if(!title) return alert("Task title is required");

    const status = progress === 100 ? "done" : progress > 0 ? "progress" : "todo";

    if(editingTaskId){
        const task = tasks.find(t => t.id === editingTaskId);
        task.title = title;
        task.notes = notes;
        task.date = date;
        task.priority = priority;
        task.progress = progress;
        task.status = status;
    } else {
        tasks.push({ id: Date.now(), title, notes, date, priority, progress, status });
    }

    localStorage.setItem("tasks", JSON.stringify(tasks));
    modal.style.display = "none";
    resetModal();
    render();
};

// Sidebar shortcuts
document.querySelectorAll(".sidebar-btn").forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll(".sidebar-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentSection = btn.dataset.section;
        render();
    };
});

// Clear completed tasks
clearTasksBtn.onclick = () => {
    if(confirm("Are you sure you want to delete all completed tasks?")){
        tasks = tasks.filter(t => t.status !== "done");
        localStorage.setItem("tasks", JSON.stringify(tasks));
        render();
    }
};

// Export tasks
exportTasksBtn.onclick = () => {
    const dataStr = JSON.stringify(tasks, null, 2);
    const blob = new Blob([dataStr], {type: "application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tasks.json";
    a.click();
    URL.revokeObjectURL(url);
};

// Search tasks
searchInput.oninput = () => render();

// Render tasks
function render() {
    document.querySelectorAll(".task-list").forEach(list => list.innerHTML = "");

    const filteredTasks = tasks.filter(task => {
        // Section filters
        if(currentSection === "today" && task.date !== new Date().toISOString().split('T')[0]) return false;
        if(currentSection === "overdue" && (!task.date || new Date(task.date) >= new Date() || task.status === "done")) return false;
        if(currentSection === "high" && task.priority !== "High") return false;
        if(currentSection === "completed" && task.status !== "done") return false;
        if(currentSection === "notes" && !task.notes) return false;

        // Search filter
        const search = searchInput.value.toLowerCase();
        if(search && !(task.title.toLowerCase().includes(search) || (task.notes && task.notes.toLowerCase().includes(search)))) return false;

        return true;
    });

    // Stats
    document.getElementById("totalCount").innerText = tasks.length;
    document.getElementById("progressCount").innerText = tasks.filter(t => t.status === "progress").length;
    document.getElementById("doneCount").innerText = tasks.filter(t => t.status === "done").length;
    document.getElementById("overdueCount").innerText = tasks.filter(t => t.date && new Date(t.date) < new Date() && t.status !== "done").length;

    filteredTasks.forEach(task => {
        const card = document.createElement("div");
        card.className = "task-card";
        if(task.date && new Date(task.date) < new Date() && task.status !== "done") card.classList.add("overdue");
        card.draggable = true;
        card.innerHTML = `
            <strong>${task.title}</strong>
            <p>${task.date || ""}</p>
            <small class="priority ${task.priority.toLowerCase()}">${task.priority}</small>
            <div class="progress-bar"><div style="width:${task.progress}%"></div></div>
            <small>${task.notes || ""}</small>
            <div style="display:flex; gap:6px; margin-top:6px;">
                <button class="edit-btn">Edit</button>
                <button class="delete-btn">Delete</button>
            </div>
        `;

        // Edit task
        card.querySelector(".edit-btn").onclick = () => {
            editingTaskId = task.id;
            document.getElementById("modalTitle").innerText = "Edit Task";
            document.getElementById("taskTitle").value = task.title;
            document.getElementById("taskNotes").value = task.notes || "";
            document.getElementById("taskDate").value = task.date || "";
            document.getElementById("taskPriority").value = task.priority;
            document.getElementById("taskProgress").value = task.progress;
            modal.style.display = "flex";
        };

        // Delete task
        card.querySelector(".delete-btn").onclick = () => {
            if(confirm("Delete this task?")){
                tasks = tasks.filter(t => t.id !== task.id);
                localStorage.setItem("tasks", JSON.stringify(tasks));
                render();
            }
        };

        // Drag & drop
        card.addEventListener("dragstart", e => e.dataTransfer.setData("id", task.id));
        const column = document.querySelector(`.column[data-status="${task.status}"] .task-list`);
        if(column) column.appendChild(card);
    });
}

// Drag & Drop Columns
document.querySelectorAll(".column").forEach(column => {
    column.addEventListener("dragover", e => e.preventDefault());
    column.addEventListener("drop", e => {
        const id = e.dataTransfer.getData("id");
        const task = tasks.find(t => t.id == id);
        task.status = column.dataset.status;
        if(task.status === "done") task.progress = 100;
        localStorage.setItem("tasks", JSON.stringify(tasks));
        render();
    });
});

render();

});