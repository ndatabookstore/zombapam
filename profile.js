// Profile Functionality

let currentUser = null;
let userProfile = null;

// Initialize profile page
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('profile.html')) {
        currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
        loadProfileData();
        loadRecentActivity();
        loadCertifications();
    }
});

// Load profile data
function loadProfileData() {
    if (!currentUser) return;
    
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const user = pamData.users.find(u => u.id === currentUser.id);
    
    if (user) {
        userProfile = user;
        displayProfileData(user);
    }
}

// Display profile data
function displayProfileData(user) {
    // Update avatar
    document.getElementById('avatarInitials').textContent = user.avatar;
    
    // Update name and position
    document.getElementById('profileName').textContent = user.name;
    document.getElementById('profilePosition').textContent = user.position;
    
    // Update status
    const statusEl = document.getElementById('profileStatus');
    statusEl.textContent = user.online ? 'Online' : 'Offline';
    statusEl.className = `profile-status ${user.online ? 'online' : 'offline'}`;
    
    // Update personal information
    document.getElementById('displayName').textContent = user.name;
    document.getElementById('displayUsername').textContent = user.username;
    document.getElementById('displayPosition').textContent = user.position;
    document.getElementById('displayEmployeeId').textContent = `PAM-${user.id.toString().padStart(3, '0')}`;
    
    // Update contact information (using sample data)
    document.getElementById('displayEmail').textContent = `${user.username.toLowerCase()}@zombacentral.mw`;
    document.getElementById('displayPhone').textContent = '+265 888 123 456';
    document.getElementById('displayExtension').textContent = '1234';
    document.getElementById('displayEmergency').textContent = 'Mrs. ' + user.name.split(' ').pop() + ' - +265 999 123 456';
    
    // Update work statistics
    updateWorkStatistics(user);
}

// Update work statistics
function updateWorkStatistics(user) {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    
    // Count maintenance tasks by this user
    const userTasks = pamData.maintenanceLogs.filter(log => 
        log.technician === user.name || 
        (user.role === 'head' && log.technician) // Head can see all
    );
    
    const completedTasks = userTasks.filter(log => log.status === 'completed').length;
    const uniqueEquipment = new Set(userTasks.map(log => log.equipmentId)).size;
    
    document.getElementById('tasksCompleted').textContent = completedTasks;
    document.getElementById('equipmentServiced').textContent = uniqueEquipment;
    
    // Years of experience (sample data based on role)
    const yearsExp = user.role === 'head' ? '10+' : 
                     user.role === 'senior' ? '7' : 
                     user.role === 'technician' ? '4' : '1';
    document.getElementById('yearsExp').textContent = yearsExp;
    
    // Certifications count
    const certCount = user.role === 'head' ? '5' : 
                      user.role === 'senior' ? '4' : 
                      user.role === 'technician' ? '3' : '1';
    document.getElementById('certCount').textContent = certCount;
}

// Load recent activity
function loadRecentActivity() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const activityEl = document.getElementById('recentActivity');
    
    // Get user's recent maintenance logs
    const userLogs = pamData.maintenanceLogs
        .filter(log => log.technician === currentUser.name)
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);
    
    if (userLogs.length === 0) {
        activityEl.innerHTML = '<p class="no-data">No recent activity found.</p>';
        return;
    }
    
    let html = '<div class="timeline">';
    userLogs.forEach(log => {
        const statusIcon = log.status === 'completed' ? 'fa-check-circle' :
                          log.status === 'in-progress' ? 'fa-spinner' : 'fa-clock';
        const statusColor = log.status === 'completed' ? 'green' :
                           log.status === 'in-progress' ? 'blue' : 'yellow';
        
        html += `
            <div class="timeline-item">
                <div class="timeline-icon ${statusColor}">
                    <i class="fas ${statusIcon}"></i>
                </div>
                <div class="timeline-content">
                    <h4>${log.equipmentName}</h4>
                    <p>${truncateText(log.issue, 100)}</p>
                    <span class="timeline-date">${formatDateTime(log.date)}</span>
                    <span class="timeline-status ${log.status}">${log.status}</span>
                </div>
            </div>
        `;
    });
    html += '</div>';
    
    activityEl.innerHTML = html;
}

