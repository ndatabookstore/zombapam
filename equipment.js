// Equipment Management Functionality

let currentEquipment = [];
let currentUser = null;

// Initialize equipment page
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('equipment.html')) {
        currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
        loadEquipment();
        setupEquipmentListeners();
        
        // Check for equipment ID in URL
        const urlParams = new URLSearchParams(window.location.search);
        const equipmentId = urlParams.get('id');
        if (equipmentId) {
            viewEquipmentDetails(equipmentId);
        }
    }
});

// Load equipment data
function loadEquipment() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    currentEquipment = pamData.equipment || [];
    displayEquipment(currentEquipment);
    populateDepartmentFilter();
}

// Display equipment in table
function displayEquipment(equipment) {
    const tableBody = document.getElementById('equipmentTableBody');
    if (!tableBody) return;
    
    if (equipment.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" class="no-data">
                    No equipment found. Click "Add Equipment" to add new equipment.
                </td>
            </tr>
        `;
        return;
    }
    
    let html = '';
    equipment.forEach(eq => {
        const statusClass = getStatusClass(eq.status);
        const statusText = getStatusText(eq.status);
        
        html += `
            <tr>
                <td>${eq.id}</td>
                <td>
                    <strong>${eq.name}</strong>
                    <br>
                    <small>${eq.manufacturer || 'N/A'}</small>
                </td>
                <td>${eq.model}</td>
                <td>${eq.department}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>${formatDate(eq.lastMaintenance) || 'Never'}</td>
                <td>${formatDate(eq.nextMaintenance) || 'Not scheduled'}</td>
                <td class="action-buttons">
                    <button class="btn-icon" onclick="viewEquipmentDetails('${eq.id}')" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-icon" onclick="editEquipment('${eq.id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="deleteEquipment('${eq.id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    
    tableBody.innerHTML = html;
}

// Setup event listeners
function setupEquipmentListeners() {
    // Search input
    const searchInput = document.getElementById('searchEquipment');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            filterEquipment();
        });
    }
    
    // Department filter
    const deptFilter = document.getElementById('filterDepartment');
    if (deptFilter) {
        deptFilter.addEventListener('change', function() {
            filterEquipment();
        });
    }
    
    // Status filter
    const statusFilter = document.getElementById('filterStatus');
    if (statusFilter) {
        statusFilter.addEventListener('change', function() {
            filterEquipment();
        });
    }
    
    // Add equipment button
    const addBtn = document.getElementById('addEquipmentBtn');
    if (addBtn) {
        addBtn.addEventListener('click', function() {
            openAddEquipmentModal();
        });
    }
}

// Filter equipment based on search and filters
function filterEquipment() {
    const searchTerm = document.getElementById('searchEquipment')?.value.toLowerCase() || '';
    const department = document.getElementById('filterDepartment')?.value || '';
    const status = document.getElementById('filterStatus')?.value || '';
    
    const filtered = currentEquipment.filter(eq => {
        const matchesSearch = searchTerm === '' || 
            eq.name.toLowerCase().includes(searchTerm) ||
            eq.model.toLowerCase().includes(searchTerm) ||
            eq.department.toLowerCase().includes(searchTerm) ||
            (eq.manufacturer && eq.manufacturer.toLowerCase().includes(searchTerm));
        
        const matchesDept = department === '' || eq.department === department;
        const matchesStatus = status === '' || eq.status === status;
        
        return matchesSearch && matchesDept && matchesStatus;
    });
    
    displayEquipment(filtered);
}

// Populate department filter with unique departments
function populateDepartmentFilter() {
    const deptFilter = document.getElementById('filterDepartment');
    if (!deptFilter) return;
    
    const departments = [...new Set(currentEquipment.map(eq => eq.department))];
    
    // Keep the first option (All Departments)
    const currentValue = deptFilter.value;
    deptFilter.innerHTML = '<option value="">All Departments</option>';
    
    departments.sort().forEach(dept => {
        deptFilter.innerHTML += `<option value="${dept}">${dept}</option>`;
    });
    
    deptFilter.value = currentValue;
}

// Open modal to add new equipment
function openAddEquipmentModal() {
    document.getElementById('modalTitle').textContent = 'Add New Equipment';
    document.getElementById('equipmentForm').reset();
    document.getElementById('equipmentId').value = '';
    
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('eqPurchaseDate').value = today;
    
    document.getElementById('equipmentModal').classList.add('active');
}

// Open modal to edit equipment
function editEquipment(equipmentId) {
    const equipment = currentEquipment.find(eq => eq.id === equipmentId);
    if (!equipment) return;
    
    document.getElementById('modalTitle').textContent = 'Edit Equipment';
    document.getElementById('equipmentId').value = equipment.id;
    document.getElementById('eqName').value = equipment.name;
    document.getElementById('eqModel').value = equipment.model;
    document.getElementById('eqSerial').value = equipment.serialNumber;
    document.getElementById('eqDepartment').value = equipment.department;
    document.getElementById('eqStatus').value = equipment.status;
    document.getElementById('eqManufacturer').value = equipment.manufacturer || '';
    document.getElementById('eqLocation').value = equipment.location || '';
    document.getElementById('eqPurchaseDate').value = equipment.purchaseDate || '';
    document.getElementById('eqWarranty').value = equipment.warranty || '';
    document.getElementById('eqLastMaintenance').value = equipment.lastMaintenance || '';
    document.getElementById('eqNextMaintenance').value = equipment.nextMaintenance || '';
    
    document.getElementById('equipmentModal').classList.add('active');
}

