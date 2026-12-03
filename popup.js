function toggleResponseArea(activeId) {
  const areas = ['summaryResult', 'response', 'analysisResult'];
  areas.forEach(id => {
    document.getElementById(id).style.display = (id === activeId) ? 'block' : 'none';
  });
}

// --- API CALLING FUNCTIONS ---
async function callBasicModel(prompt, apiKey) {
  try {
    const response = await fetch("https://api.together.xyz/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "mistralai/Mixtral-8x7B-Instruct-v0.1",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      }),
    });

    if (!response.ok){
      if(response.status === 429){
        throw new Error("Too many requests! Take a deep breath and wait a minute before trying again.");
      }
      throw new Error(`Together AI Error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || "";
  }
  catch (error){
    throw error;
  }
}

async function callAdvancedModel(prompt, apiKey) {
  try {
    const model = "gemini-2.5-flash"; 
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url,{
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7 } }),
    });

    if (!response.ok){
      if(response.status === 429) {
        throw new Error("Too many requests! Take a deep breath and wait a minute before trying again.");
      }
      throw new Error(`Gemini Error: ${response.status}`);
    }

    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
  }
  catch (error){
    throw error;
  }
}

// --- SHARED UI HELPERS ---
function showError(element, message) {
  element.style.display = "block";
  const isRateLimit = message.includes("Too many requests");
  
  element.innerHTML = `
    <div style="text-align: center;
    padding: 16px; border: 1px solid
    ${isRateLimit ? '#f59e0b' : '#ef4444'}40;
    border-radius: 8px; background: #EEF1FF;
    margin-top: 12px;">
      <div style="font-size: 24px; margin-bottom: 8px;">${isRateLimit ? '⏳' : '❌'}</div>
      <div style="color: ${isRateLimit ? '#d97706' : '#dc2626'};
      font-size: 13px;
      font-weight: 700;
      margin-bottom: 6px;">
        ${isRateLimit ? 'Rate Limit Reached' : 'Error'}
      </div>
      <div style="color: #212121; font-size: 12px; line-height: 1.5;">${message}</div>
    </div>
  `;
}

// --- DYNAMIC GRAPH GENERATOR ---
function generateGraphSVG(complexityStr) {
  const comp = complexityStr.toLowerCase().replace(/\s/g, '');
  let pathD = "M 10 90 Q 50 90 90 90"; // Flat line O(1)
  let color = "#10b981"; // Emerald Green
  
  if (comp.includes('2') || comp.includes('3') || comp.includes('^') || comp.includes('n*n')) {
    pathD = "M 10 90 Q 70 80 90 10"; // Steep exponential curve O(N^2)
    color = "#ef4444"; // Red
  }
  else if (comp.includes('log')) {
    pathD = "M 10 90 Q 30 30 90 20"; // Logarithmic curve O(log N)
    color = "#3b82f6"; // Blue
  }
  else if (comp.includes('n')) {
    pathD = "M 10 90 L 90 10"; // Linear straight line O(N)
    color = "#f59e0b"; // Amber/Yellow
  }

  return `
    <svg viewBox="0 0 100 100" style="width: 100%; height: 80px; margin-top: 12px; overflow: visible;">
      <line x1="10" y1="10" x2="10" y2="90" stroke="#D2DAFF" stroke-width="1.5" />
      <line x1="10" y1="90" x2="90" y2="90" stroke="#D2DAFF" stroke-width="1.5" />
      <text x="5" y="15" fill="#212121" font-size="8" font-family="sans-serif">High</text>
      <text x="85" y="98" fill="#212121" font-size="8" font-family="sans-serif">Input (N)</text>
      <path class="graph-path" d="${pathD}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" style="filter: drop-shadow(0px 2px 4px ${color}60);"></path>
    </svg>
  `;
}

// WORKFLOW 1: SUMMARIZE PROBLEM
async function getSummaryForProblem(problemText, selectedProvider, resultDiv) {
  const apiKey = window.config?.apiKeys?.[selectedProvider];
  
  if(!apiKey){
    showError(resultDiv, "API Key Not Configured in config.js");
    return;
  }

  resultDiv.innerHTML = `⏳ Generating problem Explanation...`;
  
  const prompt = `Analyze this problem and provide a concise explanation, edge cases, and real life applications. 
  Problem: ${problemText}
  
  OUTPUT EXACTLY IN THIS FORMAT (Do not add any other markdown or text):
  SUMMARY: [Clear, plain English explanation of what the problem is asking in 2-3 sentences max]
  EDGE_CASE_1: [First distinct edge case that could break a naive solution]
  EDGE_CASE_2: [Second distinct edge case]
  REAL_LIFE_APP: [One specific real-world system or application where this logic is used]`;

  try {
    let reply = selectedProvider === "gemini" ? await callAdvancedModel(prompt, apiKey) : await callBasicModel(prompt, apiKey);

    const getVal = (key) => {
      const regex = new RegExp(`${key}:\\s*(.+)`, "i");

      return (reply.match(regex) || ["", ""])[1].replace(/\*\*/g, "").trim();
    };

    const summary = getVal("SUMMARY") || "Unable to generate Explanation.";
    const edge1 = getVal("EDGE_CASE_1") || "Extreme minimum/maximum constraints.";
    const edge2 = getVal("EDGE_CASE_2") || "Empty or null inputs if applicable.";
    const realLife = getVal("REAL_LIFE_APP") || "General data processing and algorithm optimization.";

    document.body.style.width = "750px";
    document.body.style.background = "#ffffff";

    resultDiv.innerHTML = "";
    resultDiv.style.background = "#ffffff";
    resultDiv.style.padding = "0";
    resultDiv.style.border = "none";
    resultDiv.style.textAlign = "left";
    
    const container = document.createElement("div");
    container.style.display = "flex";
    container.style.flexDirection = "column";
    container.style.gap = "16px";

    const createBox = (title, contentHTML, accentColor) => {
      const box = document.createElement("div");

      box.style.border = `1px solid ${accentColor}`;
      box.style.borderRadius = "12px";
      box.style.padding = "16px";
      box.style.background = "#EEF1FF";
      
      const boxTitle = document.createElement("h4");
      boxTitle.textContent = title;
      boxTitle.style.color = "#212121";
      boxTitle.style.fontFamily = "monospace";
      boxTitle.style.fontSize = "14px";
      boxTitle.style.margin = "0 0 12px 0";
      
      const boxContent = document.createElement("div");
      boxContent.innerHTML = contentHTML;
      boxContent.style.color = "#212121";
      boxContent.style.fontSize = "13px";
      boxContent.style.lineHeight = "1.6";
      
      box.appendChild(boxTitle);
      box.appendChild(boxContent);
      return box;
    };

    const edgeCasesHTML = `
      <div style="border: 1px solid #D2DAFF;
      border-radius: 8px;
      padding: 12px;
      margin-bottom: 10px;
      background: #ffffff;
      display: flex;
      gap: 10px;">
        <strong style="color: #B1B2FF;">1.</strong>
        <span>${edge1}</span>
      </div>

      <div style="border: 1px solid #D2DAFF;
      border-radius: 8px;
      padding: 12px;
      background: #ffffff;
      display: flex;
      gap: 10px;">
        <strong style="color: #B1B2FF;">2.</strong>
        <span>${edge2}</span>
      </div>
    `;

    container.appendChild(createBox("Problem Explanation", summary, "#AAC4FF"));
    container.appendChild(createBox("Crucial Edge Cases", edgeCasesHTML, "#AAC4FF"));
    container.appendChild(createBox("Real-World Applications", realLife, "#AAC4FF"));

    resultDiv.appendChild(container);

    setTimeout(() => resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);
  }
  catch(err){
    showError(resultDiv, err.message);
  }
}

document.getElementById("autoSummaryBtn").addEventListener("click", () => {
  const div = document.getElementById("summaryResult");
  const btn = document.getElementById("autoSummaryBtn");
  const provider = window.config?.defaultProvider || "gemini";
  
  div.style.display = 'block';
  btn.disabled = true;
  btn.innerHTML = "🔄 Summarizing...";

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.tabs.sendMessage(tabs[0].id, { action: "rescan" }, (r) => {
      if (!r || !r.success){
        showError(div, "Problem not detected. Are you on a Coding platform?");
        btn.disabled = false; 
        btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
        <line x1="16" y1="13" x2="8" y2="13"></line>
        <line x1="16" y1="17" x2="8" y2="17"></line>
        <polyline points="10 9 9 9 8 9"></polyline>
        </svg> Summarize Problem & Edge Cases`;
        return;
      }
      getSummaryForProblem(r.problemText, provider, div).finally(() => {
        btn.disabled = false;
        btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
        <line x1="16" y1="13" x2="8" y2="13"></line>
        <line x1="16" y1="17" x2="8" y2="17"></line>
        <polyline points="10 9 9 9 8 9"></polyline>
        </svg> Summarize Problem & Edge Cases`;
      });
    });
  });
});

// WORKFLOW 2: HINTS
async function getHintsForProblem(problemText, selectedProvider, responseDiv) {
  const apiKey = window.config?.apiKeys?.[selectedProvider];

  if (!apiKey){
    showError(responseDiv, "API Key Not Configured in config.js");
    return;
  }

  responseDiv.innerHTML = `⏳ Analyzing problem...`;
  
  const prompt = `Analyze this problem and provide 3 educational hints. 
  Problem: ${problemText}
  
  OUTPUT EXACTLY IN THIS FORMAT (Do not add any other markdown or text):
  HINT_1: [One sentence concept nudge]
  HINT_2: [One sentence problem insight]
  HINT_3: [One sentence high level strategy]
  TIME_COMPLEXITY: O(?)
  SPACE_COMPLEXITY: O(?)`;

  try {
    let reply = selectedProvider === "gemini" ? await callAdvancedModel(prompt, apiKey) : await callBasicModel(prompt, apiKey);

    const getVal = (key) => {
      const regex = new RegExp(`${key}:\\s*(.+)`, "i");
      return (reply.match(regex) || ["", ""])[1].replace(/\*\*/g, "").trim();
    };

    const hints = [
      getVal("HINT_1") || "Consider breaking this problem down.",
      getVal("HINT_2") || "Look for patterns in the examples.",
      getVal("HINT_3") || "Think about the best data structure."
    ];
    const tComp = getVal("TIME_COMPLEXITY") || "O(N)";
    const sComp = getVal("SPACE_COMPLEXITY") || "O(N)";

    document.body.style.width = "750px";
    document.body.style.background = "#ffffff";

    responseDiv.innerHTML = "";
    responseDiv.style.background = "#ffffff";
    responseDiv.style.padding = "0";
    responseDiv.style.border = "none";
    responseDiv.style.textAlign = "left";
    
    const grid = document.createElement("div");
    grid.style.display = "grid";
    grid.style.gridTemplateColumns = "1.3fr 1fr";
    grid.style.gap = "16px";

    const leftCol = document.createElement("div");
    leftCol.style.border = "1px solid #AAC4FF";
    leftCol.style.borderRadius = "12px";
    leftCol.style.padding = "16px";
    leftCol.style.background = "#EEF1FF";
    
    const title = document.createElement("h3");
    title.textContent = "Problem Hints";
    title.style.color = "#212121";
    title.style.margin = "0 0 16px 0";
    title.style.fontSize = "16px";
    leftCol.appendChild(title);

    hints.forEach((h, i) => {
      const box = document.createElement("div");
      box.style.marginBottom = "12px";
      box.style.background = "#ffffff";
      box.style.border = "1px solid #D2DAFF";
      box.style.borderRadius = "8px";
      box.style.overflow = "hidden";
      
      const btn = document.createElement("button");
      btn.innerHTML = `Hint ${i+1} <span style="color:#B1B2FF; float:right; font-size:12px; font-weight:800;">Show Hint</span>`;
      btn.style.width = "100%";
      btn.style.padding = "12px 16px";
      btn.style.background = "transparent";
      btn.style.color = "#212121";
      btn.style.border = "none";
      btn.style.textAlign = "left";
      btn.style.cursor = "pointer";
      btn.style.fontWeight = "600";
      
      const content = document.createElement("div");
      content.textContent = h;
      content.style.padding = "0 16px";
      content.style.maxHeight = "0";
      content.style.color = "#212121";
      content.style.transition = "max-height 0.3s, padding 0.3s";
      content.style.fontSize="13px";
      content.style.lineHeight="1.5";
      
      btn.onclick = () => {
        if (content.style.maxHeight === "0px"){
          content.style.maxHeight = "150px";
          content.style.padding = "0 16px 16px";
          btn.innerHTML = `Hint ${i+1} <span style="color:#B1B2FF; float:right; font-size:12px; font-weight:800;">Hide Hint</span>`;
        }
        else {
          content.style.maxHeight = "0px";
          content.style.padding = "0 16px";
          btn.innerHTML = `Hint ${i+1} <span style="color:#B1B2FF; float:right; font-size:12px; font-weight:800;">Show Hint</span>`;
        }
      };

      box.appendChild(btn);
      box.appendChild(content);
      leftCol.appendChild(box);
    });

    const rightCol = document.createElement("div");
    rightCol.style.display = "flex";
    rightCol.style.flexDirection = "column";
    rightCol.style.gap = "16px";
    
    const createGraphBox = (name, val) => {
      const box = document.createElement("div");
      box.style.border = "1px solid #AAC4FF";
      box.style.background = "#EEF1FF";
      box.style.borderRadius = "12px";
      box.style.padding = "16px";
      box.style.flex = "1";
      box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h4 style="margin:0; color:#212121; font-size:13px; font-weight:600;">${name}</h4>
          <span style="background:#D2DAFF; padding:4px 8px; border-radius:6px; color:#212121; font-weight:700; font-family:monospace;">${val}</span>
        </div>
        ${generateGraphSVG(val)}
      `;
      return box;
    };

    rightCol.appendChild(createGraphBox("Expected Time", tComp));
    rightCol.appendChild(createGraphBox("Expected Space", sComp));

    grid.appendChild(leftCol);
    grid.appendChild(rightCol);
    responseDiv.appendChild(grid);
    
    setTimeout(() => responseDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);

  }
  catch (err){
    showError(responseDiv, err.message);
  }
}

document.getElementById("autoHintBtn").addEventListener("click", () => {
  const div = document.getElementById("response");
  const btn = document.getElementById("autoHintBtn");
  const provider = window.config?.defaultProvider || "gemini";
  
  div.style.display = 'block'; 
  btn.disabled = true;
  btn.innerHTML = "🔄 Scanning...";

  chrome.tabs.query({ active: true, currentWindow: true },(tabs) => {
    chrome.tabs.sendMessage(tabs[0].id, {action: "rescan" }, (r) => {
      if (!r || !r.success){
        showError(div, "Problem not detected. Are you on a Coding Platform?");
        btn.disabled = false;
        btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg> Scan Problem & Get Hints`;
      }
      else{
        getHintsForProblem(r.problemText, provider, div).finally(() => {
          btn.disabled = false;
          btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg> Scan Problem & Get Hints`;
        });
      }
    });
  });
});

