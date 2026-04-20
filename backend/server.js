// backend/server.js

// 1. IMPORT MODULES
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken'); // Ensure you installed: npm install jsonwebtoken
const User = require('./models/User'); 

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;

// 2. MIDDLEWARE SETUP
// Enable Express to parse JSON data from the frontend
app.use(express.json());

// Enable CORS (Critical for connecting frontend on port 80/index.html to backend on port 3000)
// For a real application, replace '*' with your frontend URL (e.g., 'http://localhost:5500')
const cors = require('cors'); 
app.use(cors()); // You need to install 'cors': npm install cors

// 3. DATABASE CONNECTION
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB connected successfully!'))
    .catch(err => {
        console.error('--- FATAL CONNECTION ERROR ---');
        console.error('❌ MongoDB connection error:', err.message);
        console.error('Connection String Used:', MONGO_URI ? MONGO_URI.replace(/:\/\/[^@]+@/, '://<credentials>@') : 'UNDEFINED or NOT SET');
        console.error('------------------------------');
        process.exit(1); 
    });


// 4. SIGN-UP ROUTE
app.post('/api/signup', async (req, res) => {
    const { name, email, password } = req.body;
    
    // Basic Validation
    if (!email || !password || !name) {
        return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    try {
        // A. Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ message: 'User already exists with this email.' });
        }

        // B. HASH THE PASSWORD (Security Critical!)
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // C. Create and Save New User
        const newUser = new User({
            email,
            password: hashedPassword,
            username: name, // Using the 'name' field from the frontend as the 'username'
        });

        await newUser.save();
        
        res.status(201).json({ 
            message: 'User registered successfully!', 
            userId: newUser._id,
            email: newUser.email
        });

    } catch (error) {
        console.error('Sign-up error:', error);
        res.status(500).json({ message: 'Server error during sign-up.', error: error.message });
    }
});

// 5. LOGIN ROUTE
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required.' });
    }

    try {
        // A. Find user by email
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials.' });
        }

        // B. Compare provided password with the stored HASHED password
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials.' });
        }

        // C. Successful Login: Create and send a JWT
        const token = jwt.sign(
            { userId: user._id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        // D. Send token and basic user info back to the client
        res.status(200).json({
            message: 'Login successful',
            token: token,
            user: {
                id: user._id,
                email: user.email,
                name: user.username,
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login.', error: error.message });
    }
});


// 6. START SERVER
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});