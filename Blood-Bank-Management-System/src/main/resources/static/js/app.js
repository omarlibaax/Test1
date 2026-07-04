// APP STATE
let state = {
    currentUser: null,
    currentTheme: 'light',
    activeTab: 'dashboard',
    inventorySubView: 'summary',
    calendarYear: 2026,
    calendarMonth: 5, // June (0-indexed)
    donorsList: [],
    hospitalsList: [],
    bloodGroupChart: null
};

// INITIALIZATION
document.addEventListener("DOMContentLoaded", () => {
    // Check local storage for theme
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "dark") {
        document.body.classList.replace("light-mode", "dark-mode");
        state.currentTheme = "dark";
        const icon = document.getElementById("theme-icon");
        if (icon) icon.className = "fa-solid fa-sun";
    }

    // Set today's date defaults on date inputs
    const todayStr = new Date().toISOString().split('T')[0];
    const dateInputs = ['blood-col-date', 'appt-date', 'don-date'];
    dateInputs.forEach(id => {
        const input = document.getElementById(id);
        if (input) input.value = todayStr;
    });

    // Check Auth Status
    checkAuthSession();

    // Setup Form Submissions
    setupFormListeners();
});

// TOAST NOTIFICATIONS
function showToast(message, type = "success") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    
    let iconClass = "fa-solid fa-circle-check";
    if (type === "error") iconClass = "fa-solid fa-circle-exclamation";
    if (type === "warning") iconClass = "fa-solid fa-triangle-exclamation";
    
    toast.innerHTML = `
        <i class="${iconClass}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    // Auto-remove toast after 4 seconds
    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateX(50px)";
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// CHECK AUTHENTICATION STATUS
async function checkAuthSession() {
    try {
        const response = await fetch("/api/auth/me");
        if (response.ok) {
            const user = await response.json();
            loginSuccess(user);
        } else {
            showAuthView('login');
        }
    } catch (e) {
        showAuthView('login');
    }
}

// AUTH SCREEN ROUTING
function showAuthView(viewName) {
    document.getElementById("main-workspace").classList.add("hidden");
    document.getElementById("auth-container").classList.remove("hidden");
    
    if (viewName === 'login') {
        document.getElementById("login-view").classList.remove("hidden");
        document.getElementById("register-view").classList.add("hidden");
    } else {
        document.getElementById("login-view").classList.add("hidden");
        document.getElementById("register-view").classList.remove("hidden");
    }
}

function loginSuccess(user) {
    state.currentUser = user;
    
    // Update navbar and profile UI
    document.getElementById("navbar-user-name").textContent = user.fullName;
    document.getElementById("navbar-user-role").textContent = user.role;
    
    const photo = user.photo && user.photo.trim() !== "" ? user.photo : "https://via.placeholder.com/35";
    document.getElementById("navbar-user-photo").src = photo;
    document.getElementById("profile-details-avatar").src = user.photo && user.photo.trim() !== "" ? user.photo : "https://via.placeholder.com/120";
    
    // Profile form pre-fills
    document.getElementById("prof-fullname").value = user.fullName;
    document.getElementById("prof-username").value = user.username;
    document.getElementById("prof-email").value = user.email;
    document.getElementById("prof-phone").value = user.phone || "";
    document.getElementById("prof-role").value = user.role;

    // Toggle Workspace visibility
    document.getElementById("auth-container").classList.add("hidden");
    document.getElementById("main-workspace").classList.remove("hidden");
    
    // Setup Nav Menu click listeners
    const menuItems = document.querySelectorAll(".menu-item");
    menuItems.forEach(item => {
        item.onclick = () => {
            const tabName = item.getAttribute("data-tab");
            switchTab(tabName);
        };
    });

    // Default load tab
    switchTab(state.activeTab);
}

// TAB SWITCHING ROUTING
function switchTab(tabName) {
    state.activeTab = tabName;
    
    // Update sidebar styling
    const menuItems = document.querySelectorAll(".menu-item");
    menuItems.forEach(item => {
        if (item.getAttribute("data-tab") === tabName) {
            item.classList.add("active");
        } else {
            item.classList.remove("active");
        }
    });

    // Update Header title
    const formattedTitle = tabName.charAt(0).toUpperCase() + tabName.slice(1).replace('-', ' ');
    document.getElementById("tab-title").textContent = formattedTitle;

    // Hide all panels
    const panels = document.querySelectorAll(".tab-panel");
    panels.forEach(panel => panel.classList.add("hidden"));

    // Show active panel
    document.getElementById(`tab-panel-${tabName}`).classList.remove("hidden");

    // Close any profile dropdowns
    closeAllDropdowns();

    // Trigger tab specific loading
    if (tabName === 'dashboard') loadDashboardStats();
    if (tabName === 'donors') loadDonors(0);
    if (tabName === 'inventory') loadInventory();
    if (tabName === 'hospitals') loadHospitals();
    if (tabName === 'requests') loadBloodRequests();
    if (tabName === 'appointments') loadAppointmentsCalendar();
    if (tabName === 'history') loadDonationHistory();
}

// THEME TOGGLER
function toggleTheme() {
    const icon = document.getElementById("theme-icon");
    if (document.body.classList.contains("light-mode")) {
        document.body.classList.replace("light-mode", "dark-mode");
        icon.className = "fa-solid fa-sun";
        state.currentTheme = "dark";
        localStorage.setItem("theme", "dark");
    } else {
        document.body.classList.replace("dark-mode", "light-mode");
        icon.className = "fa-solid fa-moon";
        state.currentTheme = "light";
        localStorage.setItem("theme", "light");
    }
    // Redraw charts if present
    if (state.activeTab === 'dashboard') {
        loadDashboardStats();
    }
}

// DROPDOWN MANAGERS
function toggleDropdown(dropdownId) {
    const dropdown = document.getElementById(dropdownId);
    if (!dropdown) return;
    
    const wasShown = dropdown.classList.contains("show");
    closeAllDropdowns();
    
    if (!wasShown) {
        dropdown.classList.add("show");
    }
}

function closeAllDropdowns() {
    const dropdowns = document.querySelectorAll(".dropdown-menu");
    dropdowns.forEach(d => d.classList.remove("show"));
}

// Close dropdown on click outside
window.addEventListener("click", (e) => {
    if (!e.target.closest('.dropdown') && !e.target.closest('.user-profile-badge')) {
        closeAllDropdowns();
    }
});

// FORM SUBMISSIONS & AJAX HANDLERS
function setupFormListeners() {
    // LOGIN FORM
    document.getElementById("login-form").onsubmit = async (e) => {
        e.preventDefault();
        const username = document.getElementById("login-username").value;
        const password = document.getElementById("login-password").value;

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password })
            });

            if (response.ok) {
                const user = await response.json();
                showToast("Logged in successfully!");
                loginSuccess(user);
                // Clear fields
                document.getElementById("login-username").value = "";
                document.getElementById("login-password").value = "";
            } else {
                const err = await response.json();
                showToast(err.message || "Invalid credentials", "error");
            }
        } catch (err) {
            showToast("Connection to backend failed", "error");
        }
    };

    // REGISTER FORM
    document.getElementById("register-form").onsubmit = async (e) => {
        e.preventDefault();
        const fullName = document.getElementById("reg-fullname").value;
        const username = document.getElementById("reg-username").value;
        const email = document.getElementById("reg-email").value;
        const phone = document.getElementById("reg-phone").value;
        const password = document.getElementById("reg-password").value;
        const confirmPassword = document.getElementById("reg-confirm").value;
        const role = document.getElementById("reg-role").value;

        if (password !== confirmPassword) {
            showToast("Passwords do not match!", "error");
            return;
        }

        try {
            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fullName, username, email, phone, password, confirmPassword, role })
            });

            if (response.ok) {
                showToast("Registration successful! Please login.");
                showAuthView('login');
                // Clear fields
                document.getElementById("register-form").reset();
            } else {
                const err = await response.json();
                showToast(err.message || "Registration failed", "error");
            }
        } catch (err) {
            showToast("Connection error", "error");
        }
    };

    // DONOR FORM
    document.getElementById("donor-form").onsubmit = async (e) => {
        e.preventDefault();
        const id = document.getElementById("donor-edit-id").value;
        const fullName = document.getElementById("donor-fullname").value;
        const age = parseInt(document.getElementById("donor-age").value);
        const gender = document.getElementById("donor-gender").value;
        const bloodGroup = document.getElementById("donor-bloodgroup").value;
        const phone = document.getElementById("donor-phone").value;
        const email = document.getElementById("donor-email").value;
        const address = document.getElementById("donor-address").value;
        const lastDonationDate = document.getElementById("donor-lastdonation").value || null;
        const status = document.getElementById("donor-status").value;

        const payload = { fullName, age, gender, bloodGroup, phone, email, address, lastDonationDate, status };
        
        try {
            let response;
            if (id) {
                // Edit
                response = await fetch(`/api/donors/${id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
            } else {
                // New
                response = await fetch("/api/donors", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
            }

            if (response.ok) {
                showToast(id ? "Donor updated successfully!" : "Donor saved successfully!");
                closeModal('add-donor-modal');
                loadDonors(0);
            } else {
                const err = await response.json();
                showToast(err.message || "Failed to save donor record", "error");
            }
        } catch (err) {
            showToast("Save donor failed", "error");
        }
    };

    // HOSPITAL FORM
    document.getElementById("hospital-form").onsubmit = async (e) => {
        e.preventDefault();
        const id = document.getElementById("hospital-edit-id").value;
        const hospitalName = document.getElementById("hosp-name").value;
        const phone = document.getElementById("hosp-phone").value;
        const address = document.getElementById("hosp-address").value;
        const contactPerson = document.getElementById("hosp-contact").value;

        const payload = { hospitalName, phone, address, contactPerson };

        try {
            let response;
            if (id) {
                response = await fetch(`/api/hospitals/${id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
            } else {
                response = await fetch("/api/hospitals", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
            }

            if (response.ok) {
                showToast("Hospital saved successfully!");
                closeModal('add-hospital-modal');
                loadHospitals();
            } else {
                showToast("Failed to save hospital", "error");
            }
        } catch (err) {
            showToast("Connection error", "error");
        }
    };

    // BLOOD COLLECTION FORM
    document.getElementById("blood-collection-form").onsubmit = async (e) => {
        e.preventDefault();
        const bloodGroup = document.getElementById("blood-group-select").value;
        const units = parseInt(document.getElementById("blood-units").value);
        const donorId = document.getElementById("blood-donor-select").value || null;
        const collectionDate = document.getElementById("blood-col-date").value;

        const payload = { bloodGroup, units, donorId: donorId ? parseInt(donorId) : null, collectionDate };

        try {
            const response = await fetch("/api/inventory/units", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                showToast("Blood units registered successfully!");
                closeModal('add-blood-modal');
                loadInventory();
            } else {
                showToast("Failed to add blood", "error");
            }
        } catch (err) {
            showToast("Error connecting to server", "error");
        }
    };

    // BLOOD REQUEST FORM
    document.getElementById("blood-request-form").onsubmit = async (e) => {
        e.preventDefault();
        const hospSelect = document.getElementById("req-hospital-select");
        const hospitalId = parseInt(hospSelect.value);
        const hospitalName = hospSelect.options[hospSelect.selectedIndex].text;
        const bloodGroup = document.getElementById("req-bloodgroup").value;
        const quantity = parseInt(document.getElementById("req-qty").value);
        const priority = document.getElementById("req-priority").value;

        const payload = { hospitalId, hospitalName, bloodGroup, quantity, priority };

        try {
            const response = await fetch("/api/requests", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                showToast("Request submitted successfully!");
                closeModal('add-request-modal');
                loadBloodRequests();
            } else {
                showToast("Failed to submit request", "error");
            }
        } catch (e) {
            showToast("Network error", "error");
        }
    };

    // APPOINTMENT FORM
    document.getElementById("appointment-form").onsubmit = async (e) => {
        e.preventDefault();
        const donorId = parseInt(document.getElementById("appt-donor-select").value);
        const appointmentDate = document.getElementById("appt-date").value;
        const appointmentTime = document.getElementById("appt-time").value + ":00"; // format HH:mm:ss

        const payload = { donorId, appointmentDate, appointmentTime };

        try {
            const response = await fetch("/api/appointments", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                showToast("Appointment scheduled!");
                closeModal('add-appointment-modal');
                loadAppointmentsCalendar();
            } else {
                showToast("Failed to save appointment", "error");
            }
        } catch (e) {
            showToast("Network error", "error");
        }
    };

    // DONATION RECORD HISTORY FORM
    document.getElementById("donation-form").onsubmit = async (e) => {
        e.preventDefault();
        const donorId = parseInt(document.getElementById("don-donor-select").value);
        const units = parseInt(document.getElementById("don-units").value);
        const donationDate = document.getElementById("don-date").value;
        const supervisingDoctor = document.getElementById("don-doctor").value;
        const remarks = document.getElementById("don-remarks").value;

        const payload = { donorId, units, donationDate, supervisingDoctor, remarks };

        try {
            const response = await fetch("/api/donations", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                showToast("Donation history logged successfully!");
                closeModal('add-donation-modal');
                loadDonationHistory();
            } else {
                showToast("Failed to save donation history", "error");
            }
        } catch (e) {
            showToast("Network error", "error");
        }
    };

    // PROFILE SAVE DETAILS FORM
    document.getElementById("profile-details-form").onsubmit = async (e) => {
        e.preventDefault();
        const fullName = document.getElementById("prof-fullname").value;
        const email = document.getElementById("prof-email").value;
        const phone = document.getElementById("prof-phone").value;
        
        // Retrieve base64 image if available
        const img = document.getElementById("profile-details-avatar").src;
        const photo = img.startsWith("data:") ? img : "";

        try {
            const response = await fetch("/api/users/profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fullName, email, phone, photo })
            });

            if (response.ok) {
                const user = await response.json();
                showToast("Profile details updated!");
                loginSuccess(user); // refresh workspace details
            } else {
                const err = await response.json();
                showToast(err.message || "Failed to update profile", "error");
            }
        } catch (e) {
            showToast("Connection issue", "error");
        }
    };

    // PROFILE PASSWORD FORM
    document.getElementById("profile-password-form").onsubmit = async (e) => {
        e.preventDefault();
        const currentPassword = document.getElementById("prof-current-pass").value;
        const newPassword = document.getElementById("prof-new-pass").value;
        const confirmPassword = document.getElementById("prof-confirm-pass").value;

        if (newPassword !== confirmPassword) {
            showToast("New passwords do not match!", "error");
            return;
        }

        try {
            const response = await fetch("/api/users/password", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
            });

            if (response.ok) {
                showToast("Password changed successfully!");
                document.getElementById("profile-password-form").reset();
            } else {
                const err = await response.json();
                showToast(err.message || "Failed to update password", "error");
            }
        } catch (e) {
            showToast("Connection error", "error");
        }
    };
}

// PROFILE AVATAR UPLOAD HANDLING
function triggerAvatarUpload() {
    document.getElementById("avatar-file-input").click();
}

function handleAvatarChange(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        document.getElementById("profile-details-avatar").src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// LOGOUT
async function logoutUser() {
    try {
        const response = await fetch("/api/auth/logout", { method: "POST" });
        if (response.ok) {
            state.currentUser = null;
            showToast("Logged out successfully");
            showAuthView('login');
        }
    } catch (e) {
        showToast("Logout failed", "error");
    }
}

// PASSWORD TOGGLER
function togglePasswordVisibility(inputId, element) {
    const input = document.getElementById(inputId);
    if (!input) return;
    
    if (input.type === "password") {
        input.type = "text";
        element.className = "fa-regular fa-eye-slash toggle-password";
    } else {
        input.type = "password";
        element.className = "fa-regular fa-eye toggle-password";
    }
}

// ==================== DASHBOARD PORTAL LOAD ====================
async function loadDashboardStats() {
    try {
        const res = await fetch("/api/dashboard/stats");
        if (!res.ok) return;
        const data = await res.json();

        // Update counts
        document.getElementById("stat-donors").textContent = data.totalDonors;
        document.getElementById("stat-units").textContent = data.totalBloodUnits;
        document.getElementById("stat-requests").textContent = data.totalRequests;
        document.getElementById("stat-hospitals").textContent = data.totalHospitals;
        
        const badge = document.getElementById("notif-badge");
        if (data.pendingRequests > 0) {
            document.getElementById("stat-pending-req-sub").innerHTML = `<i class="fa-solid fa-clock"></i> ${data.pendingRequests} pending`;
            badge.textContent = data.pendingRequests;
            badge.classList.remove("hidden");
        } else {
            document.getElementById("stat-pending-req-sub").innerHTML = `<i class="fa-solid fa-circle-check"></i> 0 pending`;
            badge.classList.add("hidden");
        }

        // Notifications List populate
        const notifList = document.getElementById("notif-list");
        notifList.innerHTML = "";
        
        if (data.pendingRequests > 0) {
            const notifItem = document.createElement("div");
            notifItem.className = "notif-item";
            notifItem.innerHTML = `
                <div class="notif-icon critical"><i class="fa-solid fa-hand-holding-droplet"></i></div>
                <div>
                    <p><strong>Pending Blood Orders:</strong> You have ${data.pendingRequests} hospital request(s) awaiting approval.</p>
                </div>
            `;
            notifList.appendChild(notifItem);
        }
        
        // Low stocks also trigger warning notifications
        const lowStocks = data.lowStockAlerts.filter(s => s.status === 'Critical');
        if (lowStocks.length > 0) {
            lowStocks.forEach(stock => {
                const notifItem = document.createElement("div");
                notifItem.className = "notif-item";
                notifItem.innerHTML = `
                    <div class="notif-icon warning"><i class="fa-solid fa-triangle-exclamation"></i></div>
                    <div>
                        <p><strong>Critical Stock Level:</strong> Group ${stock.bloodGroup} has only ${stock.availableUnits} bags available.</p>
                    </div>
                `;
                notifList.appendChild(notifItem);
            });
        }
        if (notifList.innerHTML === "") {
            notifList.innerHTML = `<p class="empty-notif">No new alerts.</p>`;
        }

        // Render Chart.js
        renderBloodGroupChart(data.bloodGroupDistribution);

        // Render Recent Activity Logs
        const activityList = document.getElementById("dashboard-activity-list");
        activityList.innerHTML = "";
        if (data.recentActivities.length === 0) {
            activityList.innerHTML = `<li>No recent activity logged.</li>`;
        } else {
            data.recentActivities.forEach(act => {
                const li = document.createElement("li");
                const time = new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                li.innerHTML = `
                    <div class="activity-marker"></div>
                    <div class="activity-info">
                        <p>${act.details}</p>
                        <span>${time} - by ${act.username}</span>
                    </div>
                `;
                activityList.appendChild(li);
            });
        }

        // Render Today's Appointments List
        const apptList = document.getElementById("dashboard-appointments-list");
        apptList.innerHTML = "";
        if (data.todayAppointments.length === 0) {
            apptList.innerHTML = `<li class="no-data">No appointments scheduled today.</li>`;
        } else {
            data.todayAppointments.forEach(appt => {
                const li = document.createElement("li");
                const badgeClass = `badge-status ${appt.status.toLowerCase()}`;
                li.innerHTML = `
                    <div class="appt-left">
                        <span class="appt-time">${appt.appointmentTime.substring(0, 5)}</span>
                        <span class="appt-name">${appt.donorName}</span>
                    </div>
                    <span class="${badgeClass}">${appt.status}</span>
                `;
                apptList.appendChild(li);
            });
        }

        // Render Expiring Units Table
        const expListBody = document.getElementById("dashboard-expiring-list");
        expListBody.innerHTML = "";
        document.getElementById("dash-exp-count").textContent = `${data.expiringUnits.length} unit(s)`;
        if (data.expiringUnits.length === 0) {
            expListBody.innerHTML = `<tr><td colspan="4" class="no-data">No expiring units found.</td></tr>`;
        } else {
            data.expiringUnits.forEach(u => {
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td>#${u.id}</td>
                    <td><span class="badge-table critical">${u.bloodGroup}</span></td>
                    <td>${u.expiryDate}</td>
                    <td><span class="badge-table inactive">Expiring Soon</span></td>
                `;
                expListBody.appendChild(tr);
            });
        }

        // Render Low Inventory Table
        const lowStockBody = document.getElementById("dashboard-low-stock-list");
        lowStockBody.innerHTML = "";
        if (data.lowStockAlerts.length === 0) {
            lowStockBody.innerHTML = `<tr><td colspan="3" class="no-data">All stock counts are healthy.</td></tr>`;
        } else {
            data.lowStockAlerts.forEach(s => {
                const tr = document.createElement("tr");
                const statusClass = s.status === 'Critical' ? 'critical' : 'low';
                tr.innerHTML = `
                    <td><strong>${s.bloodGroup}</strong></td>
                    <td>${s.availableUnits} unit(s)</td>
                    <td><span class="badge-table ${statusClass}">${s.status}</span></td>
                `;
                lowStockBody.appendChild(tr);
            });
        }

    } catch (e) {
        showToast("Error loading stats", "error");
    }
}

