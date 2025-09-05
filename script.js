document.addEventListener('DOMContentLoaded', () => {
    const silhouetteSVG = `data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4IiBmaWxsPSIjRTBFN0ZGIj48cGF0aCBmaWxsPSIjNDMzOGNhIiBkPSJNNjQgMjBjLTEyLjEgMC0yMiAxMS4yLTIyIDI1czkuOSAyNSAyMiAyNCAyMi0xMS4yIDIyLTI1LTkuOS0yNS0yMi0yNXptMCA3NWMtMjQuNyAwLTQ1IDE2LjEtNDUgMzZ2NWgxMDJ2LTVjMC0xOS45LTIwLjMtMzYtNDUtMzZoLTR6Ii8+PC9zdmc+`;
    
    const staffData = {
        "Babin Joshi": { role: "Credit Team Manager", tenure: "5 years", imageUrl: silhouetteSVG },
        "Binay Lama": { role: "Sr. Credit Team Manager", tenure: "8 years", imageUrl: silhouetteSVG }
    };

    const cultureData = {
        "Passion": {
            aligned: ["Proactively seek feedback", "Effectively manage responsibilities", "Seek and implement new knowledge", "Motivated to help others grow", "Willingly embrace change"],
            notAligned: ["Fearful of change and failure", "Not open to feedback", "Pessimistic outlook", "Threatened by others' success", "Attributes success to self, failure to others"],
            inputs: ["Ownership", "Change management", "Proactive Reflection", "Growth mindset", "Feedback", "Attitude"]
        },
        "Care": {
            aligned: ["Displays empathy", "Handles stakeholders with care", "Gives back to the community", "Practises healthy habits", "Inclusive and positive team player"],
            notAligned: ["Self-centred and unapproachable", "Harasses and bullies", "Acts on self-interest at others' expense", "Causes burnout", "Spreads negativity"],
            inputs: ["Customer Service", "Community", "Empathy", "Team-work", "Ethical", "Positivity", "Charitable", "Kindness", "Psychological safety"]
        },
        "Oneness": {
            aligned: ["Values others' backgrounds", "Respects boundaries", "Respect comes from work, not position", "Collaborates as one team", "Celebrates team wins"],
            notAligned: ["Biased and unfair", "Poor communication", "Doesn't respect diversity", "Misuses power", "Works in silos"],
            inputs: ["Communication", "Fairness", "Equality", "Team-work", "Recognition", "Opportunity", "Openness", "Respect", "Trust", "Collaboration"]
        }
    };

    // --- App State ---
    let selectedStaff = null;
    let performanceLogEntries = {}; // Keyed by staff name
    let radarChartInstance = null;

    // --- DOM Elements ---
    const staffSelect = document.getElementById('staff-select');
    const profileDisplayArea = document.getElementById('profile-display-area');
    const profilePlaceholder = document.getElementById('profile-placeholder');
    const summaryTableBody = document.getElementById('summary-table-body');
    const activityLogTitle = document.getElementById('activity-log-title');
    const modal = document.getElementById('add-log-modal');
    const addLogBtn = document.getElementById('add-log-btn');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const modalLogForm = document.getElementById('modal-log-form');
    const logTableBody = document.getElementById('log-table-body');
    const emptyLogRow = document.getElementById('empty-log-row');
    const modalEntryScoreEl = document.getElementById('modal-entry-score');
    
    // Edit modal elements
    const editModal = document.getElementById('edit-log-modal');
    const closeEditModalBtn = document.getElementById('close-edit-modal-btn');
    const editLogForm = document.getElementById('edit-log-form');
    const editEntryScoreEl = document.getElementById('edit-entry-score');
    const deleteLogBtn = document.getElementById('delete-log-btn');
    
    let currentImpactSelection = {}; // Stores { tagName: 1 } or { tagName: -1 }
    let editImpactSelection = {}; // Stores impact selection for edit modal
    let impactTagToValueMap = {};
    let currentEditIndex = -1; // Index of the log entry being edited

    // --- Initialization & Data Persistence ---
    function buildImpactTagMap() {
        for (const value in cultureData) {
            cultureData[value].inputs.forEach(tag => {
                impactTagToValueMap[tag] = value;
            });
        }
    }

    function loadLogsFromStorage() {
        const defaultEntries = {
            "Binay Lama": [
                {
                    quarter: "25/26 Q1",
                    activity: "Identified a process inefficiency in the credit team and implemented new process around pricing and valuation",
                    behaviours: ["Motivated to help others grow", "Willingly embrace change"],
                    impacts: {
                        "Ownership": 1,
                        "Growth mindset": 1,
                        "Change management": 1
                    },
                    score: 3
                }
            ]
        };

        try {
            const savedLogs = localStorage.getItem('alayaCultureScorecardLogs');
            if (savedLogs && savedLogs !== 'undefined') {
                const parsedLogs = JSON.parse(savedLogs);
                if (typeof parsedLogs === 'object' && parsedLogs !== null && Object.keys(parsedLogs).length > 0) {
                     performanceLogEntries = parsedLogs;
                     return; // Exit if we have saved logs
                }
            }
        } catch (error) {
            console.error("Could not load or parse logs from localStorage:", error);
        }
        
        // If no saved logs, or they are empty/invalid, use the default
        performanceLogEntries = defaultEntries;
    }

    function saveLogsToStorage() {
        try {
            localStorage.setItem('alayaCultureScorecardLogs', JSON.stringify(performanceLogEntries));
        } catch (error) {
            console.error("Could not save logs to localStorage:", error);
        }
    }

    // --- Profile Tab Logic ---
    function populateStaffDropdown() {
        for (const name in staffData) {
            const option = document.createElement('option');
            option.value = name;
            option.textContent = name;
            staffSelect.appendChild(option);
        }
    }
    
    function renderProfile() {
        if (selectedStaff && staffData[selectedStaff]) {
            const data = staffData[selectedStaff];
            document.getElementById('profile-image').src = data.imageUrl;
            document.getElementById('profile-name').textContent = selectedStaff;
            document.getElementById('profile-role').textContent = data.role;
            document.getElementById('profile-tenure').textContent = data.tenure;
            profileDisplayArea.classList.remove('hidden');
            profilePlaceholder.classList.add('hidden');
        } else {
            profileDisplayArea.classList.add('hidden');
            profilePlaceholder.classList.remove('hidden');
        }
    }
    
    function renderOrUpdateRadarChart(scores) {
        const ctx = document.getElementById('radar-chart').getContext('2d');
        const chartData = {
            labels: ['Passion', 'Care', 'Oneness'],
            datasets: [{
                label: 'Average Score',
                data: scores ? [scores.passion, scores.care, scores.oneness] : [0, 0, 0],
                backgroundColor: 'rgba(67, 56, 202, 0.2)',
                borderColor: 'rgba(67, 56, 202, 1)',
                pointBackgroundColor: 'rgba(67, 56, 202, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(67, 56, 202, 1)'
            }]
        };

        if (radarChartInstance) {
            radarChartInstance.data.datasets[0].data = chartData.datasets[0].data;
            radarChartInstance.update();
        } else {
            radarChartInstance = new Chart(ctx, {
                type: 'radar',
                data: chartData,
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    layout: {
                        padding: 20
                    },
                    scales: {
                        r: {
                            angleLines: { color: 'rgba(0, 0, 0, 0.1)' },
                            grid: { color: 'rgba(0, 0, 0, 0.1)' },
                            pointLabels: {
                                font: { size: 16, weight: '600', family: 'Poppins' },
                                color: ['#800033', '#005a80', '#1a6d2b']
                            },
                            ticks: {
                                backdropColor: 'rgba(255, 255, 255, 0.75)',
                                color: '#6b7280',
                                stepSize: 1
                            },
                            suggestedMin: 0,
                        }
                    },
                    plugins: {
                        legend: { display: false }
                    }
                }
            });
        }
    }

    function renderProfileSummaryTable() {
        const staffLogs = performanceLogEntries[selectedStaff] || [];
        summaryTableBody.innerHTML = '';
        
        if (!selectedStaff) {
            summaryTableBody.innerHTML = `<tr><td colspan="5" class="text-center py-10 px-6 text-gray-500">Select a profile to see their summary.</td></tr>`;
            renderOrUpdateRadarChart(null); // Clear chart
            return;
        }

        const quarters = ['25/26 Q1', '25/26 Q2', '25/26 Q3', '25/26 Q4'];
        let totalYearlyScore = 0;
        let totalPassionScore = 0;
        let totalCareScore = 0;
        let totalOnenessScore = 0;
        let quartersWithEntries = 0;

        quarters.forEach(quarter => {
            const quarterLogs = staffLogs.filter(log => log.quarter === quarter);
            
            let quarterScore = 0;
            let tagsByValue = { Passion: [], Care: [], Oneness: [] };

            if (quarterLogs.length > 0) {
                quartersWithEntries++;
                quarterLogs.forEach(log => {
                    quarterScore += log.score;
                    for (const [tag, value] of Object.entries(log.impacts)) {
                        const coreValue = impactTagToValueMap[tag];
                        if (coreValue && tagsByValue[coreValue]) {
                            tagsByValue[coreValue].push({ name: tag, value: value });
                        }
                    }
                });
            }
            totalYearlyScore += quarterScore;

            totalPassionScore += tagsByValue.Passion.reduce((sum, tag) => sum + tag.value, 0);
            totalCareScore += tagsByValue.Care.reduce((sum, tag) => sum + tag.value, 0);
            totalOnenessScore += tagsByValue.Oneness.reduce((sum, tag) => sum + tag.value, 0);

            const generateTagsHtml = (tags) => {
                return tags.map(tag => {
                    const coreValue = impactTagToValueMap[tag.name].toLowerCase();
                    const borderClass = tag.value === 1 ? 'border-positive' : 'border-negative';
                    return `<span class="impact-tag tag-${coreValue} ${borderClass}">${tag.name}</span>`;
                }).join('');
            };

            const passionTagsHtml = generateTagsHtml(tagsByValue.Passion);
            const careTagsHtml = generateTagsHtml(tagsByValue.Care);
            const onenessTagsHtml = generateTagsHtml(tagsByValue.Oneness);

            const row = document.createElement('tr');
            row.className = 'border-b border-gray-200/50';
            row.innerHTML = `
                <td class="px-2 md:px-4 py-4 font-medium text-gray-900 align-middle text-center">${quarter}</td>
                <td class="px-2 md:px-4 py-4 align-middle text-center">${passionTagsHtml}</td>
                <td class="px-2 md:px-4 py-4 align-middle text-center">${careTagsHtml}</td>
                <td class="px-2 md:px-4 py-4 align-middle text-center">${onenessTagsHtml}</td>
                <td class="px-2 md:px-4 py-4 text-center font-bold text-gray-900 align-middle">${quarterLogs.length > 0 ? quarterScore : ''}</td>
            `;
            summaryTableBody.appendChild(row);
        });

        const averageTotalScore = quartersWithEntries > 0 ? (totalYearlyScore / quartersWithEntries).toFixed(1) : 0;
        const averagePassionScore = quartersWithEntries > 0 ? (totalPassionScore / quartersWithEntries).toFixed(1) : 0;
        const averageCareScore = quartersWithEntries > 0 ? (totalCareScore / quartersWithEntries).toFixed(1) : 0;
        const averageOnenessScore = quartersWithEntries > 0 ? (totalOnenessScore / quartersWithEntries).toFixed(1) : 0;
        
        renderOrUpdateRadarChart({ passion: averagePassionScore, care: averageCareScore, oneness: averageOnenessScore });

        const avgRow = document.createElement('tr');
        avgRow.className = 'bg-white/20 font-bold';
        avgRow.innerHTML = `
            <td class="px-2 md:px-4 py-4 text-gray-900 align-middle">Average Score</td>
            <td class="px-2 md:px-4 py-4 text-center text-lg text-indigo-700 align-middle">${averagePassionScore}</td>
            <td class="px-2 md:px-4 py-4 text-center text-lg text-indigo-700 align-middle">${averageCareScore}</td>
            <td class="px-2 md:px-4 py-4 text-center text-lg text-indigo-700 align-middle">${averageOnenessScore}</td>
            <td class="px-2 md:px-4 py-4 text-center text-lg text-indigo-700 align-middle">${averageTotalScore}</td>
        `;
        summaryTableBody.appendChild(avgRow);
    }

    staffSelect.addEventListener('change', (e) => {
        selectedStaff = e.target.value;
        activityLogTitle.textContent = selectedStaff ? `${selectedStaff.split(' ')[0]}'s Activity Log` : 'Activity Log';
        renderProfile();
        renderProfileSummaryTable();
        renderLogTable();
    });

    // --- Performance Log Logic ---
    
    // --- Modal Controls ---
    function openModal() {
        if (!selectedStaff) {
            alert('Please select a staff member from the Culture Profile tab first.');
            return;
        }
        document.body.classList.add('modal-open');
        modal.classList.remove('hidden', 'modal-hidden');
    }
    
    function closeModal() {
        document.body.classList.remove('modal-open');
        modal.classList.add('hidden', 'modal-hidden');
        currentImpactSelection = {};
        updateModalTagUI();
        updateEntryScore();
    }

    addLogBtn.addEventListener('click', openModal);
    closeModalBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    // --- Edit Modal Controls ---
    function openEditModal(logIndex) {
        if (!selectedStaff) return;
        
        const staffLogs = performanceLogEntries[selectedStaff] || [];
        if (logIndex < 0 || logIndex >= staffLogs.length) return;
        
        const logEntry = staffLogs[logIndex];
        currentEditIndex = logIndex;
        
        // Populate edit form with existing data
        document.getElementById('edit-quarter-select').value = logEntry.quarter;
        document.getElementById('edit-activity-description').value = logEntry.activity;
        
        // Reset and populate edit impact selection
        editImpactSelection = { ...logEntry.impacts };
        
        // Populate edit form selections
        populateEditSelections();
        
        // Check the appropriate behavior checkboxes
        document.querySelectorAll('#edit-log-form input[name="edit-log-behaviour"]:checked').forEach(cb => cb.checked = false);
        logEntry.behaviours.forEach(behavior => {
            const checkbox = document.querySelector(`#edit-log-form input[name="edit-log-behaviour"][value="${behavior}"]`);
            if (checkbox) checkbox.checked = true;
        });
        
        updateEditModalTagUI();
        updateEditEntryScore();
        
        document.body.classList.add('modal-open');
        editModal.classList.remove('hidden', 'modal-hidden');
    }
    
    function closeEditModal() {
        document.body.classList.remove('modal-open');
        editModal.classList.add('hidden', 'modal-hidden');
        editImpactSelection = {};
        currentEditIndex = -1;
        updateEditModalTagUI();
        updateEditEntryScore();
    }

    closeEditModalBtn.addEventListener('click', closeEditModal);
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) {
            closeEditModal();
        }
    });

    function populateLogSelections() {
        const behaviourSelection = document.getElementById('modal-log-behaviour-selection');
        const impactSelection = document.getElementById('modal-log-impact-selection');
        let behaviourHtml = '';
        let impactHtml = '';

        for (const value in cultureData) {
            behaviourHtml += `<details class="mb-2"><summary class="font-semibold text-gray-800 cursor-pointer flex justify-between items-center p-1"><span>${value}</span><i class="fas fa-chevron-down arrow-down transition-transform"></i></summary><div class="pl-3 pt-2">`;
            behaviourHtml += '<h4 class="font-medium text-sm text-green-700">Aligned</h4>';
            cultureData[value].aligned.forEach(b => {
                behaviourHtml += `<div class="flex items-center my-1"><input type="checkbox" name="log-behaviour" value="${b}" class="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"><label class="ml-2 text-sm text-gray-600">${b}</label></div>`;
            });
            behaviourHtml += '<h4 class="font-medium text-sm text-red-700 mt-2">Not Aligned</h4>';
            cultureData[value].notAligned.forEach(b => {
                behaviourHtml += `<div class="flex items-center my-1"><input type="checkbox" name="log-behaviour" value="${b}" class="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"><label class="ml-2 text-sm text-gray-600">${b}</label></div>`;
            });
            behaviourHtml += `</div></details>`;

            impactHtml += `<details class="mb-2"><summary class="font-semibold text-gray-800 cursor-pointer flex justify-between items-center p-1"><span>${value}</span><i class="fas fa-chevron-down arrow-down transition-transform"></i></summary><div class="pl-3 pt-2">`;
            cultureData[value].inputs.forEach(i => {
                impactHtml += `
                    <div class="tag-container flex justify-between items-center my-1 p-1 rounded-md transition-colors" data-tag-container="${i}">
                        <span class="text-sm text-gray-700">${i}</span>
                        <div class="flex items-center space-x-2">
                            <button type="button" data-tag-name="${i}" data-value="-1" class="impact-btn flex items-center justify-center">-</button>
                            <button type="button" data-tag-name="${i}" data-value="1" class="impact-btn flex items-center justify-center">+</button>
                        </div>
                    </div>`;
            });
            impactHtml += `</div></details>`;
        }
        behaviourSelection.innerHTML = behaviourHtml;
        impactSelection.innerHTML = impactHtml;
        
        document.querySelectorAll('.impact-btn').forEach(btn => btn.addEventListener('click', handleImpactButtonClick));
    }

    function populateEditSelections() {
        const behaviourSelection = document.getElementById('edit-log-behaviour-selection');
        const impactSelection = document.getElementById('edit-log-impact-selection');
        let behaviourHtml = '';
        let impactHtml = '';

        for (const value in cultureData) {
            behaviourHtml += `<details class="mb-2"><summary class="font-semibold text-gray-800 cursor-pointer flex justify-between items-center p-1"><span>${value}</span><i class="fas fa-chevron-down arrow-down transition-transform"></i></summary><div class="pl-3 pt-2">`;
            behaviourHtml += '<h4 class="font-medium text-sm text-green-700">Aligned</h4>';
            cultureData[value].aligned.forEach(b => {
                behaviourHtml += `<div class="flex items-center my-1"><input type="checkbox" name="edit-log-behaviour" value="${b}" class="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"><label class="ml-2 text-sm text-gray-600">${b}</label></div>`;
            });
            behaviourHtml += '<h4 class="font-medium text-sm text-red-700 mt-2">Not Aligned</h4>';
            cultureData[value].notAligned.forEach(b => {
                behaviourHtml += `<div class="flex items-center my-1"><input type="checkbox" name="edit-log-behaviour" value="${b}" class="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"><label class="ml-2 text-sm text-gray-600">${b}</label></div>`;
            });
            behaviourHtml += `</div></details>`;

            impactHtml += `<details class="mb-2"><summary class="font-semibold text-gray-800 cursor-pointer flex justify-between items-center p-1"><span>${value}</span><i class="fas fa-chevron-down arrow-down transition-transform"></i></summary><div class="pl-3 pt-2">`;
            cultureData[value].inputs.forEach(i => {
                impactHtml += `
                    <div class="tag-container flex justify-between items-center my-1 p-1 rounded-md transition-colors" data-tag-container="${i}">
                        <span class="text-sm text-gray-700">${i}</span>
                        <div class="flex items-center space-x-2">
                            <button type="button" data-tag-name="${i}" data-value="-1" class="impact-btn edit-impact-btn flex items-center justify-center">-</button>
                            <button type="button" data-tag-name="${i}" data-value="1" class="impact-btn edit-impact-btn flex items-center justify-center">+</button>
                        </div>
                    </div>`;
            });
            impactHtml += `</div></details>`;
        }
        behaviourSelection.innerHTML = behaviourHtml;
        impactSelection.innerHTML = impactHtml;
        
        document.querySelectorAll('.edit-impact-btn').forEach(btn => btn.addEventListener('click', handleEditImpactButtonClick));
    }

    function handleImpactButtonClick(e) {
        const button = e.currentTarget;
        const tagName = button.dataset.tagName;
        const value = parseInt(button.dataset.value, 10);

        if (currentImpactSelection[tagName] === value) {
            delete currentImpactSelection[tagName];
        } else {
            currentImpactSelection[tagName] = value;
        }

        updateModalTagUI();
        updateEntryScore();
    }

    function handleEditImpactButtonClick(e) {
        const button = e.currentTarget;
        const tagName = button.dataset.tagName;
        const value = parseInt(button.dataset.value, 10);

        if (editImpactSelection[tagName] === value) {
            delete editImpactSelection[tagName];
        } else {
            editImpactSelection[tagName] = value;
        }

        updateEditModalTagUI();
        updateEditEntryScore();
    }
    
    function updateModalTagUI() {
        document.querySelectorAll('.tag-container').forEach(container => {
            const tagName = container.dataset.tagContainer;
            const value = currentImpactSelection[tagName];

            container.classList.remove('plus-selected', 'minus-selected');
            const plusBtn = container.querySelector('button[data-value="1"]');
            const minusBtn = container.querySelector('button[data-value="-1"]');
            plusBtn.classList.remove('plus-selected');
            minusBtn.classList.remove('minus-selected');

            if (value === 1) {
                container.classList.add('plus-selected');
                plusBtn.classList.add('plus-selected');
            } else if (value === -1) {
                container.classList.add('minus-selected');
                minusBtn.classList.add('minus-selected');
            }
        });
    }

    function updateEntryScore() {
        const score = Object.values(currentImpactSelection).reduce((sum, val) => sum + val, 0);
        modalEntryScoreEl.textContent = score;
    }

    function updateEditModalTagUI() {
        document.querySelectorAll('#edit-log-impact-selection .tag-container').forEach(container => {
            const tagName = container.dataset.tagContainer;
            const value = editImpactSelection[tagName];

            container.classList.remove('plus-selected', 'minus-selected');
            const plusBtn = container.querySelector('button[data-value="1"]');
            const minusBtn = container.querySelector('button[data-value="-1"]');
            plusBtn.classList.remove('plus-selected');
            minusBtn.classList.remove('minus-selected');

            if (value === 1) {
                container.classList.add('plus-selected');
                plusBtn.classList.add('plus-selected');
            } else if (value === -1) {
                container.classList.add('minus-selected');
                minusBtn.classList.add('minus-selected');
            }
        });
    }

    function updateEditEntryScore() {
        const score = Object.values(editImpactSelection).reduce((sum, val) => sum + val, 0);
        editEntryScoreEl.textContent = score;
    }

    function renderLogTable() {
        logTableBody.innerHTML = '';
        const staffLogs = performanceLogEntries[selectedStaff];

        if (!selectedStaff) {
             emptyLogRow.querySelector('p').textContent = 'Select a profile to see their log.';
             logTableBody.appendChild(emptyLogRow);
             return;
        }

        if (!staffLogs || staffLogs.length === 0) {
            emptyLogRow.querySelector('p').textContent = 'No activities logged for this staff member yet.';
            logTableBody.appendChild(emptyLogRow);
            return;
        }
        
        staffLogs.slice().reverse().forEach((entry, index) => {
            const valueTags = entry.behaviours.map(b => {
                 const isNotAligned = Object.values(cultureData).some(v => v.notAligned.includes(b));
                 const behaviorClass = isNotAligned ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800';
                 return `<span class="inline-block ${behaviorClass} text-xs font-medium mr-2 mb-2 px-2.5 py-0.5 rounded-full">${b}</span>`;
            }).join('');

            const impactTags = Object.entries(entry.impacts).map(([tagName, value]) => {
                const coreValue = impactTagToValueMap[tagName].toLowerCase();
                const borderClass = value === 1 ? 'border-positive' : 'border-negative';
                return `<span class="impact-tag tag-${coreValue} ${borderClass}">${tagName}</span>`;
            }).join('');
            
            // Calculate the original index (since we're reversing the array)
            const originalIndex = staffLogs.length - 1 - index;
            
            const row = document.createElement('tr');
            row.className = 'border-b border-gray-200/50';
            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${entry.quarter}</td>
                <td class="px-6 py-4 text-sm text-gray-700 max-w-xs break-words">${entry.activity}</td>
                <td class="px-6 py-4 text-sm text-gray-700">${valueTags || 'N/A'}</td>
                <td class="px-6 py-4 text-sm text-gray-700">${impactTags || 'N/A'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900 text-center">${entry.score}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <button onclick="openEditModal(${originalIndex})" class="text-indigo-600 hover:text-indigo-900 transition-colors duration-200" title="Edit this entry">
                        <i class="fas fa-edit"></i>
                    </button>
                </td>
            `;
            logTableBody.appendChild(row);
        });
    }

    modalLogForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!selectedStaff) return; 

        const quarter = document.getElementById('modal-quarter-select').value;
        const activity = document.getElementById('modal-activity-description').value;
        if (!activity.trim()) {
            alert('Please enter an activity description.');
            return;
        }

        const selectedBehaviours = Array.from(document.querySelectorAll('#modal-log-form input[name="log-behaviour"]:checked')).map(cb => cb.value);
        
        if (!performanceLogEntries[selectedStaff]) {
            performanceLogEntries[selectedStaff] = [];
        }

        performanceLogEntries[selectedStaff].push({
            quarter,
            activity,
            behaviours: selectedBehaviours,
            impacts: { ...currentImpactSelection },
            score: Object.values(currentImpactSelection).reduce((sum, val) => sum + val, 0)
        });
        
        saveLogsToStorage();
        renderLogTable();
        renderProfileSummaryTable();
        modalLogForm.reset();
        closeModal();
    });

    // Edit form submission
    editLogForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!selectedStaff || currentEditIndex < 0) return;

        const quarter = document.getElementById('edit-quarter-select').value;
        const activity = document.getElementById('edit-activity-description').value;
        if (!activity.trim()) {
            alert('Please enter an activity description.');
            return;
        }

        const selectedBehaviours = Array.from(document.querySelectorAll('#edit-log-form input[name="edit-log-behaviour"]:checked')).map(cb => cb.value);
        
        const staffLogs = performanceLogEntries[selectedStaff];
        if (staffLogs && currentEditIndex >= 0 && currentEditIndex < staffLogs.length) {
            staffLogs[currentEditIndex] = {
                quarter,
                activity,
                behaviours: selectedBehaviours,
                impacts: { ...editImpactSelection },
                score: Object.values(editImpactSelection).reduce((sum, val) => sum + val, 0)
            };
            
            saveLogsToStorage();
            renderLogTable();
            renderProfileSummaryTable();
            closeEditModal();
        }
    });

    // Delete log entry
    deleteLogBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (!selectedStaff || currentEditIndex < 0) return;

        if (confirm('Are you sure you want to delete this log entry? This action cannot be undone.')) {
            const staffLogs = performanceLogEntries[selectedStaff];
            if (staffLogs && currentEditIndex >= 0 && currentEditIndex < staffLogs.length) {
                staffLogs.splice(currentEditIndex, 1);
                saveLogsToStorage();
                renderLogTable();
                renderProfileSummaryTable();
                closeEditModal();
            }
        }
    });
    
    function populateStaticValueTags() {
        for (const value in cultureData) {
            const containerId = `${value.toLowerCase()}-tags-static`;
            const container = document.getElementById(containerId);
            if (container) {
                const tagsHtml = cultureData[value].inputs.map(tag => {
                    return `<span class="impact-tag tag-${value.toLowerCase()}">${tag}</span>`;
                }).join('');
                container.innerHTML = tagsHtml;
            }
        }
    }

    // --- General & Tab Logic ---
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');

    function alignValueCards() {
        if (window.innerWidth < 768) {
            const elementsToReset = document.querySelectorAll('.card-description, .aligned-list, .not-aligned-list');
            elementsToReset.forEach(el => el.style.minHeight = 'auto');
            return;
        }

        const equalizeHeight = (selector) => {
            let maxHeight = 0;
            const elements = document.querySelectorAll(selector);
            if (!elements.length) return;
            elements.forEach(el => el.style.minHeight = 'auto');
            elements.forEach(el => { if (el.offsetHeight > maxHeight) maxHeight = el.offsetHeight; });
            elements.forEach(el => { el.style.minHeight = `${maxHeight}px`; });
        };

        equalizeHeight('.card-description');
        equalizeHeight('.aligned-list');
        equalizeHeight('.not-aligned-list');
    }
    
    function initializeTab(tabId) {
        if(tabId === 'values') {
            if (!document.getElementById('passion-tags-static').hasChildNodes()) {
               populateStaticValueTags();
            }
            setTimeout(alignValueCards, 50);
        } else if(tabId === 'log') {
            if (!document.getElementById('modal-log-behaviour-selection').hasChildNodes()) {
                populateLogSelections();
            }
            renderLogTable();
        } else if(tabId === 'profile') {
            renderProfileSummaryTable();
        }
    }
    
    // --- Initial Page Load ---
    buildImpactTagMap();
    loadLogsFromStorage();
    populateStaffDropdown();
    
    const initialActiveButton = document.querySelector('.tab-button.active');
    if (initialActiveButton) {
        const initialTabId = `content-${initialActiveButton.dataset.tab}`;
        document.getElementById(initialTabId).classList.add('active');
        initializeTab(initialActiveButton.dataset.tab);
    } else {
         document.querySelector('.tab-button[data-tab="profile"]').classList.add('active');
         document.getElementById('content-profile').classList.add('active');
         initializeTab('profile');
    }

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));

            button.classList.add('active');
            const targetContentId = `content-${button.dataset.tab}`;
            document.getElementById(targetContentId).classList.add('active');

            initializeTab(button.dataset.tab);
        });
    });

    window.addEventListener('resize', alignValueCards);
    
    // Make openEditModal globally accessible
    window.openEditModal = openEditModal;
});
