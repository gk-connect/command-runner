let allCommands = [];
let selectedCommand = null;

// LocalStorage key for storing variable values
const STORAGE_KEY = 'commandRunnerVariables';

// Load saved variables from localStorage
function loadSavedVariables() {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
}

// Save variable value to localStorage
function saveVariable(varName, value) {
    const saved = loadSavedVariables();
    saved[varName] = value;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
}

// Get saved value for a variable
function getSavedValue(varName) {
    const saved = loadSavedVariables();
    return saved[varName] || '';
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadCommands();

    document.getElementById('searchInput').addEventListener('input', filterCommands);
    document.getElementById('groupFilter').addEventListener('change', filterCommands);
    document.getElementById('runButton').addEventListener('click', executeCommand);

    // Fullscreen modal handlers
    document.getElementById('fullscreenBtn').addEventListener('click', openFullscreenModal);
    document.getElementById('closeModal').addEventListener('click', closeFullscreenModal);

    // Close modal on Esc key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeFullscreenModal();
        }
    });

    // Close modal when clicking outside
    document.getElementById('fullscreenModal').addEventListener('click', (e) => {
        if (e.target.id === 'fullscreenModal') {
            closeFullscreenModal();
        }
    });
});

async function loadCommands() {
    try {
        const response = await fetch('/api/commands');
        allCommands = await response.json();

        populateGroupFilter();
        displayCommands(allCommands);
    } catch (error) {
        console.error('Error loading commands:', error);
    }
}

function populateGroupFilter() {
    const groups = [...new Set(allCommands.map(cmd => cmd.group))].sort();
    const groupFilter = document.getElementById('groupFilter');

    groups.forEach(group => {
        const option = document.createElement('option');
        option.value = group;
        option.textContent = group;
        groupFilter.appendChild(option);
    });
}

function displayCommands(commands) {
    const commandsList = document.getElementById('commandsList');
    commandsList.innerHTML = '';

    if (commands.length === 0) {
        commandsList.innerHTML = '<div class="no-results">No commands found</div>';
        return;
    }

    // Group commands by group
    const grouped = commands.reduce((acc, cmd) => {
        if (!acc[cmd.group]) {
            acc[cmd.group] = [];
        }
        acc[cmd.group].push(cmd);
        return acc;
    }, {});

    // Display grouped commands
    Object.keys(grouped).sort().forEach(group => {
        const groupDiv = document.createElement('div');
        groupDiv.className = 'command-group';

        const groupHeader = document.createElement('div');
        groupHeader.className = 'group-header';
        groupHeader.textContent = group;
        groupDiv.appendChild(groupHeader);

        grouped[group].forEach(cmd => {
            const cmdDiv = document.createElement('div');
            cmdDiv.className = 'command-item';
            cmdDiv.onclick = () => selectCommand(cmd, cmdDiv);

            const nameDiv = document.createElement('div');
            nameDiv.className = 'command-name';
            nameDiv.textContent = cmd.name || 'Unnamed Command';

            const previewDiv = document.createElement('div');
            previewDiv.className = 'command-preview';
            previewDiv.textContent = cmd.cmd;

            cmdDiv.appendChild(nameDiv);
            cmdDiv.appendChild(previewDiv);
            groupDiv.appendChild(cmdDiv);
        });

        commandsList.appendChild(groupDiv);
    });
}