// WORKFLOW 3: CODE ANALYSIS
async function analyzeCodeFromExtraction(code, selectedProvider, resultDiv) {
  const apiKey = window.config?.apiKeys?.[selectedProvider];
  if(!apiKey){
    showError(resultDiv, "API Key Not Configured in config.js");
    return;
  }
  
  const prompt = `Analyze this code: ${code}


  OUTPUT EXACTLY IN THIS FORMAT (No other text):
  SUGGESTION: [1 clear sentence identifying a bug or flaw]
  BETTER_APPROACH: [1 clear sentence suggesting an improvement]
  OPTIMAL_APPROACH: [1 clear sentence explaining the absolute best O(?) way to solve this]
  TIME_COMPLEXITY: O(?)
  SPACE_COMPLEXITY: O(?)`;

  try {
    let reply = selectedProvider === "gemini" ? await callAdvancedModel(prompt, apiKey) : await callBasicModel(prompt, apiKey);

    // Strict Parsing
    const getVal = (key) => {
      const regex = new RegExp(`${key}:\\s*(.+)`, "i");
      return (reply.match(regex) || ["", ""])[1].replace(/\*\*/g, "").trim();
    };

    const suggestion = getVal("SUGGESTION") || "Code looks functional, ensure all edge cases are tested.";
    const better = getVal("BETTER_APPROACH") || "Consider refactoring for better readability.";
    const optimal = getVal("OPTIMAL_APPROACH") || "The current logic is close to optimal, ensure proper data structures are used.";
    const tComp = getVal("TIME_COMPLEXITY") || "O(N)";
    const sComp = getVal("SPACE_COMPLEXITY") || "O(1)";

    document.body.style.width = "750px";
    document.body.style.background = "#ffffff";

    resultDiv.innerHTML = "";
    resultDiv.style.background = "#ffffff";
    resultDiv.style.padding = "0";
    resultDiv.style.border = "none";
    resultDiv.style.textAlign = "left";
    
    const grid = document.createElement("div");
    grid.style.display = "grid";
    grid.style.gridTemplateColumns = "1.3fr 1fr";
    grid.style.gap = "16px";

    const leftCol = document.createElement("div");
    leftCol.style.border = "1px solid #AAC4FF";
    leftCol.style.borderRadius = "12px";
    leftCol.style.padding = "16px";
    leftCol.style.background = "#EEF1FF";
    
    const title = document.createElement("h3");
    title.textContent = "Code Review";
    title.style.color = "#212121";
    title.style.margin = "0 0 16px 0";
    title.style.fontSize = "16px";
    leftCol.appendChild(title);

    const createSuggestionBox = (name, text, accentColor) => {
      const box = document.createElement("div");
      box.style.marginBottom = "12px";
      box.style.background = "#ffffff";
      box.style.border = `1px solid ${accentColor}60`;
      box.style.borderLeft = `4px solid ${accentColor}`;
      box.style.borderRadius = "8px";
      box.style.padding = "12px";
      box.innerHTML = `<div style="color:${accentColor};
      font-size:12px;
      font-weight:700;
      margin-bottom:6px;
      text-transform:uppercase;">${name}</div>

      <div style="color:#212121;
      font-size:13px;
      line-height:1.5;">${text}</div>`;
      return box;
    };

    leftCol.appendChild(createSuggestionBox("Current Code Flaws", suggestion, "#ef4444")); // Red
    leftCol.appendChild(createSuggestionBox("Better Approach", better, "#f59e0b")); // Yellow
    leftCol.appendChild(createSuggestionBox("Optimal Approach", optimal, "#10b981")); // Green

    const rightCol = document.createElement("div");
    rightCol.style.display = "flex";
    rightCol.style.flexDirection = "column";
    rightCol.style.gap = "16px";
    
    const createGraphBox = (name, val) => {
      const box = document.createElement("div");
      box.style.border = "1px solid #AAC4FF";
      box.style.background = "#EEF1FF";
      box.style.borderRadius = "12px";
      box.style.padding = "16px";
      box.style.flex = "1";
      box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h4 style="margin:0; color:#212121; font-size:13px; font-weight:600;">${name}</h4>
          <span style="background:#D2DAFF; padding:4px 8px; border-radius:6px; color:#212121; font-weight:700; font-family:monospace;">${val}</span>
        </div>
        ${generateGraphSVG(val)}
      `;
      return box;
    };

    rightCol.appendChild(createGraphBox("Time Complexity", tComp));
    rightCol.appendChild(createGraphBox("Space Complexity", sComp));

    grid.appendChild(leftCol);
    grid.appendChild(rightCol);
    resultDiv.appendChild(grid);
    
    setTimeout(() => resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);

  }
  catch (err){
    showError(resultDiv, err.message);
  }
}

document.getElementById("autoAnalyzeBtn").addEventListener("click", () => {
  const resultDiv = document.getElementById("analysisResult");
  const btn = document.getElementById("autoAnalyzeBtn");
  const provider = window.config?.defaultProvider || "gemini";
  
  resultDiv.style.display = 'block';
  btn.disabled = true;
  btn.textContent = "🔄 Analyzing...";

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    
    chrome.tabs.sendMessage(tabs[0].id, { action: "extractCode" }, (r) => {
      if (!r || !r.success){
        showError(resultDiv, "No code found. Have you typed anything in the editor?");

        btn.disabled = false;

        btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="16 18 22 12 16 6"></polyline>
        <polyline points="8 6 2 12 8 18"></polyline>
        </svg> Auto-Analyze Code`;
        
        return;
      }

      resultDiv.innerHTML = `⏳ Code detected! Analyzing...`;

      analyzeCodeFromExtraction(r.code, provider, resultDiv).finally(() => {
        btn.disabled = false;
        
        btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="16 18 22 12 16 6"></polyline>
        <polyline points="8 6 2 12 8 18"></polyline>
        </svg> Auto-Analyze Code`;
      });
    });
  });
});