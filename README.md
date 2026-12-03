## 🤖 HintBot – Universal AI Coding Assistant
HintBot is a powerful, lightweight Chrome extension that acts as your personal AI tutor for competitive programming and interview prep. Instead of just giving you the answer, HintBot provides intelligent summaries, progressive hints, and deep code analysis to help you become a better problem solver.

## ✨ Features
Multi-Platform Support – Works seamlessly across LeetCode, Codeforces, CodeChef, and HackerRank.

Dual AI Engines – Choose between Google Gemini or Together AI (Mixtral) as your underlying brain.

Workflow 1: Problem Summarizer – Instantly breaks down confusing problem descriptions into simple summaries, identifies edge cases, and provides real-world applications.

Workflow 2: Progressive Hints – Get 3 step-by-step conceptual hints without spoiling the solution, complete with dynamic Time & Space complexity graphs.

Workflow 3: Code Auto-Analysis – Extracts the code directly from your browser editor and reviews it for bugs, suggests better approaches, and outlines the absolute optimal solution.

Modern Light UI – Clean, responsive pastel design with custom SVG animations and no external CSS dependencies.


## 🌐 Supported Platforms
HintBot automatically detects problem descriptions and extracts code from the following platforms:

LeetCode

Codeforces

CodeChef

HackerRank


## 🚀 Setup Instructions
1. Clone the Repository
Bash
git clone https://github.com/yourusername/hintbot-extension.git
cd hintbot-extension
2. Configure the API Keys
Copy the example config file:

Bash
cp config.example.js config.js
Open config.js and add your API keys. You can set your defaultProvider to either "gemini" or "together".

JavaScript
window.config = {
  defaultProvider: "gemini", // Change to "together" to use Mixtral
  apiKeys: {
    gemini: "YOUR_GEMINI_API_KEY_HERE",
    together: "YOUR_TOGETHER_API_KEY_HERE"
  }
};
(Get your keys from Google AI Studio or Together AI)

3. Install the Extension in Chrome
Open Chrome and go to chrome://extensions/

Enable Developer mode (toggle in the top right corner).

Click Load unpacked and select the hintbot-extension folder.

Pin the HintBot icon to your toolbar for easy access.


## 💡 How to Use
Navigate to a problem on any supported platform (e.g., LeetCode, Codeforces).

Click the HintBot extension icon.

Choose your workflow:

Summarize Problem: Click to get a plain-English breakdown and edge cases.

Scan Problem & Get Hints: Click to generate 3 expandable hints and expected complexity graphs.

Auto-Analyze Code: Type some code in the website's editor, then click this to get a personalized code review and optimization strategies.

## 📁 Project Structure
Plaintext
hintbot-extension/
├── manifest.json          // Extension manifest & permissions
├── popup.html             // Extension UI structure
├── popup.js               // UI logic, API calls, and graph generation
├── content.js             // Multi-platform DOM scraper (extracts text/code)
├── config.js              // API keys & provider settings (local only)
├── config.example.js      // Sample config file for GitHub
├── icon.png               // Extension icon
├── .gitignore             // Git ignore settings
└── README.md              // Documentation

## 🛠️ Development Tips
Applying Changes:
If you make changes to popup.html or popup.js, just close and reopen the popup.
CRITICAL: If you make changes to content.js or manifest.json:

Go to chrome://extensions/ and click the Reload button (circular arrow) on the HintBot card.

Refresh (F5) your active LeetCode/Codeforces tab so the new content script is injected.

API Key Security:
Your config.js file is excluded from version control via .gitignore. Never commit your actual API keys to GitHub!

## 🤝 Contributing
Fork the repository

Create a feature branch

Make your changes and test thoroughly across platforms

Submit a pull request

## 📜 License
This project is licensed under the MIT License. You are free to use and modify it as needed.

Built by Ayush Kumar | Version 1.0