function renderBloodGroupChart(distribution) {
    const ctx = document.getElementById('bloodGroupChart');
    if (!ctx) return;

    if (state.bloodGroupChart) {
        state.bloodGroupChart.destroy();
    }

    const labels = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
    const counts = labels.map(l => distribution[l] || 0);

    const isDark = document.body.classList.contains("dark-mode");
    const gridColor = isDark ? "#242838" : "#edf2f7";
    const textColor = isDark ? "#94a3b8" : "#2b2d42";

    state.bloodGroupChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: counts,
                backgroundColor: [
                    '#e63946', '#f1a7b4', '#b7094c', '#d383a1',
                    '#2ec4b6', '#a7dbd5', '#ff9f1c', '#ffd29d'
                ],
                borderWidth: isDark ? 2 : 1,
                borderColor: isDark ? '#12131c' : '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: textColor,
                        font: { family: 'Inter', size: 10 }
                    }
                }
            }
        }
    });
}

// ==================== DONOR MODULE LOAD ====================
async function loadDonors(page = 0) {
    const search = document.getElementById("donor-search-input").value;
    try {
        const res = await fetch(`/api/donors?search=${encodeURIComponent(search)}&page=${page}&size=5`);
        if (!res.ok) return;
        const data = await res.json();

        state.donorsList = data.content;

        const body = document.getElementById("donor-table-body");
        body.innerHTML = "";
        
        if (data.content.length === 0) {
            body.innerHTML = `<tr><td colspan="8" class="no-data">No donor records found.</td></tr>`;
            document.getElementById("donor-pagination").innerHTML = "";
            return;
        }

        data.content.forEach(d => {
            const tr = document.createElement("tr");
            const photo = d.photo && d.photo.trim() !== "" ? d.photo : "https://via.placeholder.com/32";
            const lastDonation = d.lastDonationDate || "Never";
            const statusClass = `badge-table ${d.status.toLowerCase()}`;
            
            tr.innerHTML = `
                <td>#${d.id}</td>
                <td><img src="${photo}" class="table-avatar" alt="Avatar"></td>
                <td><strong>${d.fullName}</strong></td>
                <td><span class="badge-table critical">${d.bloodGroup}</span></td>
                <td>${d.phone}</td>
                <td>${lastDonation}</td>
                <td><span class="${statusClass}">${d.status}</span></td>
                <td>
                    <div class="table-actions">
                        <button class="action-icon-btn edit" onclick="editDonor(${d.id})"><i class="fa-regular fa-pen-to-square"></i></button>
                        <button class="action-icon-btn delete" onclick="deleteDonor(${d.id})"><i class="fa-regular fa-trash-can"></i></button>
                    </div>
                </td>
            `;
            body.appendChild(tr);
        });

        // Render Pagination
        renderPagination("donor-pagination", data.totalPages, data.number, loadDonors);

    } catch (e) {
        showToast("Failed to fetch donors", "error");
    }
}