// Save equipment (add or edit)
function saveEquipment() {
    const form = document.getElementById('equipmentForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const equipmentId = document.getElementById('equipmentId').value;
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    
    const equipmentData = {
        id: equipmentId || generateEquipmentId(),
        name: document.getElementById('eqName').value,
        model: document.getElementById('eqModel').value,
        serialNumber: document.getElementById('eqSerial').value,
        department: document.getElementById('eqDepartment').value,
        status: document.getElementById('eqStatus').value,
        manufacturer: document.getElementById('eqManufacturer').value,
        location: document.getElementById('eqLocation').value,
        purchaseDate: document.getElementById('eqPurchaseDate').value,
        warranty: document.getElementById('eqWarranty').value,
        lastMaintenance: document.getElementById('eqLastMaintenance').value,
        nextMaintenance: document.getElementById('eqNextMaintenance').value
    };
    
    if (equipmentId) {
        // Update existing equipment
        const index = pamData.equipment.findIndex(e => e.id === equipmentId);
        if (index !== -1) {
            pamData.equipment[index] = equipmentData;
        }
    } else {
        // Add new equipment
        pamData.equipment.push(equipmentData);
    }
    
    // Save to localStorage
    localStorage.setItem('pamData', JSON.stringify(pamData));
    
    // Reload equipment
    loadEquipment();
    
    // Close modal
    closeEquipmentModal();
    
    // Show success message
    alert(`Equipment ${equipmentId ? 'updated' : 'added'} successfully!`);
}

// View equipment details
function viewEquipmentDetails(equipmentId) {
    const equipment = currentEquipment.find(eq => eq.id === equipmentId);
    if (!equipment) return;
    
    const detailsHtml = `
        <div class="equipment-details">
            <div class="detail-group">
                <h4>Basic Information</h4>
                <p><strong>ID:</strong> ${equipment.id}</p>
                <p><strong>Name:</strong> ${equipment.name}</p>
                <p><strong>Model:</strong> ${equipment.model}</p>
                <p><strong>Serial Number:</strong> ${equipment.serialNumber}</p>
                <p><strong>Manufacturer:</strong> ${equipment.manufacturer || 'N/A'}</p>
            </div>
            
            <div class="detail-group">
                <h4>Location & Status</h4>
                <p><strong>Department:</strong> ${equipment.department}</p>
                <p><strong>Location:</strong> ${equipment.location || 'Not specified'}</p>
                <p><strong>Status:</strong> <span class="status-badge ${getStatusClass(equipment.status)}">${getStatusText(equipment.status)}</span></p>
            </div>
            
            <div class="detail-group">
                <h4>Maintenance Schedule</h4>
                <p><strong>Last Maintenance:</strong> ${formatDate(equipment.lastMaintenance) || 'Never'}</p>
                <p><strong>Next Maintenance:</strong> ${formatDate(equipment.nextMaintenance) || 'Not scheduled'}</p>
            </div>
            
            <div class="detail-group">
                <h4>Purchase Information</h4>
                <p><strong>Purchase Date:</strong> ${formatDate(equipment.purchaseDate) || 'N/A'}</p>
                <p><strong>Warranty Until:</strong> ${formatDate(equipment.warranty) || 'N/A'}</p>
            </div>
        </div>
    `;
    
    document.getElementById('equipmentDetails').innerHTML = detailsHtml;
    document.getElementById('viewEquipmentModal').classList.add('active');
    
    // Store current equipment ID for edit action
    document.getElementById('viewEquipmentModal').dataset.equipmentId = equipmentId;
}

// Delete equipment
function deleteEquipment(equipmentId) {
    if (!confirm('Are you sure you want to delete this equipment? This action cannot be undone.')) {
        return;
    }
    
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    pamData.equipment = pamData.equipment.filter(eq => eq.id !== equipmentId);
    
    // Also delete related maintenance logs
    pamData.maintenanceLogs = pamData.maintenanceLogs.filter(log => log.equipmentId !== equipmentId);
    
    localStorage.setItem('pamData', JSON.stringify(pamData));
    
    // Reload equipment
    loadEquipment();
    
    alert('Equipment deleted successfully!');
}

// Close equipment modal
function closeEquipmentModal() {
    document.getElementById('equipmentModal').classList.remove('active');
}

// Close view modal
function closeViewModal() {
    document.getElementById('viewEquipmentModal').classList.remove('active');
}

// Edit from view modal
function editFromView() {
    const equipmentId = document.getElementById('viewEquipmentModal').dataset.equipmentId;
    closeViewModal();
    editEquipment(equipmentId);
}

// Create work order from view
function createWorkOrder() {
    const equipmentId = document.getElementById('viewEquipmentModal').dataset.equipmentId;
    window.location.href = `maintenance-log.html?equipment=${equipmentId}`;
}

// Generate new equipment ID
function generateEquipmentId() {
    const lastId = currentEquipment
        .map(eq => parseInt(eq.id.replace('EQ', '')))
        .filter(num => !isNaN(num))
        .sort((a, b) => b - a)[0] || 0;
    
    const newNum = lastId + 1;
    return `EQ${newNum.toString().padStart(3, '0')}`;
}

// Helper function to get status class
function getStatusClass(status) {
    switch(status) {
        case 'operational': return 'completed';
        case 'maintenance': return 'in-progress';
        case 'out-of-service': return 'pending';
        default: return '';
    }
}

// Helper function to get status text
function getStatusText(status) {
    switch(status) {
        case 'operational': return 'Operational';
        case 'maintenance': return 'Under Maintenance';
        case 'out-of-service': return 'Out of Service';
        default: return status;
    }
}