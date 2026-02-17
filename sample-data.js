// Sample Data for PAM System
const PAMData = {
    // User data with role-based access
    users: [
        {
            id: 1,
            username: 'head',
            password: 'password123',
            name: 'Dr. John Mwale',
            role: 'head',
            position: 'Head of Biomedical Engineering',
            avatar: 'JM',
            online: true,
            lastActive: '2024-01-15T09:30:00'
        },
        {
            id: 2,
            username: 'senior',
            password: 'password123',
            name: 'Eng. Mary Banda',
            role: 'senior',
            position: 'Senior Biomedical Engineer',
            avatar: 'MB',
            online: true,
            lastActive: '2024-01-15T10:15:00'
        },
        {
            id: 3,
            username: 'tech',
            password: 'password123',
            name: 'Peter Chibwe',
            role: 'technician',
            position: 'Biomedical Technician',
            avatar: 'PC',
            online: false,
            lastActive: '2024-01-15T08:45:00'
        },
        {
            id: 4,
            username: 'tech2',
            password: 'password123',
            name: 'Grace Phiri',
            role: 'technician',
            position: 'Biomedical Technician',
            avatar: 'GP',
            online: true,
            lastActive: '2024-01-15T10:30:00'
        },
        {
            id: 5,
            username: 'intern',
            password: 'password123',
            name: 'James Banda',
            role: 'intern',
            position: 'Intern/Trainee',
            avatar: 'JB',
            online: false,
            lastActive: '2024-01-14T16:20:00'
        }
    ],
    
    // Equipment inventory
    equipment: [
        {
            id: 'EQ001',
            name: 'X-Ray Machine',
            model: 'Siemens Multix',
            serialNumber: 'SMX-2023-001',
            department: 'Radiology',
            status: 'operational',
            lastMaintenance: '2024-01-10',
            nextMaintenance: '2024-02-10',
            manufacturer: 'Siemens',
            purchaseDate: '2023-01-15',
            warranty: '2026-01-15',
            location: 'Room 101, Radiology Dept'
        },
        {
            id: 'EQ002',
            name: 'Ultrasound Scanner',
            model: 'GE Logiq P9',
            serialNumber: 'GEL-2023-045',
            department: 'Maternity',
            status: 'operational',
            lastMaintenance: '2024-01-05',
            nextMaintenance: '2024-02-05',
            manufacturer: 'GE Healthcare',
            purchaseDate: '2023-03-20',
            warranty: '2026-03-20',
            location: 'Room 205, Maternity Ward'
        },
        {
            id: 'EQ003',
            name: 'Patient Monitor',
            model: 'Philips IntelliVue',
            serialNumber: 'PHI-2023-112',
            department: 'ICU',
            status: 'maintenance',
            lastMaintenance: '2024-01-12',
            nextMaintenance: '2024-02-12',
            manufacturer: 'Philips',
            purchaseDate: '2023-02-10',
            warranty: '2026-02-10',
            location: 'ICU Bay 3'
        },
        {
            id: 'EQ004',
            name: 'Ventilator',
            model: 'Drager Evita',
            serialNumber: 'DRA-2023-078',
            department: 'Emergency',
            status: 'out-of-service',
            lastMaintenance: '2023-12-20',
            nextMaintenance: '2024-01-20',
            manufacturer: 'Drager',
            purchaseDate: '2023-04-05',
            warranty: '2026-04-05',
            location: 'ER Room 2'
        },
        {
            id: 'EQ005',
            name: 'ECG Machine',
            model: 'Mindwell ECG-300',
            serialNumber: 'MIN-2023-234',
            department: 'Cardiology',
            status: 'operational',
            lastMaintenance: '2024-01-08',
            nextMaintenance: '2024-02-08',
            manufacturer: 'Mindwell',
            purchaseDate: '2023-05-12',
            warranty: '2026-05-12',
            location: 'Cardiology Lab'
        },
        {
            id: 'EQ006',
            name: 'Infusion Pump',
            model: 'Braun Infusomat',
            serialNumber: 'BRA-2023-156',
            department: 'Pediatrics',
            status: 'operational',
            lastMaintenance: '2024-01-14',
            nextMaintenance: '2024-02-14',
            manufacturer: 'B. Braun',
            purchaseDate: '2023-06-18',
            warranty: '2026-06-18',
            location: 'Pediatrics Ward'
        },
        {
            id: 'EQ007',
            name: 'Centrifuge',
            model: 'Thermo Scientific',
            serialNumber: 'THE-2023-089',
            department: 'Laboratory',
            status: 'maintenance',
            lastMaintenance: '2024-01-09',
            nextMaintenance: '2024-02-09',
            manufacturer: 'Thermo Fisher',
            purchaseDate: '2023-07-22',
            warranty: '2026-07-22',
            location: 'Main Lab'
        },
        {
            id: 'EQ008',
            name: 'Surgical Diathermy',
            model: 'Valleylab FT10',
            serialNumber: 'VAL-2023-067',
            department: 'Theatre',
            status: 'operational',
            lastMaintenance: '2024-01-11',
            nextMaintenance: '2024-02-11',
            manufacturer: 'Medtronic',
            purchaseDate: '2023-08-30',
            warranty: '2026-08-30',
            location: 'Theatre 2'
        }
    ],
    
    // Maintenance logs (digital logbook)
    maintenanceLogs: [
        {
            id: 'LOG001',
            equipmentId: 'EQ001',
            equipmentName: 'X-Ray Machine',
            date: '2024-01-10',
            technician: 'Peter Chibwe',
            issue: 'Calibration error, image quality degraded',
            action: 'Performed full calibration, replaced X-ray tube',
            partsUsed: ['X-ray tube (Siemens part #TX-234)'],
            status: 'completed',
            nextMaintenanceDate: '2024-02-10',
            notes: 'Equipment working normally after repair'
        },
        {
            id: 'LOG002',
            equipmentId: 'EQ003',
            equipmentName: 'Patient Monitor',
            date: '2024-01-12',
            technician: 'Eng. Mary Banda',
            issue: 'Power supply failure, intermittent shutdown',
            action: 'Replaced power supply unit, tested voltage stability',
            partsUsed: ['Power supply unit (Philips #PS-567)'],
            status: 'in-progress',
            nextMaintenanceDate: '2024-02-12',
            notes: 'Monitoring for 24 hours to ensure stability'
        },
        {
            id: 'LOG003',
            equipmentId: 'EQ004',
            equipmentName: 'Ventilator',
            date: '2023-12-20',
            technician: 'Peter Chibwe',
            issue: 'Alarm malfunction, inaccurate readings',
            action: 'Replaced pressure sensors, recalibrated alarm system',
            partsUsed: ['Pressure sensor set (Drager #PS-890)'],
            status: 'completed',
            nextMaintenanceDate: '2024-01-20',
            notes: 'Awaiting replacement parts for full repair'
        },
        {
            id: 'LOG004',
            equipmentId: 'EQ002',
            equipmentName: 'Ultrasound Scanner',
            date: '2024-01-05',
            technician: 'Grace Phiri',
            issue: 'Probe connectivity issues',
            action: 'Cleaned probe connectors, updated software',
            partsUsed: ['None'],
            status: 'completed',
            nextMaintenanceDate: '2024-02-05',
            notes: 'Regular preventive maintenance performed'
        },
        {
            id: 'LOG005',
            equipmentId: 'EQ007',
            equipmentName: 'Centrifuge',
            date: '2024-01-09',
            technician: 'Eng. Mary Banda',
            issue: 'Unusual noise during operation, vibration',
            action: 'Replaced motor bearings, balanced rotor',
            partsUsed: ['Motor bearings (set of 2)'],
            status: 'pending',
            nextMaintenanceDate: '2024-02-09',
            notes: 'Scheduled for final testing tomorrow'
        },
        {
            id: 'LOG006',
            equipmentId: 'EQ005',
            equipmentName: 'ECG Machine',
            date: '2024-01-08',
            technician: 'Grace Phiri',
            issue: 'Paper jam, thermal print head dirty',
            action: 'Cleaned print head, cleared paper path, tested',
            partsUsed: ['Thermal paper roll'],
            status: 'completed',
            nextMaintenanceDate: '2024-02-08',
            notes: 'Routine maintenance completed'
        }
    ],
    
    // Chat messages
    chatMessages: [
        {
            id: 1,
            senderId: 1,
            senderName: 'Dr. John Mwale',
            senderAvatar: 'JM',
            recipientId: null, // null means group chat
            message: 'Good morning team! Quick reminder about the preventive maintenance schedule for this week.',
            timestamp: '2024-01-15T08:30:00',
            type: 'group'
        },
        {
            id: 2,
            senderId: 2,
            senderName: 'Eng. Mary Banda',
            senderAvatar: 'MB',
            recipientId: null,
            message: 'Good morning Dr. Mwale. I\'ll be working on the ICU monitors today.',
            timestamp: '2024-01-15T08:32:00',
            type: 'group'
        },
        {
            id: 3,
            senderId: 3,
            senderName: 'Peter Chibwe',
            senderAvatar: 'PC',
            recipientId: null,
            message: 'Has anyone seen the calibration tool for the X-ray? I need it for today\'s work.',
            timestamp: '2024-01-15T08:35:00',
            type: 'group'
        },
        {
            id: 4,
            senderId: 1,
            senderName: 'Dr. John Mwale',
            senderAvatar: 'JM',
            recipientId: 3,
            message: 'Peter, the calibration tool is in the main workshop, cabinet 3.',
            timestamp: '2024-01-15T08:40:00',
            type: 'private'
        },
        {
            id: 5,
            senderId: 4,
            senderName: 'Grace Phiri',
            senderAvatar: 'GP',
            recipientId: null,
            message: 'Just finished the ultrasound in Maternity. All good!',
            timestamp: '2024-01-15T09:15:00',
            type: 'group'
        },
        {
            id: 6,
            senderId: 2,
            senderName: 'Eng. Mary Banda',
            senderAvatar: 'MB',
            recipientId: null,
            message: 'Great work Grace! Can you help with the centrifuge in the lab after lunch?',
            timestamp: '2024-01-15T09:20:00',
            type: 'group'
        },
        {
            id: 7,
            senderId: 5,
            senderName: 'James Banda',
            senderAvatar: 'JB',
            recipientId: null,
            message: 'I\'ve updated the maintenance logs for last week. All records are now digital.',
            timestamp: '2024-01-15T09:30:00',
            type: 'group'
        }
    ],
    
    // Department distribution for charts
    departmentDistribution: {
        'Radiology': 1,
        'Maternity': 1,
        'ICU': 1,
        'Emergency': 1,
        'Cardiology': 1,
        'Pediatrics': 1,
        'Laboratory': 1,
        'Theatre': 1
    }
};

// Save to localStorage for persistence
if (!localStorage.getItem('pamData')) {
    localStorage.setItem('pamData', JSON.stringify(PAMData));
}