function renderPagination(containerId, totalPages, currentPage, loadFunc) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = "";
    
    // Prev button
    const prevBtn = document.createElement("button");
    prevBtn.className = "pagination-btn";
    prevBtn.innerHTML = '<i class="fa-solid fa-angle-left"></i>';
    prevBtn.disabled = currentPage === 0;
    prevBtn.onclick = () => loadFunc(currentPage - 1);
    container.appendChild(prevBtn);

    // Page numbers
    for (let i = 0; i < totalPages; i++) {
        const btn = document.createElement("button");
        btn.className = `pagination-btn ${i === currentPage ? 'active' : ''}`;
        btn.textContent = i + 1;
        btn.onclick = () => loadFunc(i);
        container.appendChild(btn);
    }

    // Next button
    const nextBtn = document.createElement("button");
    nextBtn.className = "pagination-btn";
    nextBtn.innerHTML = '<i class="fa-solid fa-angle-right"></i>';
    nextBtn.disabled = currentPage === totalPages - 1 || totalPages === 0;
    nextBtn.onclick = () => loadFunc(currentPage + 1);
    container.appendChild(nextBtn);
}

function editDonor(id) {
    const donor = state.donorsList.find(d => d.id === id);
    if (!donor) return;

    document.getElementById("donor-modal-title").textContent = "Edit Donor";
    document.getElementById("donor-edit-id").value = donor.id;
    document.getElementById("donor-fullname").value = donor.fullName;
    document.getElementById("donor-age").value = donor.age;
    document.getElementById("donor-gender").value = donor.gender;
    document.getElementById("donor-bloodgroup").value = donor.bloodGroup;
    document.getElementById("donor-phone").value = donor.phone;
    document.getElementById("donor-email").value = donor.email || "";
    document.getElementById("donor-address").value = donor.address || "";
    document.getElementById("donor-lastdonation").value = donor.lastDonationDate || "";
    document.getElementById("donor-status").value = donor.status;

    openModal('add-donor-modal');
}

