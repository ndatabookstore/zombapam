// Dashboard functionality

// Initialize dashboard when page loads
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('dashboard.html')) {
        loadDashboardData();
        initializeCharts();
        loadRecentLogs();
        loadUpcomingPM();
        loadTeamStatus();
    }
});

// Load all dashboard data
function loadDashboardData() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    
    // Update stats
    const totalEquipment = pamData.equipment.length;
    const operational = pamData.equipment.filter(e => e.status === 'operational').length;
    const maintenance = pamData.equipment.filter(e => e.status === 'maintenance').length;
    const outOfService = pamData.equipment.filter(e => e.status === 'out-of-service').length;
    
    document.getElementById('totalEquipment').textContent = totalEquipment;
    document.getElementById('operationalCount').textContent = operational;
    document.getElementById('maintenanceCount').textContent = maintenance;
    document.getElementById('outOfServiceCount').textContent = outOfService;
}

// Initialize charts
function initializeCharts() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const ctx = document.getElementById('deptChart')?.getContext('2d');
    
    if (ctx) {
        // Count equipment by department
        const deptCount = {};
        pamData.equipment.forEach(eq => {
            deptCount[eq.department] = (deptCount[eq.department] || 0) + 1;
        });
        
        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(deptCount),
                datasets: [{
                    data: Object.values(deptCount),
                    backgroundColor: [
                        '#3498db',
                        '#2ecc71',
                        '#f1c40f',
                        '#e74c3c',
                        '#9b59b6',
                        '#1abc9c',
                        '#e67e22',
                        '#34495e'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
}

// Load recent maintenance logs
function loadRecentLogs() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const recentLogs = document.getElementById('recentLogs');
    
    if (recentLogs) {
        // Get 5 most recent logs
        const logs = pamData.maintenanceLogs
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);
        
        let html = '<table class="maintenance-table">';
        html += `
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Equipment</th>
                    <th>Technician</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
        `;
        
        logs.forEach(log => {
            const statusClass = log.status === 'completed' ? 'completed' : 
                               log.status === 'in-progress' ? 'in-progress' : 'pending';
            
            html += `
                <tr onclick="viewLogDetails('${log.id}')" style="cursor: pointer;">
                    <td>${formatDate(log.date)}</td>
                    <td>${log.equipmentName}</td>
                    <td>${log.technician}</td>
                    <td><span class="status-badge ${statusClass}">${log.status}</span></td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        recentLogs.innerHTML = html;
    }
}

// Load upcoming preventive maintenance
function loadUpcomingPM() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const upcomingPM = document.getElementById('upcomingPM');
    
    if (upcomingPM) {
        // Get equipment with PM due within 7 days
        const today = new Date();
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);
        
        const upcoming = pamData.equipment
            .filter(eq => {
                const pmDate = new Date(eq.nextMaintenance);
                return pmDate >= today && pmDate <= nextWeek;
            })
            .sort((a, b) => new Date(a.nextMaintenance) - new Date(b.nextMaintenance))
            .slice(0, 5);
        
        if (upcoming.length > 0) {
            let html = '<div class="pm-list">';
            upcoming.forEach(eq => {
                const daysUntil = Math.ceil((new Date(eq.nextMaintenance) - today) / (1000 * 60 * 60 * 24));
                html += `
                    <div class="pm-item" onclick="viewEquipment('${eq.id}')" style="cursor: pointer;">
                        <div class="pm-info">
                            <strong>${eq.name}</strong>
                            <span class="pm-department">${eq.department}</span>
                        </div>
                        <div class="pm-date">
                            Due: ${formatDate(eq.nextMaintenance)}
                            <span class="pm-days">(${daysUntil} days)</span>
                        </div>
                    </div>
                `;
            });
            html += '</div>';
            upcomingPM.innerHTML = html;
        } else {
            upcomingPM.innerHTML = '<p class="no-data">No upcoming preventive maintenance</p>';
        }
    }
}

// Load team online status
function loadTeamStatus() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const onlineTeam = document.getElementById('onlineTeam');
    
    if (onlineTeam) {
        const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
        const onlineUsers = pamData.users
            .filter(u => u.id !== currentUser.id) // Exclude current user
            .sort((a, b) => {
                // Sort online users first
                if (a.online && !b.online) return -1;
                if (!a.online && b.online) return 1;
                return 0;
            });
        
        let html = '<div class="team-list">';
        onlineUsers.forEach(user => {
            const statusClass = user.online ? 'online' : 'offline';
            const lastActive = user.lastActive ? formatDateTime(user.lastActive) : 'Unknown';
            
            html += `
                <div class="team-member" onclick="startChat('${user.id}')" style="cursor: pointer;">
                    <div class="member-avatar ${statusClass}">
                        ${user.avatar}
                    </div>
                    <div class="member-info">
                        <strong>${user.name}</strong>
                        <span class="member-role">${user.position}</span>
                        <span class="member-status ${statusClass}">
                            ${user.online ? '● Online' : `Last seen: ${lastActive}`}
                        </span>
                    </div>
                </div>
            `;
        });
        html += '</div>';
        onlineTeam.innerHTML = html;
    }
}

// View log details (to be implemented)
function viewLogDetails(logId) {
    // Navigate to maintenance log page with specific log selected
    window.location.href = `maintenance-log.html?log=${logId}`;
}

// View equipment details
function viewEquipment(equipmentId) {
    window.location.href = `equipment.html?id=${equipmentId}`;
}

// Start chat with team member
function startChat(userId) {
    window.location.href = `chat.html?user=${userId}`;
}

// Helper function to format date
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
}

// Helper function to format date and time
function formatDateTime(dateString) {
    const options = { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    return new Date(dateString).toLocaleDateString('en-US', options);
}