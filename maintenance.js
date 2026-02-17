// Maintenance Log Functionality

let currentLogs = [];
let currentUser = null;
let currentPage = 1;
const logsPerPage = 10;

// Initialize maintenance page
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('maintenance-log.html')) {
        currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
        loadMaintenanceLogs();
        setupMaintenanceListeners();
        populateTechnicianFilter();
        
        // Check for parameters in URL
        const urlParams = new URLSearchParams(window.location.search);
        const logId = urlParams.get('log');
        const equipmentId = urlParams.get('equipment');
        
        if (logId) {
            viewMaintenanceLog(logId);
        } else if (equipmentId) {
            openNewWorkOrderForEquipment(equipmentId);
        }
    }
});

// Load maintenance logs
function loadMaintenanceLogs() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    currentLogs = pamData.maintenanceLogs || [];
    updateStats();
    displayMaintenanceLogs();
}

// Update statistics cards
function updateStats() {
    document.getElementById('totalWorkOrders').textContent = currentLogs.length;
    document.getElementById('completedCount').textContent = 
        currentLogs.filter(log => log.status === 'completed').length;
    document.getElementById('inProgressCount').textContent = 
        currentLogs.filter(log => log.status === 'in-progress').length;
    document.getElementById('pendingCount').textContent = 
        currentLogs.filter(log => log.status === 'pending').length;
}

// Display maintenance logs with pagination
function displayMaintenanceLogs() {
    const tableBody = document.getElementById('maintenanceTableBody');
    if (!tableBody) return;
    
    const start = (currentPage - 1) * logsPerPage;
    const end = start + logsPerPage;
    const paginatedLogs = currentLogs.slice(start, end);
    
    if (paginatedLogs.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" class="no-data">
                    No maintenance logs found. Click "New Work Order" to create one.
                </td>
            </tr>
        `;
        updatePagination();
        return;
    }
    
    let html = '';
    paginatedLogs.forEach(log => {
        const statusClass = log.status === 'completed' ? 'completed' : 
                           log.status === 'in-progress' ? 'in-progress' : 'pending';
        
        html += `
            <tr>
                <td>${log.id}</td>
                <td>${formatDate(log.date)}</td>
                <td>
                    <strong>${log.equipmentName}</strong>
                    <br>
                    <small>${log.equipmentId}</small>
                </td>
                <td>${log.technician}</td>
                <td>
                    <div class="issue-preview">
                        ${truncateText(log.issue, 50)}
                    </div>
                </td>
                <td><span class="status-badge ${statusClass}">${log.status}</span></td>
                <td>${formatDate(log.nextMaintenanceDate) || 'Not set'}</td>
                <td class="action-buttons">
                    <button class="btn-icon" onclick="viewMaintenanceLog('${log.id}')" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-icon" onclick="editMaintenanceLog('${log.id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="deleteMaintenanceLog('${log.id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    
    tableBody.innerHTML = html;
    updatePagination();
}

// Setup event listeners
function setupMaintenanceListeners() {
    // Search input
    const searchInput = document.getElementById('searchLogs');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            filterLogs();
        });
    }
    
    // Status filter
    const statusFilter = document.getElementById('filterStatus');
    if (statusFilter) {
        statusFilter.addEventListener('change', function() {
            filterLogs();
        });
    }
    
    // Technician filter
    const techFilter = document.getElementById('filterTechnician');
    if (techFilter) {
        techFilter.addEventListener('change', function() {
            filterLogs();
        });
    }
    
    // Add log button
    const addBtn = document.getElementById('addLogBtn');
    if (addBtn) {
        addBtn.addEventListener('click', function() {
            openAddMaintenanceModal();
        });
    }
    
    // Pagination buttons
    document.getElementById('prevPage')?.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            displayMaintenanceLogs();
        }
    });
    
    document.getElementById('nextPage')?.addEventListener('click', () => {
        const totalPages = Math.ceil(currentLogs.length / logsPerPage);
        if (currentPage < totalPages) {
            currentPage++;
            displayMaintenanceLogs();
        }
    });
}