async function deleteDonor(id) {
    if (!confirm("Are you sure you want to delete this donor?")) return;

    try {
        const res = await fetch(`/api/donors/${id}`, { method: "DELETE" });
        if (res.ok) {
            showToast("Donor deleted successfully");
            loadDonors(0);
        } else {
            showToast("Failed to delete donor", "error");
        }
    } catch (e) {
        showToast("Error deleting donor", "error");
    }
}

// ==================== BLOOD INVENTORY LOAD ====================
async function loadInventory() {
    try {
        // Load aggregate summary
        const stockRes = await fetch("/api/inventory/stock");
        if (stockRes.ok) {
            const stocks = await stockRes.json();
            const body = document.getElementById("inventory-stock-summary-body");
            body.innerHTML = "";
            
            stocks.forEach(s => {
                const tr = document.createElement("tr");
                let statusClass = "available";
                if (s.availableUnits <= 10) statusClass = "critical";
                else if (s.availableUnits <= 25) statusClass = "low";
                
                tr.innerHTML = `
                    <td><strong>${s.bloodGroup}</strong></td>
                    <td>${s.totalUnits} bag(s)</td>
                    <td>${s.availableUnits} bag(s)</td>
                    <td>${s.expiringSoonUnits} bag(s)</td>
                    <td>${s.expiredUnits} bag(s)</td>
                    <td><span class="badge-table ${statusClass}">${statusClass.toUpperCase()}</span></td>
                `;
                body.appendChild(tr);
            });
        }

        // Load detailed lists
        const unitsRes = await fetch("/api/inventory/units");
        if (unitsRes.ok) {
            const units = await unitsRes.json();
            const body = document.getElementById("inventory-details-body");
            body.innerHTML = "";

            if (units.length === 0) {
                body.innerHTML = `<tr><td colspan="7" class="no-data">No blood bags in inventory.</td></tr>`;
                return;
            }

            units.forEach(u => {
                const tr = document.createElement("tr");
                const badgeClass = u.status === 'Available' ? 'available' : 'expired';
                
                tr.innerHTML = `
                    <td>#${u.id}</td>
                    <td><span class="badge-table critical">${u.bloodGroup}</span></td>
                    <td>${u.units} unit(s)</td>
                    <td>${u.collectionDate}</td>
                    <td>${u.expiryDate}</td>
                    <td><span class="badge-table ${badgeClass}">${u.status}</span></td>
                    <td>
                        <button class="action-icon-btn delete" onclick="deleteBloodBag(${u.id})"><i class="fa-regular fa-trash-can"></i></button>
                    </td>
                `;
                body.appendChild(tr);
            });
        }

    } catch (e) {
        showToast("Error loading inventory", "error");
    }
}