function selectCommand(cmd, element) {
    selectedCommand = cmd;

    // Update active state
    document.querySelectorAll('.command-item').forEach(item => {
        item.classList.remove('active');
    });
    element.classList.add('active');

    // Display command details
    const commandDetails = document.getElementById('commandDetails');
    commandDetails.innerHTML = `
        <h3>${cmd.name || 'Command'}</h3>
        <div class="cmd-display">${cmd.cmd}</div>
    `;

    // Extract and display variables
    const variables = extractVariables(cmd.cmd);
    const variablesSection = document.getElementById('variablesSection');
    const variableInputs = document.getElementById('variableInputs');

    if (variables.length > 0) {
        variablesSection.style.display = 'block';
        variableInputs.innerHTML = '';

        variables.forEach(varName => {
            const inputDiv = document.createElement('div');
            inputDiv.className = 'variable-input';

            const label = document.createElement('label');
            label.textContent = varName.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

            const input = document.createElement('input');
            input.type = 'text';
            input.id = `var_${varName}`;
            input.placeholder = `Enter ${varName}`;

            // Load saved value from localStorage
            const savedValue = getSavedValue(varName);
            if (savedValue) {
                input.value = savedValue;
            }

            // Save to localStorage on input change
            input.addEventListener('input', (e) => {
                saveVariable(varName, e.target.value);
            });

            inputDiv.appendChild(label);
            inputDiv.appendChild(input);
            variableInputs.appendChild(inputDiv);
        });
    } else {
        variablesSection.style.display = 'none';
    }

    // Show run button
    document.getElementById('runButton').style.display = 'block';

    // Hide previous output
    document.getElementById('outputSection').style.display = 'none';
}

function extractVariables(cmdStr) {
    const regex = /\{\{([^}]+)\}\}/g;
    const variables = [];
    const seen = new Set();

    let match;
    while ((match = regex.exec(cmdStr)) !== null) {
        const varName = match[1].trim();
        if (!seen.has(varName)) {
            variables.push(varName);
            seen.add(varName);
        }
    }

    return variables;
}

function filterCommands() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const groupFilter = document.getElementById('groupFilter').value;

    let filtered = allCommands;

    if (searchTerm) {
        filtered = filtered.filter(cmd =>
            cmd.cmd.toLowerCase().includes(searchTerm) ||
            cmd.group.toLowerCase().includes(searchTerm) ||
            (cmd.name && cmd.name.toLowerCase().includes(searchTerm))
        );
    }

    if (groupFilter) {
        filtered = filtered.filter(cmd => cmd.group === groupFilter);
    }

    displayCommands(filtered);
}

async function executeCommand() {
    if (!selectedCommand) return;

    const variables = extractVariables(selectedCommand.cmd);
    const variableValues = {};

    // Collect variable values
    for (const varName of variables) {
        const input = document.getElementById(`var_${varName}`);
        if (input && input.value.trim()) {
            variableValues[varName] = input.value.trim();
        }
    }

    // Show loading state
    const runButton = document.getElementById('runButton');
    runButton.disabled = true;
    runButton.innerHTML = '<span class="loading"></span> Running...';

    // Clear previous output
    document.getElementById('output').textContent = '';
    document.getElementById('error').textContent = '';
    document.getElementById('errorContainer').style.display = 'none';
    document.getElementById('outputSection').style.display = 'block';
    document.getElementById('outputSection').classList.remove('success');

    try {
        const response = await fetch('/api/execute', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                cmd: selectedCommand.cmd,
                variables: variableValues
            })
        });

        const result = await response.json();

        // Display output
        document.getElementById('output').textContent = result.output || 'No output';

        // Display error if present
        if (result.error) {
            document.getElementById('error').textContent = result.error;
            document.getElementById('errorContainer').style.display = 'block';
        } else {
            document.getElementById('outputSection').classList.add('success');
        }

        // Also update modal content
        updateModalContent(result.output || 'No output', result.error);

    } catch (error) {
        document.getElementById('error').textContent = error.message;
        document.getElementById('errorContainer').style.display = 'block';

        // Update modal content
        updateModalContent('', error.message);
    } finally {
        runButton.disabled = false;
        runButton.innerHTML = '▶ Run Command';
    }
}

// Update modal content with output
function updateModalContent(output, error) {
    document.getElementById('modalOutput').textContent = output;

    if (error) {
        document.getElementById('modalError').textContent = error;
        document.getElementById('modalErrorContainer').style.display = 'block';
    } else {
        document.getElementById('modalErrorContainer').style.display = 'none';
    }
}

// Open fullscreen modal
function openFullscreenModal() {
    const modal = document.getElementById('fullscreenModal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

// Close fullscreen modal
function closeFullscreenModal() {
    const modal = document.getElementById('fullscreenModal');
    modal.classList.remove('show');
    document.body.style.overflow = 'auto';
}