// Filter logs based on search and filters
function filterLogs() {
    const searchTerm = document.getElementById('searchLogs')?.value.toLowerCase() || '';
    const status = document.getElementById('filterStatus')?.value || '';
    const technician = document.getElementById('filterTechnician')?.value || '';
    
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    let filtered = pamData.maintenanceLogs || [];
    
    filtered = filtered.filter(log => {
        const matchesSearch = searchTerm === '' || 
            log.equipmentName.toLowerCase().includes(searchTerm) ||
            log.technician.toLowerCase().includes(searchTerm) ||
            log.issue.toLowerCase().includes(searchTerm) ||
            (log.action && log.action.toLowerCase().includes(searchTerm));
        
        const matchesStatus = status === '' || log.status === status;
        const matchesTech = technician === '' || log.technician === technician;
        
        return matchesSearch && matchesStatus && matchesTech;
    });
    
    currentLogs = filtered;
    currentPage = 1;
    displayMaintenanceLogs();
    updateStats();
}

// Populate technician filter
function populateTechnicianFilter() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const techFilter = document.getElementById('filterTechnician');
    if (!techFilter) return;
    
    const technicians = [...new Set(pamData.maintenanceLogs.map(log => log.technician))];
    
    techFilter.innerHTML = '<option value="">All Technicians</option>';
    technicians.sort().forEach(tech => {
        techFilter.innerHTML += `<option value="${tech}">${tech}</option>`;
    });
}

// Update pagination controls
function updatePagination() {
    const totalPages = Math.ceil(currentLogs.length / logsPerPage);
    document.getElementById('pageInfo').textContent = `Page ${currentPage} of ${totalPages || 1}`;
    document.getElementById('prevPage').disabled = currentPage === 1;
    document.getElementById('nextPage').disabled = currentPage === totalPages || totalPages === 0;
}

// Open modal to add new maintenance log
function openAddMaintenanceModal() {
    document.getElementById('modalTitle').textContent = 'New Work Order';
    document.getElementById('maintenanceForm').reset();
    document.getElementById('logId').value = '';
    
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('logDate').value = today;
    
    // Populate equipment dropdown
    populateEquipmentDropdown();
    
    // Populate technician dropdown
    populateTechnicianDropdown();
    
    document.getElementById('maintenanceModal').classList.add('active');
}

// Open new work order for specific equipment
function openNewWorkOrderForEquipment(equipmentId) {
    openAddMaintenanceModal();
    
    // Select the equipment in dropdown
    setTimeout(() => {
        document.getElementById('logEquipment').value = equipmentId;
    }, 100);
}

// Populate equipment dropdown
function populateEquipmentDropdown() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const select = document.getElementById('logEquipment');
    
    select.innerHTML = '<option value="">Select Equipment</option>';
    pamData.equipment.forEach(eq => {
        select.innerHTML += `<option value="${eq.id}">${eq.name} (${eq.id})</option>`;
    });
}

// Populate technician dropdown
function populateTechnicianDropdown() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const select = document.getElementById('logTechnician');
    
    // Get all technicians (users with role 'technician' or current user if they're a tech)
    const technicians = pamData.users
        .filter(u => u.role === 'technician' || u.role === 'senior')
        .map(u => u.name);
    
    select.innerHTML = '<option value="">Select Technician</option>';
    [...new Set(technicians)].sort().forEach(tech => {
        select.innerHTML += `<option value="${tech}">${tech}</option>`;
    });
    
    // If current user is a technician, select them by default
    if (currentUser && (currentUser.role === 'technician' || currentUser.role === 'senior')) {
        select.value = currentUser.name;
    }
}