function switchInventorySubView(view) {
    state.inventorySubView = view;
    
    const btnSummary = document.getElementById("btn-inventory-summary");
    const btnDetails = document.getElementById("btn-inventory-details");
    const divSummary = document.getElementById("inventory-summary-view");
    const divDetails = document.getElementById("inventory-details-view");

    if (view === 'summary') {
        btnSummary.classList.add("active");
        btnDetails.classList.remove("active");
        divSummary.classList.remove("hidden");
        divDetails.classList.add("hidden");
    } else {
        btnSummary.classList.remove("active");
        btnDetails.classList.add("active");
        divSummary.classList.add("hidden");
        divDetails.classList.remove("hidden");
    }
}

function filterInventoryTable() {
    const search = document.getElementById("inventory-search-input").value.toLowerCase();
    
    // Filter summary rows
    const summaryRows = document.querySelectorAll("#inventory-stock-summary-body tr");
    summaryRows.forEach(row => {
        const text = row.textContent.toLowerCase();
        if (text.includes(search)) row.classList.remove("hidden");
        else row.classList.add("hidden");
    });

    // Filter detailed rows
    const detailRows = document.querySelectorAll("#inventory-details-body tr");
    detailRows.forEach(row => {
        const text = row.textContent.toLowerCase();
        if (text.includes(search)) row.classList.remove("hidden");
        else row.classList.add("hidden");
    });
}

async function deleteBloodBag(id) {
    if (!confirm("Are you sure you want to discard this blood bag?")) return;
    try {
        const res = await fetch(`/api/inventory/units/${id}`, { method: "DELETE" });
        if (res.ok) {
            showToast("Blood bag removed successfully");
            loadInventory();
        } else {
            showToast("Failed to remove blood bag", "error");
        }
    } catch (e) {
        showToast("Network error", "error");
    }
}