// Load certifications
function loadCertifications() {
    const certsEl = document.getElementById('certificationsList');
    
    // Sample certifications based on role
    const certifications = {
        head: [
            { name: 'Certified Biomedical Equipment Technician (CBET)', date: '2023', expiry: '2026' },
            { name: 'Healthcare Technology Management', date: '2022', expiry: '2025' },
            { name: 'Medical Device Cybersecurity', date: '2023', expiry: '2024' },
            { name: 'Lean Six Sigma Green Belt', date: '2021', expiry: 'Never' },
            { name: 'Project Management Professional (PMP)', date: '2020', expiry: '2026' }
        ],
        senior: [
            { name: 'Certified Biomedical Equipment Technician (CBET)', date: '2022', expiry: '2025' },
            { name: 'Advanced Medical Electronics', date: '2021', expiry: '2024' },
            { name: 'Imaging Equipment Specialist', date: '2023', expiry: '2026' },
            { name: 'Medical Gas Systems', date: '2022', expiry: '2025' }
        ],
        technician: [
            { name: 'Biomedical Equipment Technician', date: '2023', expiry: '2026' },
            { name: 'Electrical Safety in Healthcare', date: '2023', expiry: '2024' },
            { name: 'Ventilator Maintenance', date: '2022', expiry: '2025' }
        ],
        intern: [
            { name: 'Basic Biomedical Engineering', date: '2024', expiry: '2025' },
            { name: 'Healthcare Safety Orientation', date: '2024', expiry: '2025' }
        ]
    };
    
    const userCerts = certifications[currentUser.role] || certifications.intern;
    
    let html = '<div class="certs-grid">';
    userCerts.forEach(cert => {
        html += `
            <div class="cert-card">
                <i class="fas fa-certificate"></i>
                <div class="cert-info">
                    <h4>${cert.name}</h4>
                    <p>Issued: ${cert.date} | Expires: ${cert.expiry}</p>
                </div>
            </div>
        `;
    });
    html += '</div>';
    
    certsEl.innerHTML = html;
}

// Edit profile
function editProfile() {
    // Populate form with current data
    document.getElementById('editName').value = userProfile.name;
    document.getElementById('editEmail').value = `${userProfile.username.toLowerCase()}@zombacentral.mw`;
    document.getElementById('editPhone').value = '+265 888 123 456';
    document.getElementById('editExtension').value = '1234';
    document.getElementById('editEmergency').value = `Mrs. ${userProfile.name.split(' ').pop()} - +265 999 123 456`;
    document.getElementById('editSignature').value = userProfile.name;
    
    document.getElementById('editProfileModal').classList.add('active');
}

// Save profile changes
function saveProfileChanges() {
    const form = document.getElementById('editProfileForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    // Update user data
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const userIndex = pamData.users.findIndex(u => u.id === currentUser.id);
    
    if (userIndex !== -1) {
        pamData.users[userIndex].name = document.getElementById('editName').value;
        
        // Save to localStorage
        localStorage.setItem('pamData', JSON.stringify(pamData));
        
        // Update session
        sessionStorage.setItem('currentUser', JSON.stringify(pamData.users[userIndex]));
        
        // Reload profile
        currentUser = pamData.users[userIndex];
        loadProfileData();
        
        // Close modal
        closeEditProfileModal();
        
        alert('Profile updated successfully!');
    }
}

// Change password
function changePassword() {
    document.getElementById('changePasswordForm').reset();
    document.getElementById('changePasswordModal').classList.add('active');
}

// Update password
function updatePassword() {
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    // Validate current password
    if (currentPassword !== currentUser.password) {
        alert('Current password is incorrect!');
        return;
    }
    
    // Validate new password
    if (newPassword.length < 8) {
        alert('New password must be at least 8 characters long!');
        return;
    }
    
    // Validate password confirmation
    if (newPassword !== confirmPassword) {
        alert('New passwords do not match!');
        return;
    }
    
    // Update password
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const userIndex = pamData.users.findIndex(u => u.id === currentUser.id);
    
    if (userIndex !== -1) {
        pamData.users[userIndex].password = newPassword;
        localStorage.setItem('pamData', JSON.stringify(pamData));
        
        // Update session
        currentUser.password = newPassword;
        sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        closePasswordModal();
        alert('Password updated successfully!');
    }
}

// Notification settings
function notificationSettings() {
    alert('Notification settings will be available in the next update.');
}

// Privacy settings
function privacySettings() {
    alert('Privacy settings will be available in the next update.');
}

// Export data
function exportData() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    
    // Filter data relevant to current user
    const userData = {
        profile: currentUser,
        maintenanceLogs: pamData.maintenanceLogs.filter(log => log.technician === currentUser.name),
        equipment: pamData.equipment.map(eq => ({
            id: eq.id,
            name: eq.name,
            department: eq.department,
            lastMaintenance: eq.lastMaintenance
        }))
    };
    
    // Create download
    const dataStr = JSON.stringify(userData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `pam_${currentUser.username}_data.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
}

// Close modals
function closeEditProfileModal() {
    document.getElementById('editProfileModal').classList.remove('active');
}

function closePasswordModal() {
    document.getElementById('changePasswordModal').classList.remove('active');
}