// Open modal to edit maintenance log
function editMaintenanceLog(logId) {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const log = pamData.maintenanceLogs.find(l => l.id === logId);
    if (!log) return;
    
    document.getElementById('modalTitle').textContent = 'Edit Work Order';
    document.getElementById('logId').value = log.id;
    document.getElementById('logEquipment').value = log.equipmentId;
    document.getElementById('logDate').value = log.date;
    document.getElementById('logTechnician').value = log.technician;
    document.getElementById('logIssue').value = log.issue;
    document.getElementById('logAction').value = log.action;
    document.getElementById('logParts').value = log.partsUsed ? log.partsUsed.join(', ') : '';
    document.getElementById('logStatus').value = log.status;
    document.getElementById('logNextDate').value = log.nextMaintenanceDate || '';
    document.getElementById('logNotes').value = log.notes || '';
    
    // Populate dropdowns
    populateEquipmentDropdown();
    populateTechnicianDropdown();
    
    document.getElementById('maintenanceModal').classList.add('active');
}

// Save maintenance log (add or edit)
function saveMaintenanceLog() {
    const form = document.getElementById('maintenanceForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const logId = document.getElementById('logId').value;
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    
    // Get equipment name
    const equipmentId = document.getElementById('logEquipment').value;
    const equipment = pamData.equipment.find(eq => eq.id === equipmentId);
    
    // Parse parts used
    const partsString = document.getElementById('logParts').value;
    const partsUsed = partsString ? partsString.split(',').map(p => p.trim()) : [];
    
    const logData = {
        id: logId || generateLogId(),
        equipmentId: equipmentId,
        equipmentName: equipment ? equipment.name : 'Unknown',
        date: document.getElementById('logDate').value,
        technician: document.getElementById('logTechnician').value,
        issue: document.getElementById('logIssue').value,
        action: document.getElementById('logAction').value,
        partsUsed: partsUsed,
        status: document.getElementById('logStatus').value,
        nextMaintenanceDate: document.getElementById('logNextDate').value,
        notes: document.getElementById('logNotes').value
    };
    
    if (logId) {
        // Update existing log
        const index = pamData.maintenanceLogs.findIndex(l => l.id === logId);
        if (index !== -1) {
            pamData.maintenanceLogs[index] = logData;
        }
    } else {
        // Add new log
        pamData.maintenanceLogs.push(logData);
    }
    
    // Update equipment's last maintenance date if status is completed
    if (logData.status === 'completed' && equipment) {
        equipment.lastMaintenance = logData.date;
        if (logData.nextMaintenanceDate) {
            equipment.nextMaintenance = logData.nextMaintenanceDate;
        }
    }
    
    // Save to localStorage
    localStorage.setItem('pamData', JSON.stringify(pamData));
    
    // Reload logs
    loadMaintenanceLogs();
    
    // Close modal
    closeMaintenanceModal();
    
    // Show success message
    alert(`Work order ${logId ? 'updated' : 'created'} successfully!`);
}

// View maintenance log details
function viewMaintenanceLog(logId) {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const log = pamData.maintenanceLogs.find(l => l.id === logId);
    if (!log) return;
    
    const statusClass = log.status === 'completed' ? 'completed' : 
                        log.status === 'in-progress' ? 'in-progress' : 'pending';
    
    const detailsHtml = `
        <div class="maintenance-details">
            <div class="detail-group">
                <h4>Work Order Information</h4>
                <p><strong>Log ID:</strong> ${log.id}</p>
                <p><strong>Date:</strong> ${formatDate(log.date)}</p>
                <p><strong>Status:</strong> <span class="status-badge ${statusClass}">${log.status}</span></p>
            </div>
            
            <div class="detail-group">
                <h4>Equipment Information</h4>
                <p><strong>Equipment:</strong> ${log.equipmentName}</p>
                <p><strong>Equipment ID:</strong> ${log.equipmentId}</p>
            </div>
            
            <div class="detail-group">
                <h4>Issue Description</h4>
                <p>${log.issue}</p>
            </div>
            
            <div class="detail-group">
                <h4>Action Taken</h4>
                <p>${log.action || 'No action recorded'}</p>
            </div>
            
            <div class="detail-group">
                <h4>Technician</h4>
                <p><strong>Name:</strong> ${log.technician}</p>
            </div>
            
            <div class="detail-group">
                <h4>Parts Used</h4>
                ${log.partsUsed && log.partsUsed.length > 0 
                    ? `<ul>${log.partsUsed.map(part => `<li>${part}</li>`).join('')}</ul>`
                    : '<p>No parts used</p>'
                }
            </div>
            
            <div class="detail-group">
                <h4>Maintenance Schedule</h4>
                <p><strong>Next Maintenance Date:</strong> ${formatDate(log.nextMaintenanceDate) || 'Not scheduled'}</p>
            </div>
            
            ${log.notes ? `
                <div class="detail-group">
                    <h4>Additional Notes</h4>
                    <p>${log.notes}</p>
                </div>
            ` : ''}
        </div>
    `;
    
    document.getElementById('maintenanceDetails').innerHTML = detailsHtml;
    document.getElementById('viewMaintenanceModal').classList.add('active');
    
    // Store current log ID for edit action
    document.getElementById('viewMaintenanceModal').dataset.logId = logId;
}

// Delete maintenance log
function deleteMaintenanceLog(logId) {
    if (!confirm('Are you sure you want to delete this work order? This action cannot be undone.')) {
        return;
    }
    
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    pamData.maintenanceLogs = pamData.maintenanceLogs.filter(log => log.id !== logId);
    
    localStorage.setItem('pamData', JSON.stringify(pamData));
    
    // Reload logs
    loadMaintenanceLogs();
    
    alert('Work order deleted successfully!');
}

// Close maintenance modal
function closeMaintenanceModal() {
    document.getElementById('maintenanceModal').classList.remove('active');
}

// Close view modal
function closeViewModal() {
    document.getElementById('viewMaintenanceModal').classList.remove('active');
}

// Edit from view modal
function editMaintenanceFromView() {
    const logId = document.getElementById('viewMaintenanceModal').dataset.logId;
    closeViewModal();
    editMaintenanceLog(logId);
}

// Print work order
function printWorkOrder() {
    const logId = document.getElementById('viewMaintenanceModal').dataset.logId;
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const log = pamData.maintenanceLogs.find(l => l.id === logId);
    
    if (!log) return;
    
    // Create a printable version
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
            <head>
                <title>Work Order ${log.id}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; }
                    h1 { color: #2c3e50; }
                    .header { text-align: center; margin-bottom: 30px; }
                    .details { margin-bottom: 20px; }
                    .label { font-weight: bold; color: #34495e; }
                    .value { margin-bottom: 10px; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Zomba Central Hospital</h1>
                    <h2>Biomedical Engineering - Work Order</h2>
                    <p>${log.id} | ${formatDate(log.date)}</p>
                </div>
                
                <div class="details">
                    <h3>Equipment Information</h3>
                    <p><span class="label">Equipment:</span> ${log.equipmentName}</p>
                    <p><span class="label">Equipment ID:</span> ${log.equipmentId}</p>
                    
                    <h3>Issue Description</h3>
                    <p>${log.issue}</p>
                    
                    <h3>Action Taken</h3>
                    <p>${log.action || 'No action recorded'}</p>
                    
                    <h3>Technician</h3>
                    <p>${log.technician}</p>
                    
                    <h3>Parts Used</h3>
                    ${log.partsUsed && log.partsUsed.length > 0 
                        ? `<ul>${log.partsUsed.map(part => `<li>${part}</li>`).join('')}</ul>`
                        : '<p>No parts used</p>'
                    }
                    
                    <h3>Status</h3>
                    <p>${log.status}</p>
                    
                    ${log.notes ? `
                        <h3>Additional Notes</h3>
                        <p>${log.notes}</p>
                    ` : ''}
                </div>
                
                <div style="margin-top: 50px;">
                    <p><span class="label">Technician Signature:</span> _________________________</p>
                    <p><span class="label">Date:</span> _________________________</p>
                </div>
            </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// Generate new log ID
function generateLogId() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const lastId = pamData.maintenanceLogs
        .map(log => parseInt(log.id.replace('LOG', '')))
        .filter(num => !isNaN(num))
        .sort((a, b) => b - a)[0] || 0;
    
    const newNum = lastId + 1;
    return `LOG${newNum.toString().padStart(3, '0')}`;
}

// Helper function to truncate text
function truncateText(text, length) {
    if (!text) return '';
    return text.length > length ? text.substring(0, length) + '...' : text;
}