async function purgeExpiredInventory() {
    try {
        const res = await fetch("/api/inventory/units/expired", { method: "DELETE" });
        if (res.ok) {
            const data = await res.json();
            showToast(data.message);
            loadInventory();
        } else {
            showToast("Failed to purge expired blood", "error");
        }
    } catch (e) {
        showToast("Network error", "error");
    }
}

// ==================== HOSPITAL MODULE LOAD ====================
async function loadHospitals() {
    const search = document.getElementById("hospital-search-input").value;
    try {
        const res = await fetch(`/api/hospitals?search=${encodeURIComponent(search)}`);
        if (!res.ok) return;
        const data = await res.json();
        
        state.hospitalsList = data;

        const body = document.getElementById("hospital-table-body");
        body.innerHTML = "";

        if (data.length === 0) {
            body.innerHTML = `<tr><td colspan="6" class="no-data">No hospital records found.</td></tr>`;
            return;
        }

        data.forEach(h => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>#${h.id}</td>
                <td><strong>${h.hospitalName}</strong></td>
                <td>${h.phone}</td>
                <td>${h.address}</td>
                <td>${h.contactPerson}</td>
                <td>
                    <div class="table-actions">
                        <button class="action-icon-btn edit" onclick="editHospital(${h.id})"><i class="fa-regular fa-pen-to-square"></i></button>
                        <button class="action-icon-btn delete" onclick="deleteHospital(${h.id})"><i class="fa-regular fa-trash-can"></i></button>
                    </div>
                </td>
            `;
            body.appendChild(tr);
        });

    } catch (e) {
        showToast("Failed to load hospitals", "error");
    }
}

function editHospital(id) {
    const hospital = state.hospitalsList.find(h => h.id === id);
    if (!hospital) return;

    document.getElementById("hospital-modal-title").textContent = "Edit Hospital";
    document.getElementById("hospital-edit-id").value = hospital.id;
    document.getElementById("hosp-name").value = hospital.hospitalName;
    document.getElementById("hosp-phone").value = hospital.phone;
    document.getElementById("hosp-address").value = hospital.address;
    document.getElementById("hosp-contact").value = hospital.contactPerson;

    openModal('add-hospital-modal');
}

async function deleteHospital(id) {
    if (!confirm("Are you sure you want to remove this hospital?")) return;
    try {
        const res = await fetch(`/api/hospitals/${id}`, { method: "DELETE" });
        if (res.ok) {
            showToast("Hospital deleted successfully");
            loadHospitals();
        } else {
            showToast("Failed to delete hospital", "error");
        }
    } catch (e) {
        showToast("Connection issue", "error");
    }
}

// ==================== BLOOD REQUESTS LOAD ====================
async function loadBloodRequests() {
    const search = document.getElementById("request-search-input").value;
    try {
        const res = await fetch(`/api/requests?search=${encodeURIComponent(search)}`);
        if (!res.ok) return;
        const data = await res.json();

        const body = document.getElementById("request-table-body");
        body.innerHTML = "";

        if (data.length === 0) {
            body.innerHTML = `<tr><td colspan="7" class="no-data">No blood requests logged.</td></tr>`;
            return;
        }

        data.forEach(r => {
            const tr = document.createElement("tr");
            const priorityClass = `badge-table ${r.priority.toLowerCase() === 'low' ? 'low-prio' : r.priority.toLowerCase()}`;
            const statusClass = `badge-table ${r.status.toLowerCase()}`;
            
            let actions = "";
            if (r.status === 'Pending') {
                actions = `
                    <button class="btn-inline-approve" onclick="approveRequest(${r.id})">Approve</button>
                    <button class="btn-inline-reject" onclick="rejectRequest(${r.id})">Reject</button>
                `;
            } else {
                actions = `<span class="text-secondary">-</span>`;
            }

            tr.innerHTML = `
                <td>#${r.id}</td>
                <td><strong>${r.hospitalName}</strong></td>
                <td><span class="badge-table critical">${r.bloodGroup}</span></td>
                <td>${r.quantity} unit(s)</td>
                <td><span class="${priorityClass}">${r.priority.toUpperCase()}</span></td>
                <td><span class="${statusClass}">${r.status}</span></td>
                <td><div class="table-actions">${actions}</div></td>
            `;
            body.appendChild(tr);
        });

    } catch (e) {
        showToast("Failed to load requests", "error");
    }
}

async function approveRequest(id) {
    if (!confirm("Confirm approval of this request? Compatible blood units will be automatically allocated from stock.")) return;
    try {
        const res = await fetch(`/api/requests/${id}/approve`, { method: "POST" });
        if (res.ok) {
            showToast("Request approved, inventory updated!");
            loadBloodRequests();
        } else {
            const data = await res.json();
            showToast(data.message || "Failed to approve request", "error");
        }
    } catch (e) {
        showToast("Network error", "error");
    }
}

async function rejectRequest(id) {
    if (!confirm("Are you sure you want to reject this request?")) return;
    try {
        const res = await fetch(`/api/requests/${id}/reject`, { method: "POST" });
        if (res.ok) {
            showToast("Request marked as Rejected");
            loadBloodRequests();
        } else {
            showToast("Failed to reject request", "error");
        }
    } catch (e) {
        showToast("Network error", "error");
    }
}

// ==================== CALENDAR & APPOINTMENTS LOAD ====================
async function loadAppointmentsCalendar() {
    const year = state.calendarYear;
    const month = state.calendarMonth;

    // Load monthly range boundary dates
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const startStr = firstDay.toISOString().split('T')[0];
    const endStr = lastDay.toISOString().split('T')[0];

    try {
        // Fetch appointments in range
        const res = await fetch(`/api/appointments?start=${startStr}&end=${endStr}`);
        if (!res.ok) return;
        const appointments = await res.json();

        // Update Calendar Title
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        document.getElementById("calendar-month-year").textContent = `${monthNames[month]} ${year}`;

        // Build Calendar Grid
        const grid = document.getElementById("calendar-days-container");
        grid.innerHTML = "";

        const startDayOfWeek = firstDay.getDay(); // 0 is Sunday
        const numDays = lastDay.getDate();

        // Empty cells for alignment before first day of month
        for (let i = 0; i < startDayOfWeek; i++) {
            const cell = document.createElement("div");
            cell.className = "calendar-day empty";
            grid.appendChild(cell);
        }

        // Populate days
        const todayStr = new Date().toISOString().split('T')[0];

        for (let day = 1; day <= numDays; day++) {
            const cell = document.createElement("div");
            const dayDate = new Date(year, month, day);
            const dateStr = dayDate.toISOString().split('T')[0];
            
            cell.className = "calendar-day";
            if (dateStr === todayStr) {
                cell.classList.add("today");
            }

            cell.innerHTML = `<span class="day-number">${day}</span>`;

            // Filter appointments on this specific day
            const dayAppts = appointments.filter(a => a.appointmentDate === dateStr);
            if (dayAppts.length > 0) {
                const eventWrapper = document.createElement("div");
                eventWrapper.className = "event-wrapper-cal";
                
                dayAppts.forEach(appt => {
                    const evt = document.createElement("div");
                    evt.className = `calendar-event ${appt.status.toLowerCase()}`;
                    evt.textContent = `${appt.appointmentTime.substring(0, 5)} - ${appt.donorName}`;
                    evt.title = `${appt.donorName} (${appt.status})`;
                    eventWrapper.appendChild(evt);
                });
                
                cell.appendChild(eventWrapper);
            }

            grid.appendChild(cell);
        }

        // Load today's list on side tasks panel
        loadTodayAppointmentsList();

    } catch (e) {
        showToast("Failed to load appointments calendar", "error");
    }
}

async function loadTodayAppointmentsList() {
    try {
        const res = await fetch("/api/appointments/today");
        if (!res.ok) return;
        const data = await res.json();

        const checklist = document.getElementById("appointment-today-checklist");
        checklist.innerHTML = "";

        if (data.length === 0) {
            checklist.innerHTML = `<li class="no-data">No appointments today.</li>`;
            return;
        }

        data.forEach(appt => {
            const li = document.createElement("li");
            li.className = appt.status.toLowerCase();
            
            let actionBtn = "";
            if (appt.status === 'Pending') {
                actionBtn = `
                    <div class="task-actions">
                        <button class="btn btn-primary btn-sm" onclick="updateAppointmentStatus(${appt.id}, 'Confirmed')">Confirm</button>
                        <button class="btn btn-secondary btn-sm" onclick="updateAppointmentStatus(${appt.id}, 'Cancelled')">Cancel</button>
                    </div>
                `;
            } else if (appt.status === 'Confirmed') {
                actionBtn = `
                    <div class="task-actions">
                        <button class="btn btn-warning btn-sm" onclick="updateAppointmentStatus(${appt.id}, 'Completed')">Mark Attendance (Complete)</button>
                    </div>
                `;
            }

            li.innerHTML = `
                <div class="task-header">
                    <h4>${appt.donorName}</h4>
                    <span class="time">${appt.appointmentTime.substring(0, 5)}</span>
                </div>
                <div class="task-body">
                    <p>Status: <strong>${appt.status}</strong></p>
                </div>
                ${actionBtn}
            `;
            checklist.appendChild(li);
        });

    } catch (e) {
        showToast("Error loading daily schedule", "error");
    }
}

async function updateAppointmentStatus(id, status) {
    try {
        const res = await fetch(`/api/appointments/${id}/status`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status })
        });

        if (res.ok) {
            showToast(`Appointment status updated to ${status}!`);
            loadAppointmentsCalendar();
        } else {
            showToast("Failed to update status", "error");
        }
    } catch (e) {
        showToast("Connection failed", "error");
    }
}

function changeMonth(direction) {
    state.calendarMonth += direction;
    if (state.calendarMonth < 0) {
        state.calendarMonth = 11;
        state.calendarYear--;
    } else if (state.calendarMonth > 11) {
        state.calendarMonth = 0;
        state.calendarYear++;
    }
    loadAppointmentsCalendar();
}

// ==================== DONATION HISTORY LOAD ====================
async function loadDonationHistory() {
    const search = document.getElementById("history-search-input").value;
    try {
        const res = await fetch(`/api/donations?search=${encodeURIComponent(search)}`);
        if (!res.ok) return;
        const data = await res.json();

        const body = document.getElementById("history-table-body");
        body.innerHTML = "";

        if (data.length === 0) {
            body.innerHTML = `<tr><td colspan="7" class="no-data">No donation history recorded.</td></tr>`;
            return;
        }

        data.forEach(d => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>#${d.id}</td>
                <td><strong>${d.donorName}</strong></td>
                <td><span class="badge-table critical">${d.bloodGroup}</span></td>
                <td>${d.donationDate}</td>
                <td>${d.units} unit(s)</td>
                <td>${d.supervisingDoctor}</td>
                <td>${d.remarks || "-"}</td>
            `;
            body.appendChild(tr);
        });

    } catch (e) {
        showToast("Failed to load history", "error");
    }
}

