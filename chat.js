// Chat functionality

// Chat state
let currentChatUser = null;
let chatMessages = [];
let currentUser = null;

// Initialize chat when page loads
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('chat.html')) {
        initializeChat();
        loadChatUsers();
        
        // Check for user parameter in URL
        const urlParams = new URLSearchParams(window.location.search);
        const userId = urlParams.get('user');
        if (userId) {
            openChatWithUser(parseInt(userId));
        }
    }
});

// Initialize chat
function initializeChat() {
    currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    chatMessages = pamData.chatMessages || [];
    
    // Setup message input
    const messageInput = document.getElementById('messageInput');
    const sendButton = document.getElementById('sendMessage');
    
    if (sendButton) {
        sendButton.addEventListener('click', sendMessage);
    }
    
    if (messageInput) {
        messageInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                sendMessage();
            }
        });
    }
    
    // Setup search
    const searchInput = document.getElementById('chatSearch');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            filterChatUsers(e.target.value);
        });
    }
}

// Load chat users list
function loadChatUsers() {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const chatUsers = document.getElementById('chatUsers');
    
    if (chatUsers) {
        // Get all users except current user
        const users = pamData.users.filter(u => u.id !== currentUser.id);
        
        let html = '';
        users.forEach(user => {
            const lastMessage = getLastMessageWithUser(user.id);
            const unreadCount = getUnreadCount(user.id);
            const isOnline = user.online ? 'online' : 'offline';
            
            html += `
                <div class="chat-user" onclick="openChatWithUser(${user.id})" data-user-id="${user.id}">
                    <div class="user-avatar ${isOnline}">
                        ${user.avatar}
                    </div>
                    <div class="user-info">
                        <h4>${user.name}</h4>
                        <p>${user.position}</p>
                        ${lastMessage ? `<p class="last-message">${lastMessage}</p>` : ''}
                    </div>
                    ${unreadCount > 0 ? `<span class="badge">${unreadCount}</span>` : ''}
                </div>
            `;
        });
        
        chatUsers.innerHTML = html;
    }
}

// Open chat with specific user
function openChatWithUser(userId) {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const user = pamData.users.find(u => u.id === userId);
    
    if (user) {
        currentChatUser = user;
        
        // Update UI
        document.querySelectorAll('.chat-user').forEach(el => {
            el.classList.remove('active');
            if (el.dataset.userId == userId) {
                el.classList.add('active');
            }
        });
        
        // Update chat header
        const chatHeader = document.getElementById('chatHeader');
        if (chatHeader) {
            chatHeader.innerHTML = `
                <div class="chat-user-info">
                    <div class="user-avatar ${user.online ? 'online' : 'offline'}">
                        ${user.avatar}
                    </div>
                    <div>
                        <h3>${user.name}</h3>
                        <p>${user.position} • ${user.online ? 'Online' : 'Offline'}</p>
                    </div>
                </div>
            `;
        }
        
        // Load messages
        loadMessages(userId);
    }
}

// Load messages for current chat
function loadMessages(userId) {
    const messagesContainer = document.getElementById('chatMessages');
    
    if (messagesContainer) {
        // Filter messages between current user and selected user
        const messages = chatMessages.filter(msg => 
            (msg.senderId === currentUser.id && msg.recipientId === userId) ||
            (msg.senderId === userId && msg.recipientId === currentUser.id) ||
            msg.type === 'group' // Include group messages
        ).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        
        let html = '';
        messages.forEach(msg => {
            const isSent = msg.senderId === currentUser.id;
            const sender = isSent ? currentUser : currentChatUser;
            
            html += `
                <div class="message ${isSent ? 'sent' : 'received'}">
                    <div class="message-avatar">
                        ${sender.avatar}
                    </div>
                    <div class="message-content">
                        <p>${msg.message}</p>
                        <span class="message-time">${formatTime(msg.timestamp)}</span>
                    </div>
                </div>
            `;
        });
        
        messagesContainer.innerHTML = html;
        
        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        
        // Mark messages as read
        markMessagesAsRead(userId);
    }
}

// Send a message
function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const message = messageInput.value.trim();
    
    if (message && currentChatUser) {
        const newMessage = {
            id: chatMessages.length + 1,
            senderId: currentUser.id,
            senderName: currentUser.name,
            senderAvatar: currentUser.avatar,
            recipientId: currentChatUser.id,
            message: message,
            timestamp: new Date().toISOString(),
            type: 'private'
        };
        
        // Add to messages
        chatMessages.push(newMessage);
        
        // Save to localStorage
        const pamData = JSON.parse(localStorage.getItem('pamData'));
        pamData.chatMessages = chatMessages;
        localStorage.setItem('pamData', JSON.stringify(pamData));
        
        // Clear input
        messageInput.value = '';
        
        // Reload messages
        loadMessages(currentChatUser.id);
        
        // Update last message in user list
        loadChatUsers();
    }
}

// Filter chat users based on search
function filterChatUsers(searchTerm) {
    const pamData = JSON.parse(localStorage.getItem('pamData'));
    const chatUsers = document.getElementById('chatUsers');
    
    if (chatUsers) {
        const users = pamData.users.filter(u => 
            u.id !== currentUser.id &&
            (u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
             u.position.toLowerCase().includes(searchTerm.toLowerCase()))
        );
        
        let html = '';
        users.forEach(user => {
            const lastMessage = getLastMessageWithUser(user.id);
            const unreadCount = getUnreadCount(user.id);
            const isOnline = user.online ? 'online' : 'offline';
            
            html += `
                <div class="chat-user" onclick="openChatWithUser(${user.id})" data-user-id="${user.id}">
                    <div class="user-avatar ${isOnline}">
                        ${user.avatar}
                    </div>
                    <div class="user-info">
                        <h4>${user.name}</h4>
                        <p>${user.position}</p>
                        ${lastMessage ? `<p class="last-message">${lastMessage}</p>` : ''}
                    </div>
                    ${unreadCount > 0 ? `<span class="badge">${unreadCount}</span>` : ''}
                </div>
            `;
        });
        
        chatUsers.innerHTML = html;
    }
}

// Get last message with a user
function getLastMessageWithUser(userId) {
    const messages = chatMessages.filter(msg => 
        (msg.senderId === currentUser.id && msg.recipientId === userId) ||
        (msg.senderId === userId && msg.recipientId === currentUser.id)
    ).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    return messages.length > 0 ? messages[0].message : null;
}

// Get unread message count for a user
function getUnreadCount(userId) {
    // In a real app, you'd track read status
    // For demo, return random number
    return Math.floor(Math.random() * 3);
}

// Mark messages as read
function markMessagesAsRead(userId) {
    // In a real app, you'd update read status in database
    console.log(`Marked messages from user ${userId} as read`);
}

// Format time for display
function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffMins < 1) {
        return 'Just now';
    } else if (diffMins < 60) {
        return `${diffMins} min ago`;
    } else if (diffHours < 24) {
        return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else if (diffDays < 7) {
        return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else {
        return date.toLocaleDateString();
    }
}