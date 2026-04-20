// =========================================================
// SCRIPT.JS - FRONTEND LOGIC (Updated for Backend API Calls)
// =========================================================

// --- CONSTANTS ---
const SESSION_KEY = 'cf_session';
const THEME_KEY = 'cf_theme';
const BACKEND_URL = 'http://localhost:3000'; // MUST match your backend server address

// NOTE: The old client-side functions (getUsers, saveUsers, hashPassword) have been removed, 
// as the backend now handles user storage and hashing.

// --- AUTHENTICATION & SESSION MANAGEMENT ---

window.saveSession = function(session, remember) {
    // Stores the user session (including the JWT token)
    if (remember) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
};

window.clearSession = function() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
};

window.getSession = function() {
    // Prioritize sessionStorage (for non-remembered session) then localStorage
    const s = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    return s ? JSON.parse(s) : null;
};

// --- ERROR & SUCCESS MESSAGE HELPERS (Kept from your original code) ---

function showError(formType, message) {
    const errorElement = document.getElementById(formType + 'Error');
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.classList.remove('hidden');
        setTimeout(() => {
            errorElement.classList.add('hidden');
        }, 5000);
    }
}

function clearErrorMessages() {
    const loginError = document.getElementById('loginError');
    const registerError = document.getElementById('registerError');
    if (loginError) loginError.classList.add('hidden');
    if (registerError) registerError.classList.add('hidden');
}

function showSuccessMessage(message) {
    const successDiv = document.createElement('div');
    successDiv.className = 'fixed top-4 right-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm z-50 shadow-lg';
    successDiv.textContent = message;
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        if (successDiv.parentNode) {
            successDiv.parentNode.removeChild(successDiv);
        }
    }, 3000);
}

// --- MOCK DATA (Kept from your original code) ---
const forumData = {
    categories: [
        { id: 1, name: "Technology", threads: 1200, posts: 24500, icon: "fa-code" },
        { id: 2, name: "Music & Arts", threads: 845, posts: 18300, icon: "fa-music" },
        { id: 3, name: "Gaming", threads: 2100, posts: 45700, icon: "fa-gamepad" },
        { id: 4, name: "Health & Fitness", threads: 678, posts: 15200, icon: "fa-heartbeat" }
    ],
    threads: [
        { id: 1, title: "Getting Started with React 18 - Best Practices", author: "John Doe", replies: 42, views: 1200, votes: 89, time: "3 hours ago" },
        { id: 2, title: "Best Workout Routines for Beginners", author: "Sarah Green", replies: 28, views: 890, votes: 67, time: "5 hours ago" }
    ]
};

// --- UI AND UTIL FUNCTIONS (Preserved from your original code) ---

let currentAuthMode = 'login';
function toggleAuthModal(mode = 'login') {
    // ... (modal toggle logic preserved) ...
}

function updateAuthUI() {
    // ... (UI update logic preserved, note: session object now includes 'token') ...
}

function getUserPostCount(email) {
    // ... (logic preserved) ...
}

function clearUser() {
    clearSession();
}

function logout() {
    clearUser();
    updateAuthUI();
    // ... (dropdown/redirect logic preserved) ...
    window.location.href = 'login.html';
}

function toggleUserDropdown() {
    // ... (logic preserved) ...
}

function closeAuthModal() {
    // ... (logic preserved) ...
}

// ... (All other utility and Three.js functions preserved below) ...