// ==================== REPORTS SYSTEM AND EXPORTS ====================
async function downloadReport(reportType, format) {
    let url = `/api/reports/${reportType}`;
    let params = [];

    if (reportType === 'donation') {
        const start = document.getElementById("rep-don-start").value;
        const end = document.getElementById("rep-don-end").value;
        const group = document.getElementById("rep-don-group").value;
        
        if (start) params.push(`startDate=${start}`);
        if (end) params.push(`endDate=${end}`);
        if (group) params.push(`bloodGroup=${encodeURIComponent(group)}`);
    } else if (reportType === 'inventory') {
        const group = document.getElementById("rep-inv-group").value;
        const status = document.getElementById("rep-inv-status").value;

        if (group) params.push(`bloodGroup=${encodeURIComponent(group)}`);
        if (status) params.push(`status=${encodeURIComponent(status)}`);
    } else if (reportType === 'request') {
        const start = document.getElementById("rep-req-start").value;
        const end = document.getElementById("rep-req-end").value;
        const status = document.getElementById("rep-req-status").value;

        if (start) params.push(`startDate=${start}`);
        if (end) params.push(`endDate=${end}`);
        if (status) params.push(`status=${encodeURIComponent(status)}`);
    }

    if (params.length > 0) {
        url += "?" + params.join("&");
    }

    try {
        const res = await fetch(url);
        if (!res.ok) {
            showToast("Failed to fetch report data", "error");
            return;
        }
        const data = await res.json();
        
        if (data.length === 0) {
            showToast("No records found for current filters", "warning");
            return;
        }

        if (format === 'excel') {
            exportToExcel(reportType, data);
        } else {
            exportToPDF(reportType, data);
        }

    } catch (e) {
        showToast("Error generating report", "error");
    }
}

