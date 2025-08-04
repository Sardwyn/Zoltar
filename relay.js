// relay.js — Kick → Unreal Zoltar Prediction Relay
require('dotenv').config();

const express = require('express');
const bodyParser = require('body-parser');
const cors = require("cors");
const http = require('http');
const { createClient } = require('@retconned/kick-js');

const KICK_CHANNEL = 'scraplet';
const ZOLTAR_TRIGGER = '!zoltar give me a prediction';

const app = express();
app.use(bodyParser.json());

app.use(cors({
    origin: '*', // For development, allow all. You can lock this down later.
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
}));

//---------------------------------------------
// EXPRESS SERVER SETUP
//---------------------------------------------
const server = http.createServer(app);
server.listen(3030, () => {
    console.log('🟢 Relay server running at http://localhost:3030');
});

//---------------------------------------------
// UNREAL CUE SYSTEM
//---------------------------------------------
let latestCue = null;
const cueLog = [];

app.post('/cue', (req, res) => {
    console.log('[DEBUG] Incoming body:', req.body);

    const { cue, data } = req.body || {};
    if (!cue) {
        return res.status(400).send('Missing cue');
    }

    latestCue = { cue, data: data || {}, timestamp: Date.now() };
    cueLog.push(latestCue);

    console.log(`🎬 [Cue Received] ${cue}`, data);
    res.sendStatus(200);
});

app.get('/cue', (req, res) => {
    if (latestCue) {
        res.json(latestCue);
        latestCue = null;
    } else {
        res.status(204).send();
    }
});

app.get('/cue-log', (req, res) => {
    res.json(cueLog);
});


//---------------------------------------------
// ZOLTAR PREDICTIONS
//---------------------------------------------
let latestPrediction = null;

app.get('/zoltar', (req, res) => {
    if (latestPrediction) {
        res.json({ prediction: latestPrediction });
        latestPrediction = null;
    } else {
        res.status(204).send();
    }
});

function generatePrediction(user) {
    const options = [
        `${user}, you will soon outwit a great distraction.`,
        `Zoltar says: chaos leads to clarity, ${user}.`,
        `${user}, beware the quiet moments—they hold your fate.`,
        `A bold choice will pay off, ${user}. Trust it.`,
        `Laughter brings fortune to your doorstep, ${user}.`,
    ];
    return options[Math.floor(Math.random() * options.length)];
}

//---------------------------------------------
// KICK CHAT LISTENER
//---------------------------------------------
(async () => {
    const client = createClient(KICK_CHANNEL, { logger: true });

    try {
        await client.login({
            type: 'login',
            credentials: {
                username: process.env.KICK_USER,
                password: process.env.KICK_PASS,
                otp_secret: process.env.KICK_OTP_SECRET,
            },
        });

        client.on('ready', () => {
            console.log(`✅ Chat bot logged in as ${client.user?.username}`);
        });

        client.on('ChatMessage', (msg) => {
            const username = msg.sender.username;
            const content = msg.content;

            console.log(`[${username}]: ${content}`);

            if (content.toLowerCase().includes(ZOLTAR_TRIGGER.toLowerCase())) {
                latestPrediction = generatePrediction(username);
                console.log(`🔮 Prediction for ${username}: ${latestPrediction}`);
            }
        });
    } catch (err) {
        console.error('❌ Failed to connect to Kick:', err.message || err);
    }
})();