// --- CORE INITIALIZATION & API HANDLERS ---
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing authentication system');
    
    // Auth UI
    updateAuthUI();
    
    // --- REGISTER FORM HANDLER (API Call) ---
    const registerEl = document.getElementById('registerForm');
    if (registerEl) {
        registerEl.addEventListener('submit', async function(e) {
            e.preventDefault();
            console.log('Register form submitted via API');
            clearErrorMessages();
            
            const name = document.getElementById('regName').value.trim();
            const email = document.getElementById('regEmail').value.trim().toLowerCase();
            const password = document.getElementById('regPassword').value;
            
            // Client-side Validation 
            if (!name || !email || !password || password.length < 6 || !email.includes('@')) {
                 return showError('register', 'Please ensure all fields are valid (min 6 chars for password).');
            }
            
            const signupData = { name, email, password };
            
            try {
                const response = await fetch(`${BACKEND_URL}/api/signup`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(signupData),
                });
                
                const result = await response.json();

                if (response.ok) { // Status 201 Created
                    console.log('Registration successful:', result);
                    showSuccessMessage(`Registration for ${name} successful! Please sign in.`);
                    
                    // Switch to login form
                    document.getElementById('registerForm').classList.add('hidden');
                    document.getElementById('loginForm').classList.remove('hidden');
                    registerEl.reset(); 
                } else {
                    const errorMessage = result.message || 'Registration failed. Please check your data.';
                    console.error('Registration API error:', errorMessage);
                    showError('register', errorMessage);
                }
            } catch (error) {
                console.error('Network or CORS error during registration:', error);
                showError('register', 'Could not connect to server. Is your backend running on port 3000?');
            }
        });
    }

    // --- LOGIN FORM HANDLER (API Call) ---
    const loginEl = document.getElementById('loginForm');
    if (loginEl) {
        loginEl.addEventListener('submit', async function(e) {
            e.preventDefault();
            console.log('Login form submitted via API');
            clearErrorMessages();
            
            const email = document.getElementById('loginEmail').value.trim().toLowerCase();
            const password = document.getElementById('loginPassword').value;
            const remember = document.querySelector('#loginForm input[type=checkbox]')?.checked;
            
            // Client-side Validation 
            if (!email || !password || !email.includes('@')) {
                return showError('login', 'Please enter a valid email and password.');
            }
            
            try {
                const response = await fetch(`${BACKEND_URL}/api/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password }),
                });
                
                const result = await response.json();

                if (response.ok) { // Status 200 OK
                    console.log('Login successful:', result);
                    
                    // Store user data and the JWT token
                    const userSession = {
                        name: result.user.name,
                        email: result.user.email,
                        token: result.token // The token is crucial for protected routes
                    };
                    
                    window.saveSession(userSession, Boolean(remember)); 
                    
                    showSuccessMessage(`Welcome back, ${result.user.name}!`);

                    // Redirect to home.html if we are on the login page
                    if (window.location.pathname.endsWith('login.html')) {
                         window.location.href = 'home.html';
                    }
                } else {
                    const errorMessage = result.message || 'Login failed. Invalid credentials.';
                    console.error('Login API error:', errorMessage);
                    showError('login', errorMessage);
                }
            } catch (error) {
                console.error('Network or CORS error during login:', error);
                showError('login', 'Could not connect to server. Is your backend running?');
            }
        });
    }

    // ... (Password toggle, link handlers, and all other non-auth logic preserved) ...
    
    
    // --- Password Toggle and Form Toggle Logic (from your HTML script block) ---
    function setupPasswordToggle(toggleId, inputId) {
        const toggle = document.getElementById(toggleId);
        const input = document.getElementById(inputId);
        if (toggle && input) {
            toggle.addEventListener('click', () => {
                const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
                input.setAttribute('type', type);
                toggle.classList.toggle('fa-eye');
                toggle.classList.toggle('fa-eye-slash');
            });
        }
    }

    function toggleForms() {
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');
        const signInLink = document.getElementById('signInLink');
        const signUpLink = document.getElementById('signUpLink');

        if (loginForm.classList.contains('hidden')) {
            // Show login, hide register
            loginForm.classList.remove('hidden');
            registerForm.classList.add('hidden');
            signInLink.classList.add('text-orange-500', 'underline');
            signUpLink.classList.remove('text-orange-500', 'underline');
            signUpLink.classList.add('text-gray-400');
            signInLink.classList.remove('text-gray-400');
        } else {
            // Show register, hide login
            loginForm.classList.add('hidden');
            registerForm.classList.remove('hidden');
            signUpLink.classList.add('text-orange-500', 'underline');
            signInLink.classList.remove('text-orange-500', 'underline');
            signInLink.classList.add('text-gray-400');
            signUpLink.classList.remove('text-gray-400');
        }
    }

    // Attach event handlers
    setupPasswordToggle('togglePasswordLogin', 'loginPassword');
    setupPasswordToggle('togglePasswordRegister', 'regPassword');
    
    const signInLink = document.getElementById('signInLink');
    const signUpLink = document.getElementById('signUpLink');
    if (signInLink) {
        signInLink.addEventListener('click', (e) => {
            e.preventDefault();
            if (document.getElementById('loginForm').classList.contains('hidden')) {
                toggleForms();
            }
        });
    }
    if (signUpLink) {
        signUpLink.addEventListener('click', (e) => {
            e.preventDefault();
            if (document.getElementById('registerForm').classList.contains('hidden')) {
                toggleForms();
            }
        });
    }
    
    // Check if user is already logged in (redirect logic)
    const session = getSession();
    if (session && window.location.pathname.endsWith('login.html')) {
        window.location.href = 'home.html';
    }


    // --- All other initialization and event listeners (Three.js, theme, etc.) are assumed to be appended here ---
    
    // The rest of your original logic (Theme, Notifications, Modals, etc.) should follow here.
    
    // Example: Theme initialization
    // initTheme();
    // const themeToggle = document.getElementById('themeToggle');
    // if (themeToggle) themeToggle.addEventListener('click', toggleTheme);
    
});