function exportToExcel(reportType, data) {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    XLSX.writeFile(wb, `${reportType}_report_${new Date().toISOString().split('T')[0]}.xlsx`);
    showToast("Excel downloaded successfully!");
}

function exportToPDF(reportType, data) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Header design
    doc.setFillColor(183, 9, 76); // Deep red accent
    doc.rect(0, 0, 210, 30, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont("Outfit", "bold");
    doc.setFontSize(20);
    doc.text("BLOOD BANK MANAGEMENT SYSTEM", 15, 20);

    doc.setTextColor(40, 40, 40);
    doc.setFont("Inter", "bold");
    doc.setFontSize(14);
    doc.text(`${reportType.toUpperCase()} REPORT`, 15, 45);
    
    doc.setFont("Inter", "normal");
    doc.setFontSize(10);
    doc.text(`Generated Date: ${new Date().toLocaleDateString()}`, 15, 52);
    
    let columns = [];
    let rows = [];

    if (reportType === 'donation') {
        columns = ["ID", "Donor Name", "Blood Group", "Date", "Units", "Supervising Doctor", "Remarks"];
        rows = data.map(r => [r.id, r.donorName, r.bloodGroup, r.donationDate, r.units, r.supervisingDoctor, r.remarks || ""]);
    } else if (reportType === 'inventory') {
        columns = ["ID", "Blood Group", "Units", "Collection Date", "Expiry Date", "Status"];
        rows = data.map(u => [u.id, u.bloodGroup, u.units, u.collectionDate, u.expiryDate, u.status]);
    } else if (reportType === 'request') {
        columns = ["Request ID", "Hospital", "Blood Group", "Units", "Priority", "Status", "Request Date"];
        rows = data.map(r => [r.id, r.hospitalName, r.bloodGroup, r.quantity, r.priority, r.status, r.requestDate]);
    } else if (reportType === 'hospital') {
        columns = ["ID", "Hospital Name", "Phone", "Address", "Contact Person"];
        rows = data.map(h => [h.id, h.hospitalName, h.phone, h.address, h.contactPerson]);
    }

    doc.autoTable({
        startY: 60,
        head: [columns],
        body: rows,
        headStyles: { fillColor: [183, 9, 76] },
        alternateRowStyles: { fillColor: [248, 249, 250] },
        theme: 'striped'
    });

    doc.save(`${reportType}_report_${new Date().toISOString().split('T')[0]}.pdf`);
    showToast("PDF downloaded successfully!");
}

// ==================== DYNAMIC MODALS OVERLAY DIALOGS ====================
function openModal(modalId) {
    document.getElementById("modal-backdrop").classList.remove("hidden");
    document.getElementById(modalId).classList.remove("hidden");
    
    // Dropdowns options loader for modals
    if (modalId === 'add-blood-modal') loadDonorsDropdown('blood-donor-select');
    if (modalId === 'add-request-modal') loadHospitalsDropdown('req-hospital-select');
    if (modalId === 'add-appointment-modal') loadDonorsDropdown('appt-donor-select');
    if (modalId === 'add-donation-modal') loadDonorsDropdown('don-donor-select');
}

function openAddAppointmentModal() {
    // Check if a specific date was selected, otherwise default to today
    const dateInput = document.getElementById("appt-date");
    if (!dateInput.value) {
        dateInput.value = new Date().toISOString().split('T')[0];
    }
    openModal('add-appointment-modal');
}

function closeModal(modalId) {
    document.getElementById("modal-backdrop").classList.add("hidden");
    document.getElementById(modalId).classList.add("hidden");
    
    // Clear forms inside modal
    const form = document.querySelector(`#${modalId} form`);
    if (form) {
        form.reset();
        const idField = form.querySelector('input[type="hidden"]');
        if (idField) idField.value = "";
    }

    // Reset titles
    const title = document.getElementById("donor-modal-title");
    if (title) title.textContent = "Add Donor";
    const hospTitle = document.getElementById("hospital-modal-title");
    if (hospTitle) hospTitle.textContent = "Add Hospital";
}

function closeAllModals() {
    const modals = document.querySelectorAll(".modal");
    modals.forEach(m => m.classList.add("hidden"));
    document.getElementById("modal-backdrop").classList.add("hidden");
}

// Dropdown Populate Helpers
async function loadDonorsDropdown(dropdownId) {
    const dropdown = document.getElementById(dropdownId);
    if (!dropdown) return;

    try {
        const res = await fetch("/api/donors?search=&page=0&size=100");
        if (res.ok) {
            const data = await res.json();
            
            // Keep first option (placeholder default)
            const firstOpt = dropdown.options[0];
            dropdown.innerHTML = "";
            dropdown.appendChild(firstOpt);

            data.content.forEach(d => {
                const opt = document.createElement("option");
                opt.value = d.id;
                opt.textContent = `${d.fullName} (${d.bloodGroup})`;
                dropdown.appendChild(opt);
            });
        }
    } catch (e) {
        console.error("Failed to load donors dropdown options", e);
    }
}

async function loadHospitalsDropdown(dropdownId) {
    const dropdown = document.getElementById(dropdownId);
    if (!dropdown) return;

    try {
        const res = await fetch("/api/hospitals?search=");
        if (res.ok) {
            const data = await res.json();
            
            const firstOpt = dropdown.options[0];
            dropdown.innerHTML = "";
            dropdown.appendChild(firstOpt);

            data.forEach(h => {
                const opt = document.createElement("option");
                opt.value = h.id;
                opt.textContent = h.hospitalName;
                dropdown.appendChild(opt);
            });
        }
    } catch (e) {
        console.error("Failed to load hospitals dropdown options", e);
